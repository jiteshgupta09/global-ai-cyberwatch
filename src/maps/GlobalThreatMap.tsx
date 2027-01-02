import L from 'leaflet';
import {useEffect, useMemo, useRef, useState} from 'react';
import type {CountriesDataset, IncidentRecord} from '../types/intelligence';
import {
  computeCountrySummaries,
  filterByDays,
  type CountrySummary,
} from '../utils/analytics';
import {categoryHex, formatDateShort, formatFinancialRecord, severityHex} from '../utils/formatters';

interface GlobalThreatMapProps {
  incidents: IncidentRecord[];
  countriesRef: CountriesDataset;
  heightClass?: string;
  showControls?: boolean;
  externalMode?: 'markers' | 'clusters' | 'heatmap';
  externalDays?: number | 'all';
  namedOnly?: boolean;
  financialOnly?: boolean;
  activeFilterLabel?: string | null;
  onClearExternalFilter?: () => void;
  onSelectCountry: (country: CountrySummary) => void;
  onSelectIncident: (incident: IncidentRecord) => void;
}

const KEYLESS_OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

export function GlobalThreatMap({
  incidents,
  countriesRef,
  heightClass = 'h-[360px] sm:h-[440px] lg:h-[520px]',
  showControls = true,
  externalMode,
  externalDays,
  namedOnly = false,
  financialOnly = false,
  activeFilterLabel = null,
  onClearExternalFilter,
  onSelectCountry,
  onSelectIncident,
}: GlobalThreatMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const hintTimerRef = useRef<number | null>(null);

  const [daysFilter, setDaysFilter] = useState<number | 'all'>('all');
  const [industryFilter, setIndustryFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'markers' | 'clusters' | 'heatmap'>('heatmap');
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [touchPanUnlocked, setTouchPanUnlocked] = useState(false);
  const [scrollHint, setScrollHint] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(pointer: coarse)');
    const update = () => setIsTouchDevice(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  useEffect(() => {
    if (externalMode) setViewMode(externalMode);
  }, [externalMode]);

  useEffect(() => {
    if (externalDays !== undefined) setDaysFilter(externalDays);
  }, [externalDays]);

  const availableIndustries = useMemo(
    () => Array.from(new Set(incidents.map((i) => i.industry))).sort(),
    [incidents],
  );

  const filteredIncidents = useMemo(() => {
    let list = filterByDays(incidents, daysFilter);
    if (industryFilter !== 'all') list = list.filter((i) => i.industry === industryFilter);
    if (categoryFilter === 'ai') {
      list = list.filter(
        (i) =>
          i.attack_category === 'AI-Enabled Attack' ||
          i.attack_category === 'Attack Targeting AI System',
      );
    }
    if (namedOnly) {
      list = list.filter((i) => i.company_name && i.company_name !== 'Undisclosed Organisation');
    }
    if (financialOnly) {
      list = list.filter(
        (i) =>
          i.financial_loss_usd !== null &&
          (i.financial_loss_classification === 'confirmed_direct_loss' ||
            i.financial_loss_classification === 'estimated_loss'),
      );
    }
    return list;
  }, [incidents, daysFilter, industryFilter, categoryFilter, namedOnly, financialOnly]);

  const countrySummaries = useMemo(
    () => computeCountrySummaries(filteredIncidents, countriesRef),
    [filteredIncidents, countriesRef],
  );

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const container = containerRef.current;
    const coarse =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(pointer: coarse)').matches);

    const map = L.map(container, {
      center: [20, 10],
      zoom: 2,
      minZoom: 2,
      maxZoom: 10,
      worldCopyJump: true,
      zoomControl: true,
      attributionControl: true,
      scrollWheelZoom: false,
      dragging: !coarse,
    });

    L.tileLayer(KEYLESS_OSM_TILE_URL, {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
      className: 'cw-dark-tiles',
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    const isMac =
      typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);
    const zoomHint = isMac ? 'Use ⌘ + scroll to zoom the map' : 'Use Ctrl + scroll to zoom the map';
    let lastWheelZoomAt = 0;

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const now = Date.now();
        if (now - lastWheelZoomAt > 220) {
          lastWheelZoomAt = now;
          if (e.deltaY < 0) map.zoomIn(1);
          else if (e.deltaY > 0) map.zoomOut(1);
        }
        setScrollHint(null);
      } else {
        setScrollHint(zoomHint);
        if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
        hintTimerRef.current = window.setTimeout(() => setScrollHint(null), 1600);
      }
    };

    container.addEventListener('wheel', onWheel, {passive: false});

    return () => {
      container.removeEventListener('wheel', onWheel);
      if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Sync dragging state so touch devices can scroll past the map naturally by default
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (isTouchDevice && !touchPanUnlocked) {
      map.dragging.disable();
    } else {
      map.dragging.enable();
    }
  }, [isTouchDevice, touchPanUnlocked]);

  // Re-render markers, clusters, or heatmap whenever data/filters/mode change
  useEffect(() => {
    const group = layerGroupRef.current;
    const map = mapRef.current;
    if (!group || !map) return;

    group.clearLayers();

    if (countrySummaries.length === 0) return;

    const maxCount = Math.max(...countrySummaries.map((c) => c.count), 1);

    if (viewMode === 'heatmap') {
      for (const cs of countrySummaries) {
        const intensity = Math.max(0.25, cs.count / maxCount);
        const radiusMeters = 450_000 + intensity * 1_150_000;
        const circle = L.circle([cs.lat, cs.lng], {
          radius: radiusMeters,
          stroke: false,
          fillColor: intensity > 0.65 ? '#FF4D5A' : intensity > 0.35 ? '#FF9F43' : '#36A3FF',
          fillOpacity: 0.28 + intensity * 0.28,
        });
        circle.bindTooltip(
          `<div style="min-width:160px">
            <div style="font-weight:600;color:#F3F6FA">${cs.name}</div>
            <div style="color:#9AAABD;margin-top:2px">${cs.count} qualifying incident${cs.count === 1 ? '' : 's'}</div>
          </div>`,
          {className: 'cw-tooltip', sticky: true},
        );
        circle.on('click', () => onSelectCountry(cs));
        circle.addTo(group);
      }
      return;
    }

    if (viewMode === 'clusters') {
      for (const cs of countrySummaries) {
        const size = Math.min(52, 26 + cs.count * 5);
        const hasCritical = cs.incidents.some((i) => i.severity === 'critical');
        const ringColor = hasCritical ? '#FF4D5A' : '#36A3FF';

        const icon = L.divIcon({
          className: 'cw-cluster-icon',
          html: `<button type="button" style="width:${size}px;height:${size}px;border-radius:9999px;background:rgba(18,30,48,0.92);border:2px solid ${ringColor};color:#F3F6FA;font-family:'IBM Plex Mono',monospace;font-size:12px;font-weight:600;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,0.45);">${cs.count}</button>`,
          iconSize: [size, size],
          iconAnchor: [size / 2, size / 2],
        });

        const marker = L.marker([cs.lat, cs.lng], {icon});
        marker.bindTooltip(
          `<div style="min-width:180px">
            <div style="font-weight:600;color:#F3F6FA">${cs.name} (${cs.code})</div>
            <div style="color:#9AAABD;margin-top:2px">${cs.count} major incident${cs.count === 1 ? '' : 's'} · ${cs.industries.length} industr${cs.industries.length === 1 ? 'y' : 'ies'}</div>
            <div style="color:#36A3FF;margin-top:4px;font-size:11px">Click for country intelligence</div>
          </div>`,
          {className: 'cw-tooltip', direction: 'top', offset: [0, -10]},
        );
        marker.on('click', () => onSelectCountry(cs));
        marker.addTo(group);
      }
      return;
    }

    // Individual incident markers (deterministic slight radial offset when sharing country centroid)
    for (const cs of countrySummaries) {
      cs.incidents.forEach((inc, idx) => {
        const angle = (idx * 2 * Math.PI) / Math.max(cs.incidents.length, 1);
        const spread = cs.incidents.length === 1 ? 0 : 1.4;
        const lat = cs.lat + Math.sin(angle) * spread;
        const lng = cs.lng + Math.cos(angle) * spread;

        const isTargeted = inc.attack_category === 'Attack Targeting AI System';
        const isGeneral = inc.attack_category === 'General Cyberattack';
        const color = categoryHex(inc.attack_category);
        const borderColor = severityHex(inc.severity);

        const icon = L.divIcon({
          className: 'cw-incident-icon',
          html: `<button type="button" style="width:14px;height:14px;background:${color};border:2px solid ${borderColor};border-radius:${
            isTargeted || isGeneral ? '2px' : '9999px'
          };transform:${isTargeted ? 'rotate(45deg)' : 'none'};cursor:pointer;display:block;"></button>`,
          iconSize: [14, 14],
          iconAnchor: [7, 7],
        });

        const marker = L.marker([lat, lng], {icon});
        marker.bindTooltip(
          `<div style="min-width:210px">
            <div style="font-weight:600;color:#F3F6FA">${inc.company_name}</div>
            <div style="color:#9AAABD;margin-top:2px">${cs.name} · ${inc.industry}</div>
            <div style="color:#9AAABD;margin-top:2px">${inc.attack_type}</div>
            <div style="color:#F3F6FA;margin-top:4px;font-family:'IBM Plex Mono',monospace;font-size:11px">${formatDateShort(inc.publication_date)} · ${formatFinancialRecord(inc)}</div>
          </div>`,
          {className: 'cw-tooltip', direction: 'top', offset: [0, -8]},
        );
        marker.on('click', () => onSelectIncident(inc));
        marker.addTo(group);
      });
    }
  }, [countrySummaries, viewMode, onSelectCountry, onSelectIncident]);

  return (
    <div className="bg-[#121E30] border border-[#26364B] rounded overflow-hidden flex flex-col">
      {showControls && (
        <div className="px-4 py-3 border-b border-[#26364B] bg-[#0E1726] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {activeFilterLabel && onClearExternalFilter && (
              <button
                type="button"
                onClick={() => {
                  setDaysFilter('all');
                  setIndustryFilter('all');
                  setCategoryFilter('all');
                  onClearExternalFilter();
                }}
                className="px-2.5 py-1.5 text-xs font-semibold rounded bg-[#19283C] border border-[#36A3FF]/70 text-[#36A3FF] hover:bg-[#36A3FF] hover:text-[#080D18] transition-colors whitespace-nowrap"
              >
                {activeFilterLabel} ×
              </button>
            )}
            <select
              aria-label="Filter map by time range"
              value={String(daysFilter)}
              onChange={(e) => setDaysFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))}
              className="bg-[#121E30] border border-[#26364B] rounded px-2.5 py-1.5 text-xs text-[#F3F6FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36A3FF]"
            >
              <option value="all">All Time</option>
              <option value="1">Last 24 Hours</option>
              <option value="7">Last 7 Days</option>
              <option value="30">Last 30 Days</option>
              <option value="90">Last 90 Days</option>
              <option value="365">Last Year</option>
            </select>

            <select
              aria-label="Filter map by industry"
              value={industryFilter}
              onChange={(e) => setIndustryFilter(e.target.value)}
              className="bg-[#121E30] border border-[#26364B] rounded px-2.5 py-1.5 text-xs text-[#F3F6FA] max-w-[200px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36A3FF]"
            >
              <option value="all">All Industries</option>
              {availableIndustries.map((ind) => (
                <option key={ind} value={ind}>
                  {ind}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter map by attack category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-[#121E30] border border-[#26364B] rounded px-2.5 py-1.5 text-xs text-[#F3F6FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36A3FF]"
            >
              <option value="all">All cyberattacks</option>
              <option value="ai">AI-assisted cyberattacks</option>
            </select>
          </div>

          <div className="flex items-center gap-1 p-0.5 bg-[#080D18] border border-[#26364B] rounded">
            {(['clusters', 'markers', 'heatmap'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors capitalize whitespace-nowrap ${
                  viewMode === mode
                    ? 'bg-[#19283C] text-[#F3F6FA]'
                    : 'text-[#9AAABD] hover:text-[#F3F6FA]'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className={`relative w-full ${heightClass} ${isTouchDevice && !touchPanUnlocked ? 'cw-touch-scroll' : ''}`}>
        <div ref={containerRef} className="h-full w-full z-0" />
        {isTouchDevice && (
          <button
            type="button"
            onClick={() => setTouchPanUnlocked((v) => !v)}
            className="absolute top-2.5 right-2.5 z-[400] px-2.5 py-1.5 rounded text-[11px] font-semibold bg-[#0E1726]/95 border border-[#26364B] text-[#F3F6FA] hover:border-[#36A3FF]/60 transition-colors"
            aria-pressed={touchPanUnlocked}
          >
            {touchPanUnlocked ? 'Lock map' : 'Move map'}
          </button>
        )}
        {scrollHint && (
          <div className="pointer-events-none absolute inset-x-4 top-3 z-[400] flex justify-center">
            <span className="bg-[#0E1726]/92 border border-[#26364B] rounded px-3 py-1 text-[11.5px] font-medium text-[#F3F6FA]">
              {scrollHint}
            </span>
          </div>
        )}
        {countrySummaries.length === 0 && (
          <div className="pointer-events-none absolute inset-x-4 bottom-4 z-[400] flex justify-center">
            <div className="bg-[#0E1726]/95 border border-[#26364B] rounded px-4 py-2.5 text-xs text-[#9AAABD] max-w-lg text-center">
              Map ready. Zero verified victim-country markers match the current dataset or filters.
              Markers plot victim organisation country centroids only — never assumed attacker locations.
            </div>
          </div>
        )}
      </div>

      {/* Clear Geographical Attribution Legend */}
      <div className="px-4 py-2.5 border-t border-[#26364B] bg-[#0E1726] flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#9AAABD]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#36A3FF]" aria-hidden="true" />
            <span>AI-Enabled Attack</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rotate-45 bg-[#FF9F43]" aria-hidden="true" />
            <span>Targeting AI System</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-[2px] bg-[#A78BFA]" aria-hidden="true" />
            <span>Cyberattack (Non-AI / Unspecified)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full border border-[#FF4D5A]" aria-hidden="true" />
            <span>Critical severity ring</span>
          </span>
        </div>
      </div>
    </div>
  );
}

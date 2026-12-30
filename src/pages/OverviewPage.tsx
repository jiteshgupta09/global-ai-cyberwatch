import {useMemo, useState} from 'react';
import {IndustryDistributionBar} from '../charts/IndustryCharts';
import {IncidentTimelineChart} from '../charts/TimelineCharts';
import {DataFreshnessBanner} from '../components/DataFreshnessBanner';
import {EmptyDatasetState} from '../components/EmptyDatasetState';
import {KpiCard} from '../components/KpiCard';
import {GlobalThreatMap} from '../maps/GlobalThreatMap';
import type {CyberWatchBundle, IncidentRecord, PageId} from '../types/intelligence';
import {
  buildTimelineSeries,
  computeFinancialBreakdown,
  computeIndustryStats,
  computeKpis,
  computeTrendLabel,
  filterByDays,
  type CountrySummary,
} from '../utils/analytics';
import {
  formatDateShort,
  formatFinancialRecord,
  formatUsd,
  severityTextClass,
} from '../utils/formatters';

interface OverviewPageProps {
  bundle: CyberWatchBundle;
  qualified: IncidentRecord[];
  watchlistCount: number;
  onNavigate: (page: PageId) => void;
  onRefresh: () => void;
  onSelectIncident: (inc: IncidentRecord) => void;
  onSelectCountry: (country: CountrySummary) => void;
}

type MapTileFilter =
  | 'all'
  | 'countries'
  | 'companies'
  | 'industries'
  | 'financial'
  | 'last24h';

export function OverviewPage({
  bundle,
  qualified,
  watchlistCount,
  onNavigate,
  onRefresh,
  onSelectIncident,
  onSelectCountry,
}: OverviewPageProps) {
  const [granularity, setGranularity] = useState<'daily' | 'weekly' | 'monthly'>('monthly');
  const [activeTile, setActiveTile] = useState<MapTileFilter>('all');

  const kpis = useMemo(() => computeKpis(qualified), [qualified]);
  const financials = useMemo(() => computeFinancialBreakdown(qualified), [qualified]);
  const industryRows = useMemo(
    () => computeIndustryStats(qualified, bundle.industries),
    [qualified, bundle.industries],
  );
  const timelineData = useMemo(
    () => buildTimelineSeries(qualified, granularity),
    [qualified, granularity],
  );

  const recent7d = useMemo(() => filterByDays(qualified, 7).length, [qualified]);
  const prior7d = useMemo(() => {
    const all14 = filterByDays(qualified, 14).length;
    return Math.max(0, all14 - recent7d);
  }, [qualified, recent7d]);

  const oldestAgeDays = useMemo(() => {
    if (qualified.length === 0) return 0;
    const minMs = Math.min(
      ...qualified.map((i) => new Date(i.publication_date).getTime()).filter(Number.isFinite),
    );
    return Number.isFinite(minMs) ? Math.floor((Date.now() - minMs) / 86_400_000) : 0;
  }, [qualified]);

  const monitoredSourceCount =
    bundle.sources.rss_feeds.filter((f) => f.enabled).length +
    (bundle.sources.gdelt.enabled ? 1 : 0);

  const mapPreset = useMemo(() => {
    switch (activeTile) {
      case 'countries':
        return {mode: 'clusters' as const, days: 'all' as const, namedOnly: false, financialOnly: false, label: 'Country clusters'};
      case 'companies':
        return {mode: 'markers' as const, days: 'all' as const, namedOnly: true, financialOnly: false, label: 'Named organizations'};
      case 'industries':
        return {mode: 'heatmap' as const, days: 'all' as const, namedOnly: false, financialOnly: false, label: 'Sector density heatmap'};
      case 'financial':
        return {mode: 'markers' as const, days: 'all' as const, namedOnly: false, financialOnly: true, label: 'Disclosed losses only'};
      case 'last24h':
        return {mode: 'markers' as const, days: 1 as const, namedOnly: false, financialOnly: false, label: 'Last 24 hours'};
      default:
        return {mode: 'clusters' as const, days: 'all' as const, namedOnly: false, financialOnly: false, label: null};
    }
  }, [activeTile]);

  const handleTileClick = (tile: MapTileFilter) => {
    setActiveTile((prev) => (prev === tile ? 'all' : tile));
    document.getElementById('global-threat-map-section')?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
    });
  };

  return (
    <div className="space-y-5">
      {/* Compact Header & Live Status */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#F3F6FA]">
            Global Threat Overview
          </h1>
          <p className="mt-0.5 text-sm text-[#AAB9CC]">
            Click any metric tile below to switch the interactive world map view.
          </p>
        </div>

        <DataFreshnessBanner
          metadata={bundle.metadata}
          monitoredSourceCount={monitoredSourceCount}
        />
      </div>

      {/* 6 Clickable Executive KPI Tiles */}
      <section aria-label="Key Intelligence Metrics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
        <KpiCard
          label="Total Major AI Incidents"
          value={String(kpis.totalIncidents)}
          subtext="Show all incidents on map"
          accent="accent"
          active={activeTile === 'all'}
          onClick={() => handleTileClick('all')}
        />
        <KpiCard
          label="Countries Affected"
          value={String(kpis.countriesAffected)}
          subtext="View country clusters"
          active={activeTile === 'countries'}
          onClick={() => handleTileClick('countries')}
        />
        <KpiCard
          label="Companies Affected"
          value={String(kpis.companiesAffected)}
          subtext="Filter named victims"
          active={activeTile === 'companies'}
          onClick={() => handleTileClick('companies')}
        />
        <KpiCard
          label="Industries Impacted"
          value={String(kpis.industriesImpacted)}
          subtext="View heatmap density"
          active={activeTile === 'industries'}
          onClick={() => handleTileClick('industries')}
        />
        <KpiCard
          label="Reported Financial Losses"
          value={kpis.totalReportedLossUsd > 0 ? formatUsd(kpis.totalReportedLossUsd, true) : '$0'}
          subtext={
            kpis.totalReportedLossUsd > 0
              ? 'Filter disclosed losses'
              : 'Excludes ransom demands'
          }
          accent={kpis.totalReportedLossUsd > 0 ? 'critical' : 'default'}
          active={activeTile === 'financial'}
          onClick={() => handleTileClick('financial')}
        />
        <KpiCard
          label="Major Incidents (Last 24h)"
          value={String(kpis.last24HoursCount)}
          subtext={
            kpis.hasPrior24hComparison && kpis.prior24HoursDelta !== null
              ? `${kpis.prior24HoursDelta >= 0 ? '+' : ''}${kpis.prior24HoursDelta} vs prior 24h`
              : 'Filter last 24 hours'
          }
          accent={kpis.last24HoursCount > 0 ? 'high' : 'default'}
          active={activeTile === 'last24h'}
          onClick={() => handleTileClick('last24h')}
        />
      </section>

      {/* Dominant Full-Width Interactive World Map */}
      <section id="global-threat-map-section" aria-label="Global Threat Map" className="scroll-mt-20">
        <GlobalThreatMap
          incidents={qualified}
          countriesRef={bundle.countries}
          heightClass="h-[580px]"
          externalMode={mapPreset.mode}
          externalDays={mapPreset.days}
          namedOnly={mapPreset.namedOnly}
          financialOnly={mapPreset.financialOnly}
          activeFilterLabel={mapPreset.label}
          onClearExternalFilter={() => setActiveTile('all')}
          onSelectCountry={onSelectCountry}
          onSelectIncident={onSelectIncident}
        />
      </section>

      {qualified.length === 0 ? (
        <EmptyDatasetState
          title={
            watchlistCount > 0
              ? `No confirmed major incidents yet — ${watchlistCount} report${watchlistCount === 1 ? '' : 's'} queued for review`
              : undefined
          }
          description={
            watchlistCount > 0
              ? `Our latest news monitoring cycle identified ${watchlistCount} AI-related report${watchlistCount === 1 ? '' : 's'}. They are kept separately in the Watchlist under News and Victims until corroborating evidence confirms both AI involvement and material impact.`
              : undefined
          }
          onNavigate={onNavigate}
          onRefresh={onRefresh}
        />
      ) : (
        <>
          {/* Latest Major Incidents + Financial & Radar Summaries */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-stretch">
            <section className="xl:col-span-2 bg-[#121E30] border border-[#26364B] rounded flex flex-col">
              <div className="px-5 py-4 border-b border-[#26364B] flex items-center justify-between gap-3">
                <h2 className="font-display text-sm font-semibold text-[#F3F6FA]">
                  Latest Major AI Cyber Incidents
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('news')}
                  className="text-xs font-medium text-[#36A3FF] hover:underline whitespace-nowrap"
                >
                  View all news
                </button>
              </div>
              <div className="divide-y divide-[#26364B]">
                {qualified.slice(0, 6).map((inc) => (
                  <button
                    key={inc.incident_id}
                    type="button"
                    onClick={() => onSelectIncident(inc)}
                    className="w-full text-left px-5 py-3.5 hover:bg-[#19283C] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#F3F6FA] truncate">
                        {inc.company_name} — {inc.attack_type}
                      </p>
                      <p className="mt-0.5 text-xs text-[#AAB9CC] truncate">
                        {inc.country || 'Country undisclosed'} · {inc.industry} ·{' '}
                        {inc.primary_source.publisher}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 text-xs tabular-nums">
                      <span className={`font-semibold capitalize ${severityTextClass(inc.severity)}`}>
                        {inc.severity}
                      </span>
                      <span className="font-semibold text-[#F3F6FA]">{formatFinancialRecord(inc)}</span>
                      <span className="text-[#AAB9CC]">{formatDateShort(inc.publication_date)}</span>
                    </div>
                  </button>
                ))}
              </div>
            </section>

            <section className="flex flex-col gap-4">
              <div className="bg-[#121E30] border border-[#26364B] rounded p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-sm font-semibold text-[#F3F6FA]">
                    Financial Impact Summary
                  </h2>
                  <button
                    type="button"
                    onClick={() => onNavigate('financial')}
                    className="text-xs font-medium text-[#36A3FF] hover:underline"
                  >
                    Details
                  </button>
                </div>
                <dl className="space-y-2.5 text-xs tabular-nums">
                  <div className="flex justify-between">
                    <dt className="text-[#AAB9CC]">Confirmed direct losses</dt>
                    <dd className="font-semibold text-[#F3F6FA]">{formatUsd(financials.confirmedLossUsd, true)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#AAB9CC]">Estimated losses</dt>
                    <dd className="font-semibold text-[#F3F6FA]">{formatUsd(financials.estimatedLossUsd, true)}</dd>
                  </div>
                  <div className="flex justify-between border-t border-[#26364B] pt-2">
                    <dt className="text-[#AAB9CC]">Ransom demands (separate)</dt>
                    <dd className="font-semibold text-[#F5C451]">{formatUsd(financials.ransomDemandUsd, true)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#AAB9CC]">Potential exposure (separate)</dt>
                    <dd className="font-semibold text-[#AAB9CC]">{formatUsd(financials.potentialExposureUsd, true)}</dd>
                  </div>
                </dl>
              </div>

              <div className="bg-[#121E30] border border-[#26364B] rounded p-5 space-y-3 flex-1">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-sm font-semibold text-[#F3F6FA]">
                    AI Cyber Risk Radar
                  </h2>
                  <button
                    type="button"
                    onClick={() => onNavigate('radar')}
                    className="text-xs font-medium text-[#36A3FF] hover:underline"
                  >
                    Open Radar
                  </button>
                </div>
                <p className="text-xs text-[#AAB9CC] leading-relaxed">
                  7-day reporting trend:{' '}
                  <strong className="text-[#F3F6FA]">
                    {computeTrendLabel(recent7d, prior7d, oldestAgeDays)}
                  </strong>
                  . Based strictly on verified incident records rather than raw news volume.
                </p>
                <div className="text-xs text-[#AAB9CC] space-y-1 tabular-nums">
                  <p>
                    AI-Enabled Attacks:{' '}
                    <span className="font-semibold text-[#F3F6FA]">
                      {qualified.filter((i) => i.attack_category === 'AI-Enabled Attack').length}
                    </span>
                  </p>
                  <p>
                    Attacks Targeting AI Systems:{' '}
                    <span className="font-semibold text-[#F3F6FA]">
                      {qualified.filter((i) => i.attack_category === 'Attack Targeting AI System').length}
                    </span>
                  </p>
                  <p>
                    Cyberattacks (Non-AI / Unspecified):{' '}
                    <span className="font-semibold text-[#F3F6FA]">
                      {qualified.filter((i) => i.attack_category === 'General Cyberattack').length}
                    </span>
                  </p>
                </div>
              </div>
            </section>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            <section className="bg-[#121E30] border border-[#26364B] rounded p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-display text-sm font-semibold text-[#F3F6FA]">
                  Industry Distribution
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('industries')}
                  className="text-xs font-medium text-[#36A3FF] hover:underline"
                >
                  All 13 industries
                </button>
              </div>
              <IndustryDistributionBar rows={industryRows} />
            </section>

            <section className="bg-[#121E30] border border-[#26364B] rounded p-5">
              <div className="flex items-center justify-between mb-3 gap-2">
                <h2 className="font-display text-sm font-semibold text-[#F3F6FA]">
                  Significant Incident Timeline
                </h2>
                <div className="flex items-center gap-1 bg-[#080D18] border border-[#26364B] rounded p-0.5">
                  {(['daily', 'weekly', 'monthly'] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGranularity(g)}
                      className={`px-2 py-0.5 text-xs font-medium rounded capitalize ${
                        granularity === g ? 'bg-[#19283C] text-[#F3F6FA]' : 'text-[#AAB9CC]'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
              <IncidentTimelineChart data={timelineData} />
            </section>
          </div>
        </>
      )}
    </div>
  );
}

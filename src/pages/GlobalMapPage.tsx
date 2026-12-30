import {useMemo} from 'react';
import {GlobalThreatMap} from '../maps/GlobalThreatMap';
import type {CyberWatchBundle, IncidentRecord} from '../types/intelligence';
import {computeCountrySummaries, type CountrySummary} from '../utils/analytics';
import {formatUsd} from '../utils/formatters';

interface GlobalMapPageProps {
  bundle: CyberWatchBundle;
  qualified: IncidentRecord[];
  onSelectCountry: (country: CountrySummary) => void;
  onSelectIncident: (incident: IncidentRecord) => void;
}

export function GlobalMapPage({
  bundle,
  qualified,
  onSelectCountry,
  onSelectIncident,
}: GlobalMapPageProps) {
  const summaries = useMemo(
    () => computeCountrySummaries(qualified, bundle.countries),
    [qualified, bundle.countries],
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-semibold text-[#F3F6FA]">
          Global AI Cyberattack Map
        </h2>
        <p className="mt-1 text-sm text-[#9AAABD]">
          Zoom, pan, switch between country clusters, individual markers, or heatmap density. Click
          any country or marker to inspect affected organizations and original source articles.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6 items-start">
        <div className="xl:col-span-3">
          <GlobalThreatMap
            incidents={qualified}
            countriesRef={bundle.countries}
            heightClass="h-[600px]"
            onSelectCountry={onSelectCountry}
            onSelectIncident={onSelectIncident}
          />
        </div>

        <aside className="bg-[#121E30] border border-[#26364B] rounded overflow-hidden">
          <div className="px-4 py-3.5 border-b border-[#26364B] bg-[#0E1726]">
            <h3 className="font-display text-sm font-semibold text-[#F3F6FA]">
              Affected Countries ({summaries.length})
            </h3>
            <p className="text-[11px] text-[#9AAABD] mt-0.5">
              Ranked by qualifying incident count
            </p>
          </div>
          {summaries.length === 0 ? (
            <div className="p-4 text-xs text-[#9AAABD] leading-relaxed">
              No victim countries recorded yet. Once verified incidents include a confirmed victim
              country, they will appear here ranked by incident volume.
            </div>
          ) : (
            <div className="divide-y divide-[#26364B] max-h-[540px] overflow-y-auto">
              {summaries.map((cs) => (
                <button
                  key={cs.code}
                  type="button"
                  onClick={() => onSelectCountry(cs)}
                  className="w-full text-left px-4 py-3 hover:bg-[#19283C] transition-colors flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#F3F6FA] truncate">
                      {cs.name}
                    </p>
                    <p className="text-[11px] text-[#9AAABD] tabular-nums">
                      {cs.industries.length} sector{cs.industries.length === 1 ? '' : 's'}
                      {cs.reportedLossUsd > 0 ? ` · ${formatUsd(cs.reportedLossUsd, true)}` : ''}
                    </p>
                  </div>
                  <span className="font-mono text-sm font-semibold text-[#36A3FF] tabular-nums shrink-0">
                    {cs.count}
                  </span>
                </button>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

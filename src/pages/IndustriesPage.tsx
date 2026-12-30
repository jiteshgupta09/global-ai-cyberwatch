import {useMemo, useState} from 'react';
import {
  IndustryDistributionBar,
  IndustryLossesBar,
  IndustrySeverityStackedBar,
  IndustryShareDonut,
} from '../charts/IndustryCharts';
import {EmptyDatasetState} from '../components/EmptyDatasetState';
import type {CyberWatchBundle, IncidentRecord, PageId} from '../types/intelligence';
import {computeIndustryStats} from '../utils/analytics';
import {formatDateShort, formatFinancialRecord, formatUsd, severityTextClass} from '../utils/formatters';

interface IndustriesPageProps {
  bundle: CyberWatchBundle;
  qualified: IncidentRecord[];
  onSelectIncident: (inc: IncidentRecord) => void;
  onNavigate: (page: PageId) => void;
  onRefresh: () => void;
}

export function IndustriesPage({
  bundle,
  qualified,
  onSelectIncident,
  onNavigate,
  onRefresh,
}: IndustriesPageProps) {
  const [selectedIndustry, setSelectedIndustry] = useState<string | null>(null);

  const rows = useMemo(
    () => computeIndustryStats(qualified, bundle.industries),
    [qualified, bundle.industries],
  );

  const matchingIncidents = useMemo(
    () =>
      selectedIndustry
        ? qualified.filter((i) => i.industry === selectedIndustry)
        : [],
    [qualified, selectedIndustry],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#F3F6FA]">
            Industry Threat Intelligence
          </h2>
          <p className="mt-1 text-sm text-[#9AAABD]">
            All qualifying major AI-related cyberattacks mapped across 13 standardized sectors. Click
            any chart bar or donut segment to filter affected organizations.
          </p>
        </div>
        {selectedIndustry && (
          <button
            type="button"
            onClick={() => setSelectedIndustry(null)}
            className="px-3 py-1.5 text-xs font-medium text-[#36A3FF] bg-[#121E30] border border-[#26364B] rounded hover:border-[#36A3FF]"
          >
            Clear filter: {selectedIndustry}
          </button>
        )}
      </div>

      {qualified.length === 0 ? (
        <EmptyDatasetState
          title="Industry visualizations awaiting verified incident records"
          onNavigate={onNavigate}
          onRefresh={onRefresh}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <section className="bg-[#121E30] border border-[#26364B] rounded p-5">
              <h3 className="font-display text-sm font-semibold text-[#F3F6FA] mb-2">
                Incident Distribution by Industry
              </h3>
              <IndustryDistributionBar rows={rows} onSelectIndustry={setSelectedIndustry} />
            </section>
            <section className="bg-[#121E30] border border-[#26364B] rounded p-5">
              <h3 className="font-display text-sm font-semibold text-[#F3F6FA] mb-2">
                Industry Share
              </h3>
              <IndustryShareDonut rows={rows} onSelectIndustry={setSelectedIndustry} />
            </section>
            <section className="bg-[#121E30] border border-[#26364B] rounded p-5">
              <h3 className="font-display text-sm font-semibold text-[#F3F6FA] mb-2">
                Reported Financial Losses by Industry (USD)
              </h3>
              <IndustryLossesBar rows={rows} onSelectIndustry={setSelectedIndustry} />
            </section>
            <section className="bg-[#121E30] border border-[#26364B] rounded p-5">
              <h3 className="font-display text-sm font-semibold text-[#F3F6FA] mb-2">
                Severity Distribution by Industry
              </h3>
              <IndustrySeverityStackedBar rows={rows} onSelectIndustry={setSelectedIndustry} />
            </section>
          </div>

          {selectedIndustry && (
            <section className="bg-[#121E30] border border-[#26364B] rounded overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#26364B] bg-[#0E1726]">
                <h3 className="font-display text-sm font-semibold text-[#F3F6FA]">
                  Incidents in {selectedIndustry} ({matchingIncidents.length})
                </h3>
              </div>
              <div className="divide-y divide-[#26364B]">
                {matchingIncidents.map((inc) => (
                  <button
                    key={inc.incident_id}
                    type="button"
                    onClick={() => onSelectIncident(inc)}
                    className="w-full text-left px-5 py-3 hover:bg-[#19283C] flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-medium text-sm text-[#F3F6FA]">{inc.company_name}</p>
                      <p className="text-[#9AAABD] mt-0.5">
                        {inc.attack_type} · {inc.country || 'Undisclosed country'}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 tabular-nums">
                      <span className={`capitalize font-medium ${severityTextClass(inc.severity)}`}>
                        {inc.severity}
                      </span>
                      <span className="font-mono text-[#F3F6FA]">{formatFinancialRecord(inc)}</span>
                      <span className="font-mono text-[#9AAABD]">
                        {formatDateShort(inc.publication_date)}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {/* Full 13-Industry Reference Table */}
      <section className="bg-[#121E30] border border-[#26364B] rounded overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#26364B] bg-[#0E1726]">
          <h3 className="font-display text-sm font-semibold text-[#F3F6FA]">
            Standardized 13-Industry Coverage Matrix
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#26364B] text-[#9AAABD] bg-[#0E1726]/60">
              <tr>
                <th className="py-2.5 px-4 font-medium">Industry</th>
                <th className="py-2.5 px-4 font-medium text-right">Incidents</th>
                <th className="py-2.5 px-4 font-medium text-right">Companies</th>
                <th className="py-2.5 px-4 font-medium text-right">Critical</th>
                <th className="py-2.5 px-4 font-medium text-right">High</th>
                <th className="py-2.5 px-4 font-medium text-right">Reported Losses (USD)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#26364B] tabular-nums">
              {rows.map((r) => (
                <tr
                  key={r.industry}
                  onClick={() => r.count > 0 && setSelectedIndustry(r.industry)}
                  className={`${r.count > 0 ? 'cursor-pointer hover:bg-[#19283C]' : ''} transition-colors`}
                >
                  <td className="py-2.5 px-4 text-[#F3F6FA] font-medium">{r.industry}</td>
                  <td className="py-2.5 px-4 text-right font-mono text-[#F3F6FA]">{r.count}</td>
                  <td className="py-2.5 px-4 text-right font-mono text-[#9AAABD]">{r.companiesCount}</td>
                  <td className="py-2.5 px-4 text-right font-mono text-[#FF4D5A]">{r.critical}</td>
                  <td className="py-2.5 px-4 text-right font-mono text-[#FF9F43]">{r.high}</td>
                  <td className="py-2.5 px-4 text-right font-mono text-[#F3F6FA]">
                    {r.lossUsd > 0 ? formatUsd(r.lossUsd, true) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

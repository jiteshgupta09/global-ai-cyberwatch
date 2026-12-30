import {useMemo} from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {EmptyDatasetState} from '../components/EmptyDatasetState';
import type {CyberWatchBundle, IncidentRecord, PageId} from '../types/intelligence';
import {
  computeCountrySummaries,
  computeIndustryStats,
  computeTrendLabel,
  filterByDays,
} from '../utils/analytics';
import {formatDateShort, severityTextClass} from '../utils/formatters';

interface RiskRadarPageProps {
  bundle: CyberWatchBundle;
  qualified: IncidentRecord[];
  onSelectIncident: (inc: IncidentRecord) => void;
  onNavigate: (page: PageId) => void;
  onRefresh: () => void;
}

const TOOLTIP_STYLE = {
  backgroundColor: '#0E1726',
  border: '1px solid #26364B',
  borderRadius: '6px',
  color: '#F3F6FA',
  fontSize: '12px',
};

const MONITORED_VECTORS = [
  {key: 'deepfake', label: 'Deepfake Voice & Video Fraud', match: 'deepfake'},
  {key: 'ransomware', label: 'AI-Assisted Ransomware', match: 'ransomware'},
  {key: 'llm', label: 'Attacks Targeting LLM & AI Infrastructure', match: 'ai system'},
  {key: 'phishing', label: 'AI-Generated Phishing & BEC', match: 'phishing'},
];

export function RiskRadarPage({
  bundle,
  qualified,
  onSelectIncident,
  onNavigate,
  onRefresh,
}: RiskRadarPageProps) {
  const oldestHistoryDays = useMemo(() => {
    if (qualified.length === 0) return 0;
    const minMs = Math.min(...qualified.map((i) => new Date(i.publication_date).getTime()).filter(Number.isFinite));
    return Number.isFinite(minMs) ? Math.floor((Date.now() - minMs) / 86_400_000) : 0;
  }, [qualified]);

  const attackTypeSeries = useMemo(() => {
    const map = new Map<string, number>();
    for (const inc of qualified) {
      map.set(inc.attack_type, (map.get(inc.attack_type) || 0) + 1);
    }
    return Array.from(map.entries())
      .map(([name, count]) => ({name, count}))
      .sort((a, b) => b.count - a.count);
  }, [qualified]);

  const countrySummaries = useMemo(
    () => computeCountrySummaries(qualified, bundle.countries).slice(0, 8),
    [qualified, bundle.countries],
  );

  const industryRows = useMemo(
    () => computeIndustryStats(qualified, bundle.industries).filter((r) => r.count > 0),
    [qualified, bundle.industries],
  );

  const recent7d = useMemo(() => filterByDays(qualified, 7), [qualified]);
  const recent14d = useMemo(() => filterByDays(qualified, 14), [qualified]);
  const prior7dCount = Math.max(0, recent14d.length - recent7d.length);
  const overallTrend = computeTrendLabel(recent7d.length, prior7dCount, oldestHistoryDays);

  const criticalAlerts = useMemo(
    () => qualified.filter((i) => i.severity === 'critical' || i.severity === 'high').slice(0, 6),
    [qualified],
  );

  const vectorRows = useMemo(
    () =>
      MONITORED_VECTORS.map((vec) => {
        const matches = qualified.filter((i) =>
          vec.match === 'ai system'
            ? i.attack_category === 'Attack Targeting AI System'
            : i.attack_type.toLowerCase().includes(vec.match),
        );
        const r7 = filterByDays(matches, 7).length;
        const r14 = filterByDays(matches, 14).length;
        const p7 = Math.max(0, r14 - r7);
        return {
          ...vec,
          total: matches.length,
          recent7: r7,
          trend: computeTrendLabel(r7, p7, oldestHistoryDays),
          latest: matches[0] || null,
        };
      }),
    [qualified, oldestHistoryDays],
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-semibold text-[#F3F6FA]">AI Cyber Risk Radar</h2>
        <p className="mt-1 text-sm text-[#9AAABD]">
          Evidence-based pattern tracking derived strictly from qualifying incident records — not
          raw article counts or speculative predictions.
        </p>
      </div>

      {/* Transparent Weekly Summary */}
      <section className="bg-[#0E1726] border border-[#26364B] rounded p-5 grid grid-cols-1 md:grid-cols-3 gap-5">
        <div>
          <p className="text-xs text-[#9AAABD]">7-Day Incident Frequency Indicator</p>
          <p className="mt-1 font-display text-base font-semibold text-[#F3F6FA]">{overallTrend}</p>
          <p className="mt-1 text-xs text-[#9AAABD] tabular-nums">
            Last 7d: {recent7d.length} incident{recent7d.length === 1 ? '' : 's'} · Prior 7d:{' '}
            {prior7dCount}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#9AAABD]">Historical Observation Window</p>
          <p className="mt-1 font-mono text-base font-semibold text-[#F3F6FA] tabular-nums">
            {oldestHistoryDays} days retained
          </p>
          <p className="mt-1 text-xs text-[#9AAABD]">
            Minimum 14 days required before signaling directional changes.
          </p>
        </div>
        <div>
          <p className="text-xs text-[#9AAABD]">Coverage Note</p>
          <p className="mt-1 text-xs text-[#9AAABD] leading-relaxed">
            No industry or region is labeled high risk solely due to elevated news coverage. Trends
            reflect deduplicated qualifying incidents only.
          </p>
        </div>
      </section>

      {/* New Threat Technique Tracker */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {vectorRows.map((vec) => (
          <div key={vec.key} className="bg-[#121E30] border border-[#26364B] rounded p-4 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-display text-sm font-semibold text-[#F3F6FA]">{vec.label}</h3>
              <span className="font-mono text-sm font-semibold text-[#36A3FF] tabular-nums shrink-0">
                {vec.total}
              </span>
            </div>
            <p className="text-xs text-[#9AAABD]">
              Status: <span className="text-[#F3F6FA]">{vec.trend}</span> · {vec.recent7} in last
              7 days
            </p>
            {vec.latest ? (
              <button
                type="button"
                onClick={() => onSelectIncident(vec.latest!)}
                className="text-xs text-[#36A3FF] hover:underline text-left"
              >
                Latest supporting incident: {vec.latest.company_name} (
                {formatDateShort(vec.latest.publication_date)})
              </button>
            ) : (
              <p className="text-xs text-[#9AAABD]">No qualifying supporting incidents stored yet.</p>
            )}
          </div>
        ))}
      </section>

      {qualified.length === 0 ? (
        <EmptyDatasetState
          title="Risk radar trends await historical incident collection"
          description="As GitHub Actions collects and retains verified incidents over time, this radar will compute transparent directional indicators across industries, countries, and emerging AI attack techniques."
          onNavigate={onNavigate}
          onRefresh={onRefresh}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <section className="bg-[#121E30] border border-[#26364B] rounded p-5">
              <h3 className="font-display text-sm font-semibold text-[#F3F6FA] mb-2">
                Emerging AI Attack Techniques
              </h3>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={attackTypeSeries} layout="vertical" margin={{top: 8, right: 20, left: 10, bottom: 8}}>
                  <CartesianGrid stroke="#26364B" strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tick={{fill: '#9AAABD', fontSize: 11}} stroke="#26364B" />
                  <YAxis type="category" dataKey="name" width={180} tick={{fill: '#F3F6FA', fontSize: 10}} stroke="#26364B" />
                  <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{fill: '#19283C'}} />
                  <Bar dataKey="count" name="Incidents" fill="#36A3FF" radius={[0, 3, 3, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </section>

            <section className="bg-[#121E30] border border-[#26364B] rounded p-5">
              <h3 className="font-display text-sm font-semibold text-[#F3F6FA] mb-2">
                Geographic Concentration (Victim Countries)
              </h3>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={countrySummaries} layout="vertical" margin={{top: 8, right: 20, left: 10, bottom: 8}}>
                  <CartesianGrid stroke="#26364B" strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tick={{fill: '#9AAABD', fontSize: 11}} stroke="#26364B" />
                  <YAxis type="category" dataKey="name" width={130} tick={{fill: '#F3F6FA', fontSize: 11}} stroke="#26364B" />
                  <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{fill: '#19283C'}} />
                  <Bar dataKey="count" name="Incidents" fill="#FF9F43" radius={[0, 3, 3, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </section>
          </div>

          {/* Significant Incident Alerts & Repeat Industry Targeting */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <section className="bg-[#121E30] border border-[#26364B] rounded overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#26364B] bg-[#0E1726]">
                <h3 className="font-display text-sm font-semibold text-[#F3F6FA]">
                  Significant Incident Alerts (Critical & High)
                </h3>
              </div>
              <div className="divide-y divide-[#26364B]">
                {criticalAlerts.length === 0 ? (
                  <p className="p-5 text-xs text-[#9AAABD]">No critical or high severity incidents recorded.</p>
                ) : (
                  criticalAlerts.map((inc) => (
                    <button
                      key={inc.incident_id}
                      type="button"
                      onClick={() => onSelectIncident(inc)}
                      className="w-full text-left px-5 py-3 hover:bg-[#19283C] flex justify-between items-center gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-[#F3F6FA] truncate">
                          {inc.company_name} — {inc.attack_type}
                        </p>
                        <p className="text-[#9AAABD] mt-0.5 truncate">
                          {inc.industry} · {formatDateShort(inc.publication_date)}
                        </p>
                      </div>
                      <span className={`font-medium capitalize shrink-0 ${severityTextClass(inc.severity)}`}>
                        {inc.severity}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </section>

            <section className="bg-[#121E30] border border-[#26364B] rounded overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#26364B] bg-[#0E1726]">
                <h3 className="font-display text-sm font-semibold text-[#F3F6FA]">
                  Industries with Repeated Qualifying Incidents
                </h3>
              </div>
              <div className="divide-y divide-[#26364B]">
                {industryRows.map((row) => (
                  <div key={row.industry} className="px-5 py-3 flex items-center justify-between text-xs tabular-nums">
                    <span className="text-[#F3F6FA] font-medium">{row.industry}</span>
                    <span className="font-mono text-[#9AAABD]">
                      {row.count} incident{row.count === 1 ? '' : 's'}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}

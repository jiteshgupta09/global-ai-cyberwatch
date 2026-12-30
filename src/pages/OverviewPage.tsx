import {ArrowRight} from 'lucide-react';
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
  onNavigate: (page: PageId) => void;
  onRefresh: () => void;
  onSelectIncident: (inc: IncidentRecord) => void;
  onSelectCountry: (country: CountrySummary) => void;
}

export function OverviewPage({
  bundle,
  qualified,
  onNavigate,
  onRefresh,
  onSelectIncident,
  onSelectCountry,
}: OverviewPageProps) {
  const [granularity, setGranularity] = useState<'daily' | 'weekly' | 'monthly'>('monthly');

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
    const minMs = Math.min(...qualified.map((i) => new Date(i.publication_date).getTime()).filter(Number.isFinite));
    return Number.isFinite(minMs) ? Math.floor((Date.now() - minMs) / 86_400_000) : 0;
  }, [qualified]);

  const enabledRssCount = bundle.sources.rss_feeds.filter((f) => f.enabled).length;
  const gdeltQueryCount = bundle.sources.gdelt.queries.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#F3F6FA]">
            Global AI CyberWatch
          </h2>
          <p className="mt-1 text-sm text-[#9AAABD]">
            Tracking the global impact of major AI-driven cyber threats, affected organizations, and
            publicly reported financial losses.
          </p>
        </div>

        <DataFreshnessBanner
          metadata={bundle.metadata}
          enabledRssCount={enabledRssCount}
          gdeltQueryCount={gdeltQueryCount}
        />
      </div>

      {/* 6 Required Executive KPI Cards */}
      <section aria-label="Key Intelligence Metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-6 gap-4">
        <KpiCard
          label="Total Major AI Incidents"
          value={String(kpis.totalIncidents)}
          subtext="Confirmed & reported only"
          accent="accent"
        />
        <KpiCard
          label="Countries Affected"
          value={String(kpis.countriesAffected)}
          subtext="Victim country locations"
        />
        <KpiCard
          label="Companies Affected"
          value={String(kpis.companiesAffected)}
          subtext="Named organisations"
        />
        <KpiCard
          label="Industries Impacted"
          value={String(kpis.industriesImpacted)}
          subtext="Across 13 standard sectors"
        />
        <KpiCard
          label="Reported Financial Losses"
          value={kpis.totalReportedLossUsd > 0 ? formatUsd(kpis.totalReportedLossUsd, true) : '$0'}
          subtext={
            kpis.totalReportedLossUsd > 0
              ? `${formatUsd(kpis.confirmedLossUsd, true)} confirmed · ${formatUsd(kpis.estimatedLossUsd, true)} est.`
              : 'Excludes ransom demands'
          }
          accent={kpis.totalReportedLossUsd > 0 ? 'critical' : 'default'}
        />
        <KpiCard
          label="Major Incidents (Last 24h)"
          value={String(kpis.last24HoursCount)}
          subtext={
            kpis.hasPrior24hComparison && kpis.prior24HoursDelta !== null
              ? `${kpis.prior24HoursDelta >= 0 ? '+' : ''}${kpis.prior24HoursDelta} vs prior 24h`
              : 'Baseline collecting'
          }
          accent={kpis.last24HoursCount > 0 ? 'high' : 'default'}
        />
      </section>

      {/* Dominant Global Threat Map */}
      <section aria-label="Global Threat Map" className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-base font-semibold text-[#F3F6FA]">
              Global Threat Map
            </h3>
            <p className="text-xs text-[#9AAABD]">
              Interactive victim-country distribution of major AI-enabled and AI-targeted attacks.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('map')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#36A3FF] hover:underline whitespace-nowrap"
          >
            <span>Open Full Map</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <GlobalThreatMap
          incidents={qualified}
          countriesRef={bundle.countries}
          heightClass="h-[440px]"
          onSelectCountry={onSelectCountry}
          onSelectIncident={onSelectIncident}
        />
      </section>

      {qualified.length === 0 ? (
        <EmptyDatasetState onNavigate={onNavigate} onRefresh={onRefresh} />
      ) : (
        <>
          {/* Latest Major Incidents + Financial & Radar Summaries */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-stretch">
            <section className="xl:col-span-2 bg-[#121E30] border border-[#26364B] rounded flex flex-col">
              <div className="px-5 py-4 border-b border-[#26364B] flex items-center justify-between gap-3">
                <h3 className="font-display text-sm font-semibold text-[#F3F6FA]">
                  Latest Major AI Cyber Incidents
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigate('news')}
                  className="text-xs text-[#36A3FF] hover:underline whitespace-nowrap"
                >
                  View all feeds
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
                      <p className="mt-0.5 text-xs text-[#9AAABD] truncate">
                        {inc.country || 'Country undisclosed'} · {inc.industry} ·{' '}
                        {inc.primary_source.publisher}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 text-xs tabular-nums">
                      <span className={`font-medium capitalize ${severityTextClass(inc.severity)}`}>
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

            <section className="flex flex-col gap-4">
              <div className="bg-[#121E30] border border-[#26364B] rounded p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-semibold text-[#F3F6FA]">
                    Financial Impact Summary
                  </h3>
                  <button
                    type="button"
                    onClick={() => onNavigate('financial')}
                    className="text-xs text-[#36A3FF] hover:underline"
                  >
                    Details
                  </button>
                </div>
                <dl className="space-y-2.5 text-xs tabular-nums">
                  <div className="flex justify-between">
                    <dt className="text-[#9AAABD]">Confirmed direct losses</dt>
                    <dd className="font-mono text-[#F3F6FA]">{formatUsd(financials.confirmedLossUsd, true)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#9AAABD]">Estimated losses</dt>
                    <dd className="font-mono text-[#F3F6FA]">{formatUsd(financials.estimatedLossUsd, true)}</dd>
                  </div>
                  <div className="flex justify-between border-t border-[#26364B] pt-2">
                    <dt className="text-[#9AAABD]">Ransom demands (separate)</dt>
                    <dd className="font-mono text-[#F5C451]">{formatUsd(financials.ransomDemandUsd, true)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#9AAABD]">Potential exposure (separate)</dt>
                    <dd className="font-mono text-[#9AAABD]">{formatUsd(financials.potentialExposureUsd, true)}</dd>
                  </div>
                </dl>
              </div>

              <div className="bg-[#121E30] border border-[#26364B] rounded p-5 space-y-3 flex-1">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-semibold text-[#F3F6FA]">
                    AI Cyber Risk Radar
                  </h3>
                  <button
                    type="button"
                    onClick={() => onNavigate('radar')}
                    className="text-xs text-[#36A3FF] hover:underline"
                  >
                    Open Radar
                  </button>
                </div>
                <p className="text-xs text-[#9AAABD] leading-relaxed">
                  7-day reporting trend:{' '}
                  <strong className="text-[#F3F6FA]">
                    {computeTrendLabel(recent7d, prior7d, oldestAgeDays)}
                  </strong>
                  . Based strictly on verified incident records rather than raw article volume.
                </p>
                <div className="text-xs text-[#9AAABD] space-y-1 tabular-nums">
                  <p>
                    AI-Enabled Attacks:{' '}
                    <span className="font-mono text-[#F3F6FA]">
                      {qualified.filter((i) => i.attack_category === 'AI-Enabled Attack').length}
                    </span>
                  </p>
                  <p>
                    Attacks Targeting AI Systems:{' '}
                    <span className="font-mono text-[#F3F6FA]">
                      {qualified.filter((i) => i.attack_category === 'Attack Targeting AI System').length}
                    </span>
                  </p>
                </div>
              </div>
            </section>
          </div>

          {/* Industry Distribution + Significant Timeline */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <section className="bg-[#121E30] border border-[#26364B] rounded p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display text-sm font-semibold text-[#F3F6FA]">
                  Industry Distribution
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigate('industries')}
                  className="text-xs text-[#36A3FF] hover:underline"
                >
                  All 13 industries
                </button>
              </div>
              <IndustryDistributionBar rows={industryRows} />
            </section>

            <section className="bg-[#121E30] border border-[#26364B] rounded p-5">
              <div className="flex items-center justify-between mb-3 gap-2">
                <h3 className="font-display text-sm font-semibold text-[#F3F6FA]">
                  Significant Incident Timeline
                </h3>
                <div className="flex items-center gap-1 bg-[#080D18] border border-[#26364B] rounded p-0.5">
                  {(['daily', 'weekly', 'monthly'] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGranularity(g)}
                      className={`px-2 py-0.5 text-[11px] font-medium rounded capitalize ${
                        granularity === g ? 'bg-[#19283C] text-[#F3F6FA]' : 'text-[#9AAABD]'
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

import {ArrowRight} from 'lucide-react';
import {useMemo} from 'react';
import {
  CountryLossBarChart,
  IndustryLossStackedChart,
  MonthlyFinancialTrendChart,
} from '../charts/FinancialCharts';
import {KpiCard} from '../components/KpiCard';
import type {CyberWatchBundle, IncidentRecord} from '../types/intelligence';
import {computeFinancialBreakdown} from '../utils/analytics';
import {
  financialClassLabel,
  formatDateShort,
  formatFinancialRecord,
  formatUsd,
} from '../utils/formatters';

interface FinancialImpactPageProps {
  bundle: CyberWatchBundle;
  qualified: IncidentRecord[];
  onSelectIncident: (inc: IncidentRecord) => void;
}

export function FinancialImpactPage({
  bundle,
  qualified,
  onSelectIncident,
}: FinancialImpactPageProps) {
  const fin = useMemo(() => computeFinancialBreakdown(qualified), [qualified]);

  const actualLossIncidents = useMemo(
    () =>
      qualified.filter(
        (i) =>
          (i.financial_loss_classification === 'confirmed_direct_loss' ||
            i.financial_loss_classification === 'estimated_loss') &&
          i.financial_loss !== null,
      ),
    [qualified],
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-semibold text-[#F3F6FA]">
          Global Financial Impact of Major AI Cyberattacks
        </h2>
        <p className="mt-1 text-sm text-[#9AAABD]">
          Tracks publicly reported realized losses separately from ransom demands and potential
          financial exposure. Reference FX normalization date:{' '}
          <span className="font-mono text-[#F3F6FA]">{bundle.metadata.exchange_rate_date}</span>.
        </p>
      </div>

      {/* Mandatory Methodology Disclaimer */}
      <div className="bg-[#0E1726] border border-[#26364B] rounded px-4 py-3 text-xs text-[#9AAABD] leading-relaxed">
        <strong className="text-[#F3F6FA]">Methodology note:</strong> These figures represent
        publicly reported financial losses associated with qualifying AI-related cyber incidents.
        They are not a complete measurement of worldwide AI cybercrime losses. Ransom demands and
        potential exposure are never combined with realized losses.
      </div>

      {/* Actual Loss KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Total Confirmed Direct Losses"
          value={fin.confirmedLossUsd > 0 ? formatUsd(fin.confirmedLossUsd, true) : '$0'}
          subtext="Officially confirmed losses (USD)"
          accent={fin.confirmedLossUsd > 0 ? 'critical' : 'default'}
        />
        <KpiCard
          label="Total Estimated Losses"
          value={fin.estimatedLossUsd > 0 ? formatUsd(fin.estimatedLossUsd, true) : '$0'}
          subtext="Credibly reported estimates (USD)"
          accent={fin.estimatedLossUsd > 0 ? 'high' : 'default'}
        />
        <KpiCard
          label="Highest Single Reported Loss"
          value={
            fin.highestLossIncident?.financial_loss_usd
              ? formatUsd(fin.highestLossIncident.financial_loss_usd, true)
              : 'Not disclosed'
          }
          subtext={
            fin.highestLossIncident ? fin.highestLossIncident.company_name : 'No loss disclosures yet'
          }
        />
        <KpiCard
          label="Average Loss per Disclosed Incident"
          value={fin.averageLossUsd !== null ? formatUsd(fin.averageLossUsd, true) : 'Not disclosed'}
          subtext={`${fin.reportedLossCount} disclosed · ${fin.undisclosedCount} undisclosed`}
        />
      </section>

      {/* Main Realized Loss Charts */}
      <section className="bg-[#121E30] border border-[#26364B] rounded p-5">
        <h3 className="font-display text-sm font-semibold text-[#F3F6FA] mb-2">
          Monthly Reported Financial Loss Trends (Confirmed vs Estimated)
        </h3>
        <MonthlyFinancialTrendChart data={fin.byMonth} />
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <section className="bg-[#121E30] border border-[#26364B] rounded p-5">
          <h3 className="font-display text-sm font-semibold text-[#F3F6FA] mb-2">
            Financial Losses by Industry (USD)
          </h3>
          <IndustryLossStackedChart data={fin.byIndustry} />
        </section>
        <section className="bg-[#121E30] border border-[#26364B] rounded p-5">
          <h3 className="font-display text-sm font-semibold text-[#F3F6FA] mb-2">
            Financial Losses by Country (USD)
          </h3>
          <CountryLossBarChart data={fin.byCountry} />
        </section>
      </div>

      {/* Separated Non-Realized Metrics: Ransom Demands & Potential Exposure */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="bg-[#121E30] border border-[#26364B] rounded p-5 space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-display text-sm font-semibold text-[#F5C451]">
              Ransom Demands (Excluded from Loss Totals)
            </h3>
            <span className="font-mono text-sm font-semibold text-[#F3F6FA] tabular-nums">
              {fin.ransomDemandUsd > 0 ? formatUsd(fin.ransomDemandUsd, true) : '$0'}
            </span>
          </div>
          <p className="text-xs text-[#9AAABD]">
            {fin.ransomDemandCount} incident{fin.ransomDemandCount === 1 ? '' : 's'} with reported
            ransom demands. Demands do not establish payment or realized financial damage.
          </p>
          {fin.ransomItems.length > 0 && (
            <div className="divide-y divide-[#26364B] border-t border-[#26364B] pt-1">
              {fin.ransomItems.map((inc) => (
                <button
                  key={inc.incident_id}
                  type="button"
                  onClick={() => onSelectIncident(inc)}
                  className="w-full py-2.5 text-left flex justify-between items-center text-xs hover:text-[#36A3FF]"
                >
                  <span className="truncate pr-3 text-[#F3F6FA]">{inc.company_name}</span>
                  <span className="font-mono text-[#F5C451] tabular-nums shrink-0">
                    {formatFinancialRecord(inc)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="bg-[#121E30] border border-[#26364B] rounded p-5 space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-display text-sm font-semibold text-[#9AAABD]">
              Potential Financial Exposure (Excluded from Loss Totals)
            </h3>
            <span className="font-mono text-sm font-semibold text-[#F3F6FA] tabular-nums">
              {fin.potentialExposureUsd > 0 ? formatUsd(fin.potentialExposureUsd, true) : '$0'}
            </span>
          </div>
          <p className="text-xs text-[#9AAABD]">
            {fin.potentialExposureCount} incident{fin.potentialExposureCount === 1 ? '' : 's'} with
            projected exposure, fines, or funds temporarily at risk.
          </p>
          {fin.exposureItems.length > 0 && (
            <div className="divide-y divide-[#26364B] border-t border-[#26364B] pt-1">
              {fin.exposureItems.map((inc) => (
                <button
                  key={inc.incident_id}
                  type="button"
                  onClick={() => onSelectIncident(inc)}
                  className="w-full py-2.5 text-left flex justify-between items-center text-xs hover:text-[#36A3FF]"
                >
                  <span className="truncate pr-3 text-[#F3F6FA]">{inc.company_name}</span>
                  <span className="font-mono text-[#9AAABD] tabular-nums shrink-0">
                    {formatFinancialRecord(inc)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Source-Linked Financial Loss Ledger */}
      <section className="bg-[#121E30] border border-[#26364B] rounded overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#26364B] bg-[#0E1726]">
          <h3 className="font-display text-sm font-semibold text-[#F3F6FA]">
            Reported Loss Ledger & Source Evidence ({actualLossIncidents.length})
          </h3>
        </div>
        {actualLossIncidents.length === 0 ? (
          <div className="p-6 text-xs text-[#9AAABD]">
            No publicly disclosed confirmed or estimated financial losses are stored yet. Unknown
            amounts are always marked NOT DISCLOSED rather than inferred.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[780px]">
              <thead className="border-b border-[#26364B] bg-[#0E1726]/60 text-[#9AAABD]">
                <tr>
                  <th className="py-2.5 px-4 font-medium">Company</th>
                  <th className="py-2.5 px-3 font-medium">Classification</th>
                  <th className="py-2.5 px-3 font-medium text-right">Amount (USD)</th>
                  <th className="py-2.5 px-3 font-medium">Original Currency</th>
                  <th className="py-2.5 px-3 font-medium">Date</th>
                  <th className="py-2.5 px-4 font-medium">Evidence Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#26364B] tabular-nums">
                {actualLossIncidents.map((inc) => (
                  <tr
                    key={inc.incident_id}
                    onClick={() => onSelectIncident(inc)}
                    className="hover:bg-[#19283C] cursor-pointer"
                  >
                    <td className="py-2.5 px-4 font-medium text-[#F3F6FA]">{inc.company_name}</td>
                    <td className="py-2.5 px-3 text-[#9AAABD]">
                      {financialClassLabel(inc.financial_loss_classification)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-[#F3F6FA]">
                      {formatFinancialRecord(inc, false)}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[#9AAABD]">
                      {inc.financial_currency || 'USD'}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[#9AAABD]">
                      {formatDateShort(inc.incident_date || inc.publication_date)}
                    </td>
                    <td className="py-2.5 px-4" onClick={(e) => e.stopPropagation()}>
                      <a
                        href={inc.primary_source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#36A3FF] hover:underline"
                      >
                        <span>{inc.primary_source.publisher}</span>
                        <ArrowRight className="h-3 w-3" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

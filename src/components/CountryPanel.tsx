import {ArrowRight, X} from 'lucide-react';
import type {CountrySummary} from '../utils/analytics';
import type {IncidentRecord} from '../types/intelligence';
import {
  formatDateShort,
  formatFinancialRecord,
  formatUsd,
  severityTextClass,
} from '../utils/formatters';

interface CountryPanelProps {
  country: CountrySummary | null;
  onClose: () => void;
  onSelectIncident: (incident: IncidentRecord) => void;
}

export function CountryPanel({country, onClose, onSelectIncident}: CountryPanelProps) {
  if (!country) return null;

  return (
    <div className="fixed inset-0 z-40 flex justify-end" role="dialog" aria-modal="true" aria-label={`${country.name} Intelligence Panel`}>
      <div className="fixed inset-0 bg-[#080D18]/70" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-lg h-full bg-[#080D18] border-l border-[#26364B] flex flex-col">
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[#26364B] bg-[#0E1726]">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#F3F6FA]">{country.name}</h2>
            <p className="text-xs text-[#9AAABD] mt-0.5">
              {country.code} · {country.region} · Victim country attribution
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close country panel"
            className="p-2 text-[#9AAABD] hover:text-[#F3F6FA] rounded hover:bg-[#19283C]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-[#121E30] border border-[#26364B] rounded p-3.5">
              <p className="text-xs text-[#9AAABD]">Qualifying Incidents</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#F3F6FA] tabular-nums">
                {country.count}
              </p>
            </div>
            <div className="bg-[#121E30] border border-[#26364B] rounded p-3.5">
              <p className="text-xs text-[#9AAABD]">Reported Losses (USD)</p>
              <p className="mt-1 font-mono text-xl font-semibold text-[#F3F6FA] tabular-nums">
                {country.reportedLossUsd > 0 ? formatUsd(country.reportedLossUsd, true) : 'Not disclosed'}
              </p>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-[#9AAABD] mb-2">Affected Organisations</h3>
            <p className="text-sm text-[#F3F6FA] leading-relaxed">
              {country.companies.length > 0 ? country.companies.join(', ') : 'Undisclosed Organisation'}
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-[#9AAABD] mb-2">Industries Affected</h3>
            <p className="text-sm text-[#F3F6FA] leading-relaxed">
              {country.industries.join(' · ')}
            </p>
          </div>

          <div className="space-y-2.5 border-t border-[#26364B] pt-4">
            <h3 className="font-display text-sm font-semibold text-[#F3F6FA]">
              Latest Incidents & Source Articles
            </h3>
            {country.incidents.map((inc) => (
              <div
                key={inc.incident_id}
                className="bg-[#121E30] border border-[#26364B] rounded p-3.5 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectIncident(inc)}
                    className="text-left text-sm font-semibold text-[#F3F6FA] hover:text-[#36A3FF] transition-colors"
                  >
                    {inc.company_name}
                  </button>
                  <span className={`text-xs font-medium capitalize shrink-0 ${severityTextClass(inc.severity)}`}>
                    {inc.severity}
                  </span>
                </div>
                <p className="text-xs text-[#9AAABD] leading-snug">{inc.primary_source.headline}</p>
                <p className="text-[11px] text-[#9AAABD] tabular-nums">
                  {inc.attack_type} · {formatDateShort(inc.publication_date)} ·{' '}
                  {formatFinancialRecord(inc)}
                </p>
                <div className="flex items-center justify-between pt-1">
                  <a
                    href={inc.primary_source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#36A3FF] hover:underline"
                  >
                    <span>READ ORIGINAL ARTICLE</span>
                    <ArrowRight className="h-3 w-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() => onSelectIncident(inc)}
                    className="text-xs text-[#9AAABD] hover:text-[#F3F6FA]"
                  >
                    Full profile
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

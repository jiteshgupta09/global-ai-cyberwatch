import {ArrowRight, Building2, Globe2, ShieldAlert, X} from 'lucide-react';
import {useEffect} from 'react';
import type {IncidentRecord, SourceArticle} from '../types/intelligence';
import {
  financialClassLabel,
  formatDateShort,
  formatDateTimeIst,
  formatFinancialRecord,
  formatUsd,
  severityTextClass,
  sourceTypeLabel,
} from '../utils/formatters';

interface CompanyDrillDownProps {
  incident: IncidentRecord | null;
  relatedIncidents?: IncidentRecord[];
  onClose: () => void;
  onSelectIncident?: (inc: IncidentRecord) => void;
}

function SourceEntryCard({source, role}: {source: SourceArticle; role: 'Primary Source' | 'Corroborating Report'}) {
  const isValidUrl =
    typeof source.url === 'string' &&
    (source.url.startsWith('https://') || source.url.startsWith('http://'));

  return (
    <div className="bg-[#0E1726] border border-[#26364B] rounded p-4 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className={role === 'Primary Source' ? 'font-medium text-[#36A3FF]' : 'text-[#9AAABD]'}>
          {role} · {sourceTypeLabel(source.source_type)}
        </span>
        <span className="font-mono text-[#9AAABD] tabular-nums">
          {formatDateShort(source.published_at)}
        </span>
      </div>

      <p className="text-sm font-medium text-[#F3F6FA] leading-snug">{source.headline}</p>

      <div className="text-xs text-[#9AAABD] space-y-1">
        <p>
          Publisher: <span className="text-[#F3F6FA]">{source.publisher}</span>
        </p>
        <p>Establishes: {source.establishes}</p>
      </div>

      <div className="pt-1">
        {isValidUrl && source.is_verified_link !== false ? (
          <a
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#36A3FF] hover:text-[#6bc0ff] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36A3FF] rounded"
          >
            <span>READ ORIGINAL ARTICLE</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </a>
        ) : (
          <span className="text-xs text-[#F5C451]">
            Source URL unavailable or pending link verification
          </span>
        )}
      </div>
    </div>
  );
}

export function CompanyDrillDown({
  incident,
  relatedIncidents = [],
  onClose,
  onSelectIncident,
}: CompanyDrillDownProps) {
  useEffect(() => {
    if (!incident) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [incident, onClose]);

  if (!incident) return null;

  const isUndisclosed = incident.company_name === 'Undisclosed Organisation';
  const companyMonogram = isUndisclosed
    ? '?'
    : incident.company_name
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0])
        .join('')
        .toUpperCase();

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Company Intelligence Profile">
      <div className="fixed inset-0 bg-[#080D18]/75" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-2xl h-full bg-[#080D18] border-l border-[#26364B] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[#26364B] bg-[#0E1726]">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="flex h-11 w-11 items-center justify-center rounded bg-[#19283C] border border-[#26364B] font-mono text-sm font-semibold text-[#36A3FF] shrink-0">
              {companyMonogram}
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-semibold text-[#F3F6FA] leading-snug">
                {incident.company_name}
              </h2>
              <p className="mt-1 text-xs text-[#9AAABD] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="font-mono">{incident.incident_id}</span>
                <span aria-hidden="true">·</span>
                <span>{incident.industry}</span>
                <span aria-hidden="true">·</span>
                <span className={`font-medium capitalize ${severityTextClass(incident.severity)}`}>
                  {incident.severity} severity
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close company profile"
            className="p-2 text-[#9AAABD] hover:text-[#F3F6FA] rounded hover:bg-[#19283C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36A3FF]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Intelligence Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {/* Structured Profile Facts */}
          <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4 border-b border-[#26364B] pb-6 text-xs">
            <div>
              <dt className="text-[#9AAABD] flex items-center gap-1.5">
                <Globe2 className="h-3.5 w-3.5" />
                <span>Victim Country</span>
              </dt>
              <dd className="mt-1 font-medium text-[#F3F6FA]">
                {incident.country || 'Not disclosed'}
                {incident.city ? `, ${incident.city}` : ''}
              </dd>
            </div>
            <div>
              <dt className="text-[#9AAABD]">Attributed Attacker Origin</dt>
              <dd className="mt-1 font-medium text-[#F3F6FA]">
                {incident.attacker_location || 'Not reliably disclosed'}
              </dd>
            </div>
            <div>
              <dt className="text-[#9AAABD]">Attack Category</dt>
              <dd className="mt-1 font-medium text-[#F3F6FA]">{incident.attack_category}</dd>
            </div>
            <div>
              <dt className="text-[#9AAABD]">Attack Type</dt>
              <dd className="mt-1 font-medium text-[#F3F6FA]">{incident.attack_type}</dd>
            </div>
            <div>
              <dt className="text-[#9AAABD]">
                {incident.attack_category === 'General Cyberattack' ? 'Verification & AI Link' : 'AI Involvement'}
              </dt>
              <dd className="mt-1 font-medium text-[#36A3FF]">
                {incident.attack_category === 'General Cyberattack'
                  ? `No AI link cited · ${incident.ai_involvement_status} cyberattack`
                  : `${incident.ai_involvement_status} (${incident.confidence_level} confidence)`}
              </dd>
            </div>
            <div>
              <dt className="text-[#9AAABD]">Incident Status</dt>
              <dd className="mt-1 font-medium text-[#F3F6FA]">{incident.incident_status}</dd>
            </div>
            <div>
              <dt className="text-[#9AAABD]">Incident Date</dt>
              <dd className="mt-1 font-mono text-[#F3F6FA] tabular-nums">
                {formatDateShort(incident.incident_date)}
              </dd>
            </div>
            <div>
              <dt className="text-[#9AAABD]">Reported Date</dt>
              <dd className="mt-1 font-mono text-[#F3F6FA] tabular-nums">
                {formatDateShort(incident.publication_date)}
              </dd>
            </div>
            <div>
              <dt className="text-[#9AAABD]">Last Verified</dt>
              <dd className="mt-1 font-mono text-[#F3F6FA] tabular-nums">
                {formatDateTimeIst(incident.last_verified_at)}
              </dd>
            </div>
          </dl>

          {/* Incident Description & AI Evidence */}
          <section className="space-y-4 border-b border-[#26364B] pb-6">
            <div>
              <h3 className="font-display text-sm font-semibold text-[#F3F6FA]">Incident Summary</h3>
              <p className="mt-1.5 text-sm text-[#9AAABD] leading-relaxed">
                {incident.incident_description}
              </p>
            </div>

            <div>
              <h3 className="font-display text-sm font-semibold text-[#F3F6FA] flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4 text-[#36A3FF]" />
                <span>AI Involvement Evidence</span>
              </h3>
              <p className="mt-1.5 text-sm text-[#9AAABD] leading-relaxed">
                {incident.ai_involvement_evidence}
              </p>
            </div>

            {incident.operational_impact && (
              <div>
                <h3 className="font-display text-sm font-semibold text-[#F3F6FA]">
                  Operational Impact & Exposure
                </h3>
                <p className="mt-1.5 text-sm text-[#9AAABD] leading-relaxed">
                  {incident.operational_impact}
                </p>
              </div>
            )}
          </section>

          {/* Financial Impact */}
          <section className="space-y-2 border-b border-[#26364B] pb-6">
            <h3 className="font-display text-sm font-semibold text-[#F3F6FA]">Financial Impact</h3>
            <div className="bg-[#121E30] border border-[#26364B] rounded p-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-mono text-xl font-semibold text-[#F3F6FA] tabular-nums">
                  {formatFinancialRecord(incident, false)}
                </p>
                <p className="mt-1 text-xs text-[#9AAABD]">
                  Classification: {financialClassLabel(incident.financial_loss_classification)}
                </p>
              </div>
              {incident.financial_currency &&
                incident.financial_currency !== 'USD' &&
                incident.financial_loss !== null && (
                  <div className="text-right text-xs text-[#9AAABD] tabular-nums">
                    <p>
                      Original: {incident.financial_currency}{' '}
                      {incident.financial_loss.toLocaleString('en-US')}
                    </p>
                    <p>
                      Normalized USD: {formatUsd(incident.financial_loss_usd, false)} (FX date:{' '}
                      {incident.exchange_rate_date || 'N/A'})
                    </p>
                  </div>
                )}
            </div>
            {(incident.financial_loss_classification === 'ransom_demand' ||
              incident.financial_loss_classification === 'potential_exposure') && (
              <p className="text-xs text-[#F5C451]">
                Excluded from headline Global Financial Loss totals because this figure is a{' '}
                {financialClassLabel(incident.financial_loss_classification).toLowerCase()}, not a
                realized loss.
              </p>
            )}
          </section>

          {/* Critical Source Articles & Evidence Section */}
          <section className="space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="font-display text-sm font-semibold text-[#F3F6FA] tracking-wide uppercase">
                Source Articles & Evidence
              </h3>
              <span className="font-mono text-xs text-[#9AAABD] tabular-nums">
                {1 + (incident.corroborating_sources?.length || 0)} source
                {1 + (incident.corroborating_sources?.length || 0) === 1 ? '' : 's'}
              </span>
            </div>

            <SourceEntryCard source={incident.primary_source} role="Primary Source" />

            {incident.corroborating_sources?.map((src, idx) => (
              <SourceEntryCard key={`${src.url}-${idx}`} source={src} role="Corroborating Report" />
            ))}
          </section>

          {/* Related incidents at same organization */}
          {relatedIncidents.length > 0 && onSelectIncident && (
            <section className="space-y-2.5 border-t border-[#26364B] pt-5">
              <h3 className="font-display text-sm font-semibold text-[#F3F6FA] flex items-center gap-1.5">
                <Building2 className="h-4 w-4 text-[#9AAABD]" />
                <span>Other Incidents for {incident.company_name}</span>
              </h3>
              <div className="space-y-2">
                {relatedIncidents.map((rel) => (
                  <button
                    key={rel.incident_id}
                    type="button"
                    onClick={() => onSelectIncident(rel)}
                    className="w-full text-left bg-[#121E30] border border-[#26364B] rounded px-3.5 py-2.5 hover:border-[#36A3FF]/60 transition-colors"
                  >
                    <p className="text-xs font-medium text-[#F3F6FA]">{rel.attack_type}</p>
                    <p className="text-[11px] text-[#9AAABD] font-mono tabular-nums mt-0.5">
                      {formatDateShort(rel.publication_date)} · {formatFinancialRecord(rel)}
                    </p>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

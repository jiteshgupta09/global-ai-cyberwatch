import type {
  FinancialLossClassification,
  FreshnessLabel,
  IncidentRecord,
  MetadataDataset,
  Severity,
} from '../types/intelligence';

export function formatUsd(amount: number | null | undefined, compact = false): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return 'Not disclosed';
  }
  if (compact) {
    if (amount >= 1_000_000_000) return `$${(amount / 1_000_000_000).toFixed(2)}B`;
    if (amount >= 1_000_000) return `$${(amount / 1_000_000).toFixed(1)}M`;
    if (amount >= 1_000) return `$${(amount / 1_000).toFixed(0)}K`;
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: amount >= 1000 ? 0 : 2,
  }).format(amount);
}

export function formatFinancialRecord(record: IncidentRecord, compact = true): string {
  if (record.financial_loss_classification === 'undisclosed' || record.financial_loss === null) {
    return 'NOT DISCLOSED';
  }
  if (record.financial_loss_usd !== null && record.financial_loss_usd !== undefined) {
    return formatUsd(record.financial_loss_usd, compact);
  }
  const currency = record.financial_currency || 'USD';
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(record.financial_loss);
  } catch {
    return `${currency} ${record.financial_loss.toLocaleString('en-US')}`;
  }
}

export function financialClassLabel(cls: FinancialLossClassification): string {
  switch (cls) {
    case 'confirmed_direct_loss':
      return 'Confirmed direct loss';
    case 'estimated_loss':
      return 'Estimated loss';
    case 'ransom_demand':
      return 'Ransom demand';
    case 'potential_exposure':
      return 'Potential exposure';
    default:
      return 'Not disclosed';
  }
}

export function sourceTypeLabel(sourceType: string): string {
  switch (sourceType) {
    case 'official_disclosure':
      return 'Official company disclosure';
    case 'government_advisory':
      return 'Government advisory';
    case 'regulatory_filing':
      return 'Regulatory filing';
    case 'research_blog':
      return 'Security research';
    default:
      return 'News publication';
  }
}

export function formatDateShort(iso: string | null | undefined): string {
  if (!iso) return 'Not available';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatDateTimeUtc(iso: string | null | undefined): string {
  if (!iso) return 'Not yet recorded';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.toISOString().slice(0, 16).replace('T', ' ')} UTC`;
}

export function formatDateTimeIst(iso: string | null | undefined): string {
  if (!iso) return 'Not yet recorded';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const formatted = new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  }).format(d);
  return `${formatted.replace(/\bam\b/i, 'AM').replace(/\bpm\b/i, 'PM')} IST`;
}

export function formatRelativeTime(iso: string | null | undefined): string {
  if (!iso) return 'Never';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Unknown';
  const diffMin = Math.floor((Date.now() - d.getTime()) / 60_000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

/**
 * Strictly reports LIVE only when pipeline has actually run recently and succeeded.
 */
export function computeFreshnessStatus(metadata: MetadataDataset | null | undefined): {
  label: FreshnessLabel;
  colorClass: string;
  dotClass: string;
  detail: string;
} {
  if (!metadata || !metadata.last_successful_ingestion) {
    return {
      label: 'AWAITING UPDATE',
      colorClass: 'text-[#AAB9CC]',
      dotClass: 'bg-[#AAB9CC]',
      detail: 'Monitoring ready — awaiting the first scheduled update.',
    };
  }

  const lastMs = new Date(metadata.last_successful_ingestion).getTime();
  if (Number.isNaN(lastMs)) {
    return {
      label: 'STALE',
      colorClass: 'text-[#FF4D5A]',
      dotClass: 'bg-[#FF4D5A]',
      detail: 'Last update timestamp could not be read.',
    };
  }

  const ageMinutes = (Date.now() - lastMs) / 60_000;

  if (metadata.last_run_status === 'failed' || ageMinutes > 240) {
    return {
      label: 'STALE',
      colorClass: 'text-[#FF4D5A]',
      dotClass: 'bg-[#FF4D5A]',
      detail: `Last successful update was ${formatRelativeTime(metadata.last_successful_ingestion)}.`,
    };
  }

  if (ageMinutes > 90) {
    return {
      label: 'DELAYED',
      colorClass: 'text-[#F5C451]',
      dotClass: 'bg-[#F5C451]',
      detail: `Last completed ${formatRelativeTime(metadata.last_successful_ingestion)}.`,
    };
  }

  return {
    label: 'LIVE',
    colorClass: 'text-[#36C99A]',
    dotClass: 'bg-[#36C99A]',
    detail: `Updated ${formatRelativeTime(metadata.last_successful_ingestion)}.`,
  };
}

export function severityTextClass(severity: Severity): string {
  switch (severity) {
    case 'critical':
      return 'text-[#FF4D5A]';
    case 'high':
      return 'text-[#FF9F43]';
    case 'medium':
      return 'text-[#F5C451]';
    default:
      return 'text-[#36C99A]';
  }
}

export function severityHex(severity: Severity): string {
  switch (severity) {
    case 'critical':
      return '#FF4D5A';
    case 'high':
      return '#FF9F43';
    case 'medium':
      return '#F5C451';
    default:
      return '#36C99A';
  }
}

export function categoryHex(category: string): string {
  if (category === 'Attack Targeting AI System') return '#FF9F43';
  if (category === 'General Cyberattack') return '#A78BFA';
  return '#36A3FF';
}

export function exportIncidentsCsv(incidents: IncidentRecord[], filename = 'global-ai-cyberwatch-incidents.csv'): void {
  const headers = [
    'incident_id',
    'company_name',
    'country',
    'country_code',
    'industry',
    'attack_category',
    'attack_type',
    'ai_involvement_status',
    'severity',
    'incident_date',
    'publication_date',
    'financial_loss_usd',
    'financial_loss_classification',
    'primary_publisher',
    'primary_url',
  ];

  const escape = (val: unknown) => {
    const str = val === null || val === undefined ? '' : String(val);
    return `"${str.replace(/"/g, '""')}"`;
  };

  const rows = incidents.map((inc) =>
    [
      inc.incident_id,
      inc.company_name,
      inc.country,
      inc.country_code,
      inc.industry,
      inc.attack_category,
      inc.attack_type,
      inc.ai_involvement_status,
      inc.severity,
      inc.incident_date,
      inc.publication_date,
      inc.financial_loss_usd,
      inc.financial_loss_classification,
      inc.primary_source.publisher,
      inc.primary_source.url,
    ]
      .map(escape)
      .join(','),
  );

  const blob = new Blob([[headers.join(','), ...rows].join('\n')], {type: 'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

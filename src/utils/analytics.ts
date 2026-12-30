import type {
  CountriesDataset,
  IncidentRecord,
  IndustriesDataset,
} from '../types/intelligence';

export function getQualifiedIncidents(incidents: IncidentRecord[]): IncidentRecord[] {
  return incidents.filter(
    (inc) =>
      inc.qualification_status === 'qualified_major' &&
      (inc.ai_involvement_status === 'Confirmed' || inc.ai_involvement_status === 'Reported'),
  );
}

export function filterByDays(incidents: IncidentRecord[], days: number | 'all'): IncidentRecord[] {
  if (days === 'all') return incidents;
  const cutoff = Date.now() - days * 86_400_000;
  return incidents.filter((inc) => {
    const dt = new Date(inc.publication_date || inc.incident_date || 0).getTime();
    return !Number.isNaN(dt) && dt >= cutoff;
  });
}

export interface KpiSummary {
  totalIncidents: number;
  countriesAffected: number;
  companiesAffected: number;
  industriesImpacted: number;
  confirmedLossUsd: number;
  estimatedLossUsd: number;
  totalReportedLossUsd: number;
  last24HoursCount: number;
  hasPrior24hComparison: boolean;
  prior24HoursDelta: number | null;
}

export function computeKpis(qualified: IncidentRecord[]): KpiSummary {
  const countries = new Set<string>();
  const companies = new Set<string>();
  const industries = new Set<string>();

  let confirmedLossUsd = 0;
  let estimatedLossUsd = 0;
  let last24HoursCount = 0;
  let prior24HoursCount = 0;

  const now = Date.now();
  const h24 = 86_400_000;
  const h48 = 172_800_000;
  let oldestMs = Infinity;

  for (const inc of qualified) {
    if (inc.country_code) countries.add(inc.country_code);
    if (inc.company_name && inc.company_name !== 'Undisclosed Organisation') {
      companies.add(inc.company_name.toLowerCase());
    }
    if (inc.industry) industries.add(inc.industry);

    if (inc.financial_loss_usd !== null && inc.financial_loss_usd !== undefined) {
      if (inc.financial_loss_classification === 'confirmed_direct_loss') {
        confirmedLossUsd += inc.financial_loss_usd;
      } else if (inc.financial_loss_classification === 'estimated_loss') {
        estimatedLossUsd += inc.financial_loss_usd;
      }
      // Explicitly exclude ransom_demand and potential_exposure from actual losses!
    }

    const pubMs = new Date(inc.publication_date).getTime();
    if (!Number.isNaN(pubMs)) {
      if (pubMs < oldestMs) oldestMs = pubMs;
      const age = now - pubMs;
      if (age >= 0 && age <= h24) last24HoursCount += 1;
      else if (age > h24 && age <= h48) prior24HoursCount += 1;
    }
  }

  const hasPrior24hComparison = oldestMs !== Infinity && now - oldestMs >= h48;

  return {
    totalIncidents: qualified.length,
    countriesAffected: countries.size,
    companiesAffected: companies.size,
    industriesImpacted: industries.size,
    confirmedLossUsd,
    estimatedLossUsd,
    totalReportedLossUsd: confirmedLossUsd + estimatedLossUsd,
    last24HoursCount,
    hasPrior24hComparison,
    prior24HoursDelta: hasPrior24hComparison ? last24HoursCount - prior24HoursCount : null,
  };
}

export interface FinancialBreakdown {
  confirmedLossUsd: number;
  estimatedLossUsd: number;
  totalActualLossUsd: number;
  highestLossIncident: IncidentRecord | null;
  averageLossUsd: number | null;
  reportedLossCount: number;
  ransomDemandUsd: number;
  ransomDemandCount: number;
  potentialExposureUsd: number;
  potentialExposureCount: number;
  undisclosedCount: number;
  byIndustry: Array<{industry: string; confirmed: number; estimated: number; total: number}>;
  byCountry: Array<{country: string; countryCode: string; total: number; count: number}>;
  byMonth: Array<{month: string; confirmed: number; estimated: number; total: number}>;
  ransomItems: IncidentRecord[];
  exposureItems: IncidentRecord[];
}

export function computeFinancialBreakdown(qualified: IncidentRecord[]): FinancialBreakdown {
  let confirmedLossUsd = 0;
  let estimatedLossUsd = 0;
  let highestLossIncident: IncidentRecord | null = null;
  let reportedLossCount = 0;
  let ransomDemandUsd = 0;
  let ransomDemandCount = 0;
  let potentialExposureUsd = 0;
  let potentialExposureCount = 0;
  let undisclosedCount = 0;

  const industryMap = new Map<string, {confirmed: number; estimated: number}>();
  const countryMap = new Map<string, {country: string; countryCode: string; total: number; count: number}>();
  const monthMap = new Map<string, {confirmed: number; estimated: number}>();
  const ransomItems: IncidentRecord[] = [];
  const exposureItems: IncidentRecord[] = [];

  for (const inc of qualified) {
    const amount = inc.financial_loss_usd;
    const cls = inc.financial_loss_classification;
    const month = (inc.incident_date || inc.publication_date || '').slice(0, 7) || 'Unknown';

    if (cls === 'confirmed_direct_loss' && amount !== null) {
      confirmedLossUsd += amount;
      reportedLossCount += 1;
      if (!highestLossIncident || (highestLossIncident.financial_loss_usd || 0) < amount) {
        highestLossIncident = inc;
      }
      const im = industryMap.get(inc.industry) || {confirmed: 0, estimated: 0};
      im.confirmed += amount;
      industryMap.set(inc.industry, im);

      const mm = monthMap.get(month) || {confirmed: 0, estimated: 0};
      mm.confirmed += amount;
      monthMap.set(month, mm);

      if (inc.country && inc.country_code) {
        const cm = countryMap.get(inc.country_code) || {
          country: inc.country,
          countryCode: inc.country_code,
          total: 0,
          count: 0,
        };
        cm.total += amount;
        cm.count += 1;
        countryMap.set(inc.country_code, cm);
      }
    } else if (cls === 'estimated_loss' && amount !== null) {
      estimatedLossUsd += amount;
      reportedLossCount += 1;
      if (!highestLossIncident || (highestLossIncident.financial_loss_usd || 0) < amount) {
        highestLossIncident = inc;
      }
      const im = industryMap.get(inc.industry) || {confirmed: 0, estimated: 0};
      im.estimated += amount;
      industryMap.set(inc.industry, im);

      const mm = monthMap.get(month) || {confirmed: 0, estimated: 0};
      mm.estimated += amount;
      monthMap.set(month, mm);

      if (inc.country && inc.country_code) {
        const cm = countryMap.get(inc.country_code) || {
          country: inc.country,
          countryCode: inc.country_code,
          total: 0,
          count: 0,
        };
        cm.total += amount;
        cm.count += 1;
        countryMap.set(inc.country_code, cm);
      }
    } else if (cls === 'ransom_demand') {
      ransomDemandCount += 1;
      if (amount !== null) ransomDemandUsd += amount;
      ransomItems.push(inc);
    } else if (cls === 'potential_exposure') {
      potentialExposureCount += 1;
      if (amount !== null) potentialExposureUsd += amount;
      exposureItems.push(inc);
    } else {
      undisclosedCount += 1;
    }
  }

  const totalActualLossUsd = confirmedLossUsd + estimatedLossUsd;

  return {
    confirmedLossUsd,
    estimatedLossUsd,
    totalActualLossUsd,
    highestLossIncident,
    averageLossUsd: reportedLossCount > 0 ? totalActualLossUsd / reportedLossCount : null,
    reportedLossCount,
    ransomDemandUsd,
    ransomDemandCount,
    potentialExposureUsd,
    potentialExposureCount,
    undisclosedCount,
    byIndustry: Array.from(industryMap.entries())
      .map(([industry, v]) => ({industry, confirmed: v.confirmed, estimated: v.estimated, total: v.confirmed + v.estimated}))
      .sort((a, b) => b.total - a.total),
    byCountry: Array.from(countryMap.values()).sort((a, b) => b.total - a.total),
    byMonth: Array.from(monthMap.entries())
      .filter(([m]) => m !== 'Unknown')
      .map(([month, v]) => ({month, confirmed: v.confirmed, estimated: v.estimated, total: v.confirmed + v.estimated}))
      .sort((a, b) => a.month.localeCompare(b.month)),
    ransomItems,
    exposureItems,
  };
}

export interface IndustryStatsRow {
  industry: string;
  shortName: string;
  count: number;
  companiesCount: number;
  lossUsd: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
}

export function computeIndustryStats(
  qualified: IncidentRecord[],
  industriesRef: IndustriesDataset,
): IndustryStatsRow[] {
  const shortMap = new Map(industriesRef.industries.map((i) => [i.name, i.short_name]));
  const map = new Map<string, {count: number; companies: Set<string>; lossUsd: number; critical: number; high: number; medium: number; low: number}>();

  for (const ind of industriesRef.industries) {
    map.set(ind.name, {count: 0, companies: new Set(), lossUsd: 0, critical: 0, high: 0, medium: 0, low: 0});
  }

  for (const inc of qualified) {
    const entry = map.get(inc.industry) || {
      count: 0,
      companies: new Set(),
      lossUsd: 0,
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
    };
    entry.count += 1;
    if (inc.company_name && inc.company_name !== 'Undisclosed Organisation') {
      entry.companies.add(inc.company_name.toLowerCase());
    }
    if (
      inc.financial_loss_usd !== null &&
      (inc.financial_loss_classification === 'confirmed_direct_loss' ||
        inc.financial_loss_classification === 'estimated_loss')
    ) {
      entry.lossUsd += inc.financial_loss_usd;
    }
    entry[inc.severity] += 1;
    map.set(inc.industry, entry);
  }

  return Array.from(map.entries())
    .map(([industry, v]) => ({
      industry,
      shortName: shortMap.get(industry) || industry,
      count: v.count,
      companiesCount: v.companies.size,
      lossUsd: v.lossUsd,
      critical: v.critical,
      high: v.high,
      medium: v.medium,
      low: v.low,
    }))
    .sort((a, b) => b.count - a.count || a.industry.localeCompare(b.industry));
}

export interface CountrySummary {
  code: string;
  name: string;
  lat: number;
  lng: number;
  region: string;
  incidents: IncidentRecord[];
  count: number;
  companies: string[];
  industries: string[];
  reportedLossUsd: number;
}

export function computeCountrySummaries(
  qualified: IncidentRecord[],
  countriesRef: CountriesDataset,
): CountrySummary[] {
  const refMap = new Map(countriesRef.countries.map((c) => [c.code, c]));
  const grouped = new Map<string, IncidentRecord[]>();

  for (const inc of qualified) {
    if (!inc.country_code) continue;
    const list = grouped.get(inc.country_code) || [];
    list.push(inc);
    grouped.set(inc.country_code, list);
  }

  return Array.from(grouped.entries())
    .map(([code, items]) => {
      const ref = refMap.get(code);
      const companies = Array.from(
        new Set(items.map((i) => i.company_name).filter((n) => n && n !== 'Undisclosed Organisation')),
      );
      const industries = Array.from(new Set(items.map((i) => i.industry)));
      const reportedLossUsd = items.reduce((sum, i) => {
        if (
          i.financial_loss_usd !== null &&
          (i.financial_loss_classification === 'confirmed_direct_loss' ||
            i.financial_loss_classification === 'estimated_loss')
        ) {
          return sum + i.financial_loss_usd;
        }
        return sum;
      }, 0);

      return {
        code,
        name: ref?.name || items[0]?.country || code,
        lat: ref?.lat ?? 0,
        lng: ref?.lng ?? 0,
        region: ref?.region || 'Unknown',
        incidents: items.sort((a, b) => (b.publication_date || '').localeCompare(a.publication_date || '')),
        count: items.length,
        companies,
        industries,
        reportedLossUsd,
      };
    })
    .filter((c) => c.lat !== 0 || c.lng !== 0)
    .sort((a, b) => b.count - a.count);
}

export type TrendIndicator =
  | 'Increasing reported incidents'
  | 'Stable reported incidents'
  | 'Decreasing reported incidents'
  | 'Insufficient data';

export function computeTrendLabel(currentCount: number, priorCount: number, totalHistoryDays: number): TrendIndicator {
  if (totalHistoryDays < 14 || (currentCount === 0 && priorCount === 0)) {
    return 'Insufficient data';
  }
  if (currentCount > priorCount && currentCount - priorCount >= 1) {
    return 'Increasing reported incidents';
  }
  if (currentCount < priorCount && priorCount - currentCount >= 1) {
    return 'Decreasing reported incidents';
  }
  return 'Stable reported incidents';
}

export function buildTimelineSeries(
  qualified: IncidentRecord[],
  granularity: 'daily' | 'weekly' | 'monthly',
): Array<{bucket: string; total: number; aiEnabled: number; aiTargeted: number; generalCyber: number; lossUsd: number}> {
  const buckets = new Map<string, {total: number; aiEnabled: number; aiTargeted: number; generalCyber: number; lossUsd: number}>();

  for (const inc of qualified) {
    const rawDate = inc.incident_date || inc.publication_date;
    if (!rawDate) continue;
    const d = new Date(rawDate);
    if (Number.isNaN(d.getTime())) continue;

    let key = rawDate.slice(0, 10);
    if (granularity === 'monthly') {
      key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    } else if (granularity === 'weekly') {
      const startOfWeek = new Date(d);
      startOfWeek.setUTCDate(d.getUTCDate() - d.getUTCDay());
      key = startOfWeek.toISOString().slice(0, 10);
    }

    const row = buckets.get(key) || {total: 0, aiEnabled: 0, aiTargeted: 0, generalCyber: 0, lossUsd: 0};
    row.total += 1;
    if (inc.attack_category === 'Attack Targeting AI System') row.aiTargeted += 1;
    else if (inc.attack_category === 'General Cyberattack') row.generalCyber += 1;
    else row.aiEnabled += 1;
    if (
      inc.financial_loss_usd !== null &&
      (inc.financial_loss_classification === 'confirmed_direct_loss' ||
        inc.financial_loss_classification === 'estimated_loss')
    ) {
      row.lossUsd += inc.financial_loss_usd;
    }
    buckets.set(key, row);
  }

  return Array.from(buckets.entries())
    .map(([bucket, vals]) => ({bucket, ...vals}))
    .sort((a, b) => a.bucket.localeCompare(b.bucket));
}

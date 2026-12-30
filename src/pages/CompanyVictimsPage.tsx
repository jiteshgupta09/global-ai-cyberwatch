import {ArrowRight, ArrowUpDown, Download, Search} from 'lucide-react';
import {useMemo, useState} from 'react';
import {EmptyDatasetState} from '../components/EmptyDatasetState';
import type {IncidentRecord, PageId} from '../types/intelligence';
import {
  exportIncidentsCsv,
  formatDateShort,
  formatFinancialRecord,
  severityTextClass,
} from '../utils/formatters';

interface CompanyVictimsPageProps {
  qualified: IncidentRecord[];
  watchlist: IncidentRecord[];
  onSelectIncident: (inc: IncidentRecord) => void;
  onNavigate: (page: PageId) => void;
  onRefresh: () => void;
}

type SortKey = 'date_desc' | 'date_asc' | 'loss_desc' | 'loss_asc';

export function CompanyVictimsPage({
  qualified,
  watchlist,
  onSelectIncident,
  onNavigate,
  onRefresh,
}: CompanyVictimsPageProps) {
  const [tab, setTab] = useState<'qualified' | 'watchlist'>('qualified');
  const [search, setSearch] = useState('');
  const [countryFilter, setCountryFilter] = useState('all');
  const [industryFilter, setIndustryFilter] = useState('all');
  const [attackTypeFilter, setAttackTypeFilter] = useState('all');
  const [sortBy, setSortBy] = useState<SortKey>('date_desc');

  const sourceList = tab === 'qualified' ? qualified : watchlist;

  const countries = useMemo(
    () => Array.from(new Set(sourceList.map((i) => i.country).filter((c): c is string => Boolean(c)))).sort(),
    [sourceList],
  );
  const industries = useMemo(
    () => Array.from(new Set(sourceList.map((i) => i.industry))).sort(),
    [sourceList],
  );
  const attackTypes = useMemo(
    () => Array.from(new Set(sourceList.map((i) => i.attack_type))).sort(),
    [sourceList],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = sourceList.filter((i) => {
      if (q && !`${i.company_name} ${i.primary_source.headline} ${i.attack_type}`.toLowerCase().includes(q)) {
        return false;
      }
      if (countryFilter !== 'all' && i.country !== countryFilter) return false;
      if (industryFilter !== 'all' && i.industry !== industryFilter) return false;
      if (attackTypeFilter !== 'all' && i.attack_type !== attackTypeFilter) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'date_desc') return (b.incident_date || b.publication_date).localeCompare(a.incident_date || a.publication_date);
      if (sortBy === 'date_asc') return (a.incident_date || a.publication_date).localeCompare(b.incident_date || b.publication_date);
      if (sortBy === 'loss_desc') return (b.financial_loss_usd ?? -1) - (a.financial_loss_usd ?? -1);
      return (a.financial_loss_usd ?? Number.MAX_SAFE_INTEGER) - (b.financial_loss_usd ?? Number.MAX_SAFE_INTEGER);
    });
  }, [sourceList, search, countryFilter, industryFilter, attackTypeFilter, sortBy]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#F3F6FA]">
            Global Company Victim Tracker
          </h2>
          <p className="mt-1 text-sm text-[#9AAABD]">
            Click any organization row to open its full profile, AI involvement evidence, and
            original source articles.
          </p>
        </div>

        <button
          type="button"
          disabled={filtered.length === 0}
          onClick={() => exportIncidentsCsv(filtered)}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#F3F6FA] bg-[#121E30] border border-[#26364B] rounded hover:border-[#36A3FF]/50 disabled:opacity-40 whitespace-nowrap"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Switch between Qualified Major Incidents and isolated Suspected Watchlist */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#0E1726] border border-[#26364B] rounded">
          <button
            type="button"
            onClick={() => setTab('qualified')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              tab === 'qualified' ? 'bg-[#19283C] text-[#F3F6FA]' : 'text-[#9AAABD] hover:text-[#F3F6FA]'
            }`}
          >
            Qualified Major Incidents ({qualified.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('watchlist')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              tab === 'watchlist' ? 'bg-[#19283C] text-[#F3F6FA]' : 'text-[#9AAABD] hover:text-[#F3F6FA]'
            }`}
          >
            Suspected / Unverified Watchlist ({watchlist.length})
          </button>
        </div>

        {tab === 'watchlist' && (
          <p className="text-xs text-[#F5C451]">
            Watchlist reports are excluded from all headline KPIs until substantiated.
          </p>
        )}
      </div>

      {/* Search & Filters */}
      <div className="bg-[#0E1726] border border-[#26364B] rounded p-3.5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
        <div className="relative xl:col-span-2">
          <Search className="h-3.5 w-3.5 text-[#9AAABD] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search company name, headline, or attack type..."
            className="w-full bg-[#121E30] border border-[#26364B] rounded pl-9 pr-3 py-2 text-xs text-[#F3F6FA] placeholder:text-[#9AAABD] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36A3FF]"
          />
        </div>
        <select
          aria-label="Filter by country"
          value={countryFilter}
          onChange={(e) => setCountryFilter(e.target.value)}
          className="bg-[#121E30] border border-[#26364B] rounded px-3 py-2 text-xs text-[#F3F6FA]"
        >
          <option value="all">All Countries</option>
          {countries.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by industry"
          value={industryFilter}
          onChange={(e) => setIndustryFilter(e.target.value)}
          className="bg-[#121E30] border border-[#26364B] rounded px-3 py-2 text-xs text-[#F3F6FA]"
        >
          <option value="all">All Industries</option>
          {industries.map((ind) => (
            <option key={ind} value={ind}>
              {ind}
            </option>
          ))}
        </select>
        <select
          aria-label="Sort incidents"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortKey)}
          className="bg-[#121E30] border border-[#26364B] rounded px-3 py-2 text-xs text-[#F3F6FA]"
        >
          <option value="date_desc">Sort: Newest Date</option>
          <option value="date_asc">Sort: Oldest Date</option>
          <option value="loss_desc">Sort: Highest Loss</option>
          <option value="loss_asc">Sort: Lowest Loss</option>
        </select>
        {attackTypes.length > 0 && (
          <select
            aria-label="Filter by attack type"
            value={attackTypeFilter}
            onChange={(e) => setAttackTypeFilter(e.target.value)}
            className="bg-[#121E30] border border-[#26364B] rounded px-3 py-2 text-xs text-[#F3F6FA] md:col-span-2 xl:col-span-1"
          >
            <option value="all">All Attack Types</option>
            {attackTypes.map((at) => (
              <option key={at} value={at}>
                {at}
              </option>
            ))}
          </select>
        )}
      </div>

      {sourceList.length === 0 ? (
        <EmptyDatasetState
          title={
            tab === 'qualified'
              ? 'No verified company victim records published yet'
              : 'Suspected watchlist is currently empty'
          }
          description="Global AI CyberWatch never lists a company as a victim without credible supporting evidence and a direct link to the original reporting source."
          onNavigate={onNavigate}
          onRefresh={onRefresh}
        />
      ) : (
        <div className="bg-[#121E30] border border-[#26364B] rounded overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[980px]">
              <thead className="border-b border-[#26364B] bg-[#0E1726] text-[#9AAABD]">
                <tr>
                  <th className="py-3 px-4 font-medium">Company Name</th>
                  <th className="py-3 px-3 font-medium">Country</th>
                  <th className="py-3 px-3 font-medium">Industry</th>
                  <th className="py-3 px-3 font-medium">Attack Type</th>
                  <th className="py-3 px-3 font-medium">AI Involvement</th>
                  <th className="py-3 px-3 font-medium">Incident Date</th>
                  <th className="py-3 px-3 font-medium">Reported Date</th>
                  <th className="py-3 px-3 font-medium text-right">
                    <span className="inline-flex items-center gap-1">
                      <span>Financial Loss</span>
                      <ArrowUpDown className="h-3 w-3" />
                    </span>
                  </th>
                  <th className="py-3 px-3 font-medium">Severity</th>
                  <th className="py-3 px-4 font-medium">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#26364B] tabular-nums">
                {filtered.map((inc) => (
                  <tr
                    key={inc.incident_id}
                    onClick={() => onSelectIncident(inc)}
                    className="hover:bg-[#19283C] cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4 font-medium text-[#F3F6FA]">{inc.company_name}</td>
                    <td className="py-3 px-3 text-[#9AAABD]">{inc.country || 'Undisclosed'}</td>
                    <td className="py-3 px-3 text-[#9AAABD] max-w-[160px] truncate">{inc.industry}</td>
                    <td className="py-3 px-3 text-[#F3F6FA] max-w-[180px] truncate">{inc.attack_type}</td>
                    <td className="py-3 px-3 text-[#36A3FF]">{inc.ai_involvement_status}</td>
                    <td className="py-3 px-3 font-mono text-[#9AAABD]">
                      {formatDateShort(inc.incident_date)}
                    </td>
                    <td className="py-3 px-3 font-mono text-[#9AAABD]">
                      {formatDateShort(inc.publication_date)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-[#F3F6FA]">
                      {formatFinancialRecord(inc)}
                    </td>
                    <td className={`py-3 px-3 font-medium capitalize ${severityTextClass(inc.severity)}`}>
                      {inc.severity}
                    </td>
                    <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                      <a
                        href={inc.primary_source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#36A3FF] hover:underline whitespace-nowrap"
                      >
                        <span className="max-w-[110px] truncate">{inc.primary_source.publisher}</span>
                        <ArrowRight className="h-3 w-3 shrink-0" />
                      </a>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={10} className="py-8 text-center text-[#9AAABD]">
                      No records match your current search or filter criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

import {ArrowRight} from 'lucide-react';
import {useMemo, useState} from 'react';
import {EmptyDatasetState} from '../components/EmptyDatasetState';
import type {CyberWatchBundle, IncidentRecord, PageId} from '../types/intelligence';
import {filterByDays} from '../utils/analytics';
import {
  formatDateShort,
  formatDateTimeUtc,
  formatFinancialRecord,
  severityTextClass,
} from '../utils/formatters';

interface NewsIntelligencePageProps {
  bundle: CyberWatchBundle;
  qualified: IncidentRecord[];
  watchlist: IncidentRecord[];
  onSelectIncident: (inc: IncidentRecord) => void;
  onNavigate: (page: PageId) => void;
  onRefresh: () => void;
}

export function NewsIntelligencePage({
  bundle,
  qualified,
  watchlist,
  onSelectIncident,
  onNavigate,
  onRefresh,
}: NewsIntelligencePageProps) {
  const [activeTab, setActiveTab] = useState<'feed' | 'watchlist' | 'sources'>('feed');
  const [windowDays, setWindowDays] = useState<number | 'all' | 'custom'>('all');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  const activeList = activeTab === 'watchlist' ? watchlist : qualified;

  const filteredFeed = useMemo(() => {
    const sorted = [...activeList].sort((a, b) =>
      (b.publication_date || '').localeCompare(a.publication_date || ''),
    );
    if (windowDays === 'all') return sorted;
    if (windowDays !== 'custom') return filterByDays(sorted, windowDays);
    return sorted.filter((i) => {
      const d = (i.publication_date || '').slice(0, 10);
      if (customFrom && d < customFrom) return false;
      if (customTo && d > customTo) return false;
      return true;
    });
  }, [activeList, windowDays, customFrom, customTo]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-semibold text-[#F3F6FA]">
          Latest Major AI Cyber Incidents & Source Registry
        </h2>
        <p className="mt-1 text-sm text-[#9AAABD]">
          Keyless intelligence discovery powered by GDELT DOC 2.0 and verified public RSS feeds.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0E1726] border border-[#26364B] rounded w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('feed')}
          className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap ${
            activeTab === 'feed' ? 'bg-[#19283C] text-[#F3F6FA]' : 'text-[#9AAABD] hover:text-[#F3F6FA]'
          }`}
        >
          Major Incidents ({qualified.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('watchlist')}
          className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap ${
            activeTab === 'watchlist' ? 'bg-[#19283C] text-[#F3F6FA]' : 'text-[#9AAABD] hover:text-[#F3F6FA]'
          }`}
        >
          Suspected Watchlist ({watchlist.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('sources')}
          className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap ${
            activeTab === 'sources' ? 'bg-[#19283C] text-[#F3F6FA]' : 'text-[#9AAABD] hover:text-[#F3F6FA]'
          }`}
        >
          Configured Sources ({bundle.sources.rss_feeds.length + 1})
        </button>
      </div>

      {activeTab !== 'sources' ? (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {([
              ['all', 'All Dates'],
              [1, 'Last 24 Hours'],
              [7, 'Last 7 Days'],
              [30, 'Last 30 Days'],
              [90, 'Last 90 Days'],
              ['custom', 'Custom Range'],
            ] as const).map(([val, label]) => (
              <button
                key={String(val)}
                type="button"
                onClick={() => setWindowDays(val)}
                className={`px-3 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap ${
                  windowDays === val
                    ? 'bg-[#19283C] border-[#36A3FF]/60 text-[#F3F6FA]'
                    : 'bg-[#0E1726] border-[#26364B] text-[#9AAABD] hover:text-[#F3F6FA]'
                }`}
              >
                {label}
              </button>
            ))}

            {windowDays === 'custom' && (
              <div className="flex items-center gap-2 text-xs">
                <input
                  type="date"
                  aria-label="Start date"
                  value={customFrom}
                  onChange={(e) => setCustomFrom(e.target.value)}
                  className="bg-[#121E30] border border-[#26364B] rounded px-2.5 py-1.5 text-[#F3F6FA]"
                />
                <span className="text-[#9AAABD]">to</span>
                <input
                  type="date"
                  aria-label="End date"
                  value={customTo}
                  onChange={(e) => setCustomTo(e.target.value)}
                  className="bg-[#121E30] border border-[#26364B] rounded px-2.5 py-1.5 text-[#F3F6FA]"
                />
              </div>
            )}
          </div>

          {filteredFeed.length === 0 ? (
            <EmptyDatasetState
              title={
                activeTab === 'watchlist'
                  ? 'No unverified AI-related reports in watchlist'
                  : 'No major AI cyberattack news items match this window'
              }
              onNavigate={onNavigate}
              onRefresh={onRefresh}
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredFeed.map((inc) => (
                <article
                  key={inc.incident_id}
                  className="bg-[#121E30] border border-[#26364B] rounded p-5 flex flex-col justify-between gap-3 hover:border-[#36A3FF]/50 transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#9AAABD]">
                        {inc.country || 'Undisclosed country'} · {inc.industry}
                      </span>
                      <span className={`font-medium capitalize ${severityTextClass(inc.severity)}`}>
                        {inc.severity}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectIncident(inc)}
                      className="text-left group"
                    >
                      <h3 className="font-display text-sm font-semibold text-[#F3F6FA] group-hover:text-[#36A3FF] leading-snug">
                        {inc.company_name}: {inc.primary_source.headline}
                      </h3>
                    </button>
                    <p className="text-xs text-[#9AAABD] tabular-nums">
                      {inc.attack_type} · {inc.ai_involvement_status} ·{' '}
                      {formatFinancialRecord(inc)}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-[#26364B] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-[#9AAABD] tabular-nums">
                      {inc.primary_source.publisher} · {formatDateShort(inc.publication_date)}
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onSelectIncident(inc)}
                        className="text-[#9AAABD] hover:text-[#F3F6FA]"
                      >
                        Drill down
                      </button>
                      <a
                        href={inc.primary_source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-[#36A3FF] hover:underline"
                      >
                        <span>READ ORIGINAL ARTICLE</span>
                        <ArrowRight className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="space-y-6">
          {/* GDELT DOC 2.0 Config */}
          <section className="bg-[#121E30] border border-[#26364B] rounded overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#26364B] bg-[#0E1726] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-semibold text-[#F3F6FA]">
                  GDELT DOC 2.0 API (Keyless Global Discovery)
                </h3>
                <p className="text-[11px] font-mono text-[#9AAABD] mt-0.5">
                  {bundle.sources.gdelt.endpoint}
                </p>
              </div>
              <span className="font-mono text-xs text-[#36C99A]">
                {bundle.sources.gdelt.enabled ? 'ENABLED' : 'DISABLED'} · status:{' '}
                {bundle.metadata.gdelt_status}
              </span>
            </div>
            <div className="divide-y divide-[#26364B]">
              {bundle.sources.gdelt.queries.map((q) => (
                <div key={q.id} className="px-5 py-3 space-y-1 text-xs">
                  <p className="font-medium text-[#F3F6FA]">{q.label}</p>
                  <p className="font-mono text-[11px] text-[#9AAABD] break-all">{q.query}</p>
                </div>
              ))}
            </div>
          </section>

          {/* RSS Feeds Table */}
          <section className="bg-[#121E30] border border-[#26364B] rounded overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#26364B] bg-[#0E1726]">
              <h3 className="font-display text-sm font-semibold text-[#F3F6FA]">
                Configured RSS Sources (/data/sources.json)
              </h3>
              <p className="text-[11px] text-[#9AAABD] mt-0.5">
                Add, disable, or update feeds directly inside <code className="font-mono">/data/sources.json</code> without editing core application code.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[780px]">
                <thead className="border-b border-[#26364B] bg-[#0E1726]/60 text-[#9AAABD]">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">Publisher</th>
                    <th className="py-2.5 px-3 font-medium">Category</th>
                    <th className="py-2.5 px-3 font-medium">Feed Status</th>
                    <th className="py-2.5 px-3 font-medium">Last Check</th>
                    <th className="py-2.5 px-4 font-medium">Feed URL / Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#26364B]">
                  {bundle.sources.rss_feeds.map((feed) => {
                    const health = bundle.metadata.source_health?.[feed.id];
                    return (
                      <tr key={feed.id}>
                        <td className="py-3 px-4 font-medium text-[#F3F6FA]">{feed.name}</td>
                        <td className="py-3 px-3 text-[#9AAABD] capitalize">
                          {feed.category.replace('_', ' ')}
                        </td>
                        <td className="py-3 px-3 font-mono">
                          {!feed.enabled ? (
                            <span className="text-[#9AAABD]">GDELT only</span>
                          ) : !health ? (
                            <span className="text-[#F5C451]">Pending run</span>
                          ) : health.status === 'ok' ? (
                            <span className="text-[#36C99A]">OK ({health.items_fetched})</span>
                          ) : (
                            <span className="text-[#FF4D5A]">Error</span>
                          )}
                        </td>
                        <td className="py-3 px-3 font-mono text-[#9AAABD] tabular-nums">
                          {health ? formatDateTimeUtc(health.last_checked_at) : '—'}
                        </td>
                        <td className="py-3 px-4 text-[#9AAABD] max-w-[320px]">
                          {feed.url ? (
                            <a
                              href={feed.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-mono text-[11px] text-[#36A3FF] hover:underline break-all"
                            >
                              {feed.url}
                            </a>
                          ) : (
                            <span className="text-[11px]">{feed.notes}</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

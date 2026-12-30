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
  const [activeTab, setActiveTab] = useState<'feed' | 'watchlist' | 'sources'>(
    qualified.length === 0 && watchlist.length > 0 ? 'watchlist' : 'feed',
  );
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
        <h1 className="font-display text-2xl font-bold text-[#F3F6FA]">
          Latest AI Cyber Incidents & Sources
        </h1>
        <p className="mt-1 text-sm text-[#AAB9CC]">
          Verified major incidents, pending watchlist reports, and publicly monitored news sources.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0E1726] border border-[#26364B] rounded w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('feed')}
          className={`px-3.5 py-2 text-xs font-semibold rounded whitespace-nowrap ${
            activeTab === 'feed' ? 'bg-[#19283C] text-[#F3F6FA]' : 'text-[#AAB9CC] hover:text-[#F3F6FA]'
          }`}
        >
          Major Incidents ({qualified.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('watchlist')}
          className={`px-3.5 py-2 text-xs font-semibold rounded whitespace-nowrap ${
            activeTab === 'watchlist' ? 'bg-[#19283C] text-[#F3F6FA]' : 'text-[#AAB9CC] hover:text-[#F3F6FA]'
          }`}
        >
          Suspected Watchlist ({watchlist.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('sources')}
          className={`px-3.5 py-2 text-xs font-semibold rounded whitespace-nowrap ${
            activeTab === 'sources' ? 'bg-[#19283C] text-[#F3F6FA]' : 'text-[#AAB9CC] hover:text-[#F3F6FA]'
          }`}
        >
          Monitored Sources ({bundle.sources.rss_feeds.filter((f) => f.enabled).length})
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
                    : 'bg-[#0E1726] border-[#26364B] text-[#AAB9CC] hover:text-[#F3F6FA]'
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
                <span className="text-[#AAB9CC]">to</span>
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
                      <span className="text-[#AAB9CC]">
                        {inc.country || 'Undisclosed country'} · {inc.industry}
                      </span>
                      <span className={`font-semibold capitalize ${severityTextClass(inc.severity)}`}>
                        {inc.severity}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectIncident(inc)}
                      className="text-left group"
                    >
                      <h2 className="font-display text-base font-semibold text-[#F3F6FA] group-hover:text-[#36A3FF] leading-snug">
                        {inc.company_name}: {inc.primary_source.headline}
                      </h2>
                    </button>
                    <p className="text-xs text-[#AAB9CC] tabular-nums">
                      {inc.attack_type} · {inc.ai_involvement_status} ·{' '}
                      {formatFinancialRecord(inc)}
                    </p>
                  </div>

                  <div className="pt-2.5 border-t border-[#26364B] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[#AAB9CC] tabular-nums">
                      {inc.primary_source.publisher} · {formatDateShort(inc.publication_date)}
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onSelectIncident(inc)}
                        className="text-[#AAB9CC] hover:text-[#F3F6FA] font-medium"
                      >
                        Details
                      </button>
                      <a
                        href={inc.primary_source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#36A3FF] hover:underline"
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
          <section className="bg-[#121E30] border border-[#26364B] rounded overflow-hidden">
            <div className="px-5 py-4 border-b border-[#26364B] bg-[#0E1726]">
              <h2 className="font-display text-sm font-semibold text-[#F3F6FA]">
                Monitored Public News & Advisory Publishers
              </h2>
              <p className="text-xs text-[#AAB9CC] mt-0.5">
                Every incident links directly back to the original reporting publisher. Paywalled
                content is never bypassed.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[680px]">
                <thead className="border-b border-[#26364B] bg-[#0E1726]/60 text-[#AAB9CC]">
                  <tr>
                    <th className="py-3 px-4 font-medium">Publisher</th>
                    <th className="py-3 px-3 font-medium">Category</th>
                    <th className="py-3 px-3 font-medium">Status</th>
                    <th className="py-3 px-3 font-medium">Last Checked</th>
                    <th className="py-3 px-4 font-medium">Coverage Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#26364B]">
                  {bundle.sources.rss_feeds.map((feed) => {
                    const health = bundle.metadata.source_health?.[feed.id];
                    return (
                      <tr key={feed.id}>
                        <td className="py-3 px-4 font-semibold text-[#F3F6FA]">{feed.name}</td>
                        <td className="py-3 px-3 text-[#AAB9CC] capitalize">
                          {feed.category.replace('_', ' ')}
                        </td>
                        <td className="py-3 px-3 font-medium">
                          {!feed.enabled ? (
                            <span className="text-[#AAB9CC]">Indirect coverage</span>
                          ) : !health ? (
                            <span className="text-[#F5C451]">Scheduled</span>
                          ) : health.status === 'ok' ? (
                            <span className="text-[#36C99A]">Active</span>
                          ) : (
                            <span className="text-[#FF4D5A]">Temporarily unavailable</span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-[#AAB9CC] tabular-nums">
                          {health ? formatDateTimeUtc(health.last_checked_at) : '—'}
                        </td>
                        <td className="py-3 px-4 text-[#AAB9CC] max-w-[340px]">
                          {feed.notes}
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

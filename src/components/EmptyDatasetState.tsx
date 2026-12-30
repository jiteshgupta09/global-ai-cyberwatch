import {BookOpen, Newspaper, RefreshCw} from 'lucide-react';
import type {PageId} from '../types/intelligence';

interface EmptyDatasetStateProps {
  title?: string;
  description?: string;
  onNavigate: (page: PageId) => void;
  onRefresh: () => void;
}

export function EmptyDatasetState({
  title = 'No qualifying major AI cyberattack incidents verified yet',
  description = 'This production dataset intentionally contains zero fabricated sample incidents. Once the scheduled GitHub Actions workflow runs against GDELT DOC 2.0 and the configured public RSS feeds, verified incidents meeting both AI involvement and material impact criteria will appear here automatically.',
  onNavigate,
  onRefresh,
}: EmptyDatasetStateProps) {
  return (
    <div className="bg-[#121E30] border border-[#26364B] rounded p-6 sm:p-8 text-left">
      <h3 className="font-display text-base font-semibold text-[#F3F6FA]">{title}</h3>
      <p className="mt-2 max-w-2xl text-sm text-[#9AAABD] leading-relaxed">{description}</p>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#080D18] bg-[#36A3FF] rounded hover:bg-[#5ab3ff] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36A3FF]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Check for Updates</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('news')}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#F3F6FA] bg-[#19283C] border border-[#26364B] rounded hover:border-[#36A3FF]/50 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36A3FF]"
        >
          <Newspaper className="h-3.5 w-3.5" />
          <span>Inspect Configured Sources</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('methodology')}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#9AAABD] hover:text-[#F3F6FA] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36A3FF]"
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>Read Verification Rules</span>
        </button>
      </div>
    </div>
  );
}

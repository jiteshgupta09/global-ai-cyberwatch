import {BookOpen, Newspaper, RefreshCw} from 'lucide-react';
import type {PageId} from '../types/intelligence';

interface EmptyDatasetStateProps {
  title?: string;
  description?: string;
  onNavigate: (page: PageId) => void;
  onRefresh: () => void;
}

export function EmptyDatasetState({
  title = 'No confirmed major AI cyberattack incidents yet',
  description = 'We only publish incidents when credible reporting establishes both AI involvement and material impact. No placeholder or fabricated incidents are ever shown.',
  onNavigate,
  onRefresh,
}: EmptyDatasetStateProps) {
  return (
    <div className="bg-[#121E30] border border-[#26364B] rounded p-6 sm:p-7 text-left">
      <h3 className="font-display text-base font-semibold text-[#F3F6FA]">{title}</h3>
      <p className="mt-2 max-w-2xl text-sm text-[#AAB9CC] leading-relaxed">{description}</p>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#080D18] bg-[#36A3FF] rounded hover:bg-[#5ab3ff] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36A3FF]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Check for Updates</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('news')}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#F3F6FA] bg-[#19283C] border border-[#26364B] rounded hover:border-[#36A3FF]/50 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36A3FF]"
        >
          <Newspaper className="h-3.5 w-3.5" />
          <span>View News & Sources</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('methodology')}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#AAB9CC] hover:text-[#F3F6FA] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36A3FF]"
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>How Incidents Are Verified</span>
        </button>
      </div>
    </div>
  );
}

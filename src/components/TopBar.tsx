import {Menu, RefreshCw} from 'lucide-react';
import type {FreshnessLabel, PageId} from '../types/intelligence';

interface TopBarProps {
  activePage: PageId;
  onOpenMobileMenu: () => void;
  onRefresh: () => void;
  refreshing: boolean;
  freshnessLabel: FreshnessLabel;
  freshnessColorClass: string;
}

const PAGE_TITLES: Record<PageId, string> = {
  overview: 'Executive Overview',
  map: 'Global Threat Map',
  industries: 'Industry Threat Intelligence',
  victims: 'Global Company Victim Tracker',
  financial: 'Global Financial Impact',
  radar: 'AI Cyber Risk Radar',
  news: 'News Intelligence',
  methodology: 'Methodology & Transparency',
};

export function TopBar({
  activePage,
  onOpenMobileMenu,
  onRefresh,
  refreshing,
  freshnessLabel,
  freshnessColorClass,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 h-16 bg-[#080D18]/95 backdrop-blur border-b border-[#26364B] flex items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 -ml-2 text-[#9AAABD] hover:text-[#F3F6FA] rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36A3FF]"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="hidden sm:inline text-[#9AAABD] whitespace-nowrap">
            Global AI CyberWatch
          </span>
          <span className="hidden sm:inline text-[#26364B]" aria-hidden="true">
            /
          </span>
          <h1 className="font-display text-base font-semibold text-[#F3F6FA] truncate">
            {PAGE_TITLES[activePage]}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-4 shrink-0">
        <span
          className={`hidden md:inline font-mono text-xs font-medium tracking-wide whitespace-nowrap ${freshnessColorClass}`}
        >
          {freshnessLabel}
        </span>
        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#F3F6FA] bg-[#121E30] border border-[#26364B] rounded hover:bg-[#19283C] hover:border-[#36A3FF]/50 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36A3FF]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          <span>{refreshing ? 'Refreshing' : 'Refresh Data'}</span>
        </button>
      </div>
    </header>
  );
}

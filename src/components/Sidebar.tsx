import {
  Activity,
  BookOpen,
  Building2,
  DollarSign,
  Globe2,
  LayoutDashboard,
  Newspaper,
  Radar,
  Shield,
  X,
} from 'lucide-react';
import type {PageId} from '../types/intelligence';

interface SidebarProps {
  activePage: PageId;
  onSelectPage: (page: PageId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  qualifiedCount: number;
  watchlistCount: number;
}

const NAV_ITEMS: Array<{id: PageId; label: string; icon: typeof LayoutDashboard}> = [
  {id: 'overview', label: 'Overview', icon: LayoutDashboard},
  {id: 'map', label: 'Global Map', icon: Globe2},
  {id: 'industries', label: 'Industries', icon: Activity},
  {id: 'victims', label: 'Company Victims', icon: Building2},
  {id: 'financial', label: 'Financial Impact', icon: DollarSign},
  {id: 'radar', label: 'AI Cyber Risk Radar', icon: Radar},
  {id: 'news', label: 'News Intelligence', icon: Newspaper},
  {id: 'methodology', label: 'Methodology', icon: BookOpen},
];

export function Sidebar({
  activePage,
  onSelectPage,
  mobileOpen,
  onCloseMobile,
  qualifiedCount,
  watchlistCount,
}: SidebarProps) {
  const handleSelect = (page: PageId) => {
    onSelectPage(page);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col bg-[#0E1726] border-r border-[#26364B]">
      <div className="flex h-16 items-center justify-between px-5 border-b border-[#26364B] shrink-0">
        <button
          type="button"
          onClick={() => handleSelect('overview')}
          className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36A3FF] rounded"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded bg-[#19283C] border border-[#26364B] text-[#36A3FF] shrink-0">
            <Shield className="h-4 w-4" strokeWidth={2} />
          </span>
          <span className="font-display text-sm font-semibold tracking-tight text-[#F3F6FA] whitespace-nowrap">
            Global AI CyberWatch
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 text-[#9AAABD] hover:text-[#F3F6FA] rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36A3FF]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map(({id, label, icon: Icon}) => {
          const isActive = activePage === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleSelect(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36A3FF] ${
                isActive
                  ? 'bg-[#19283C] text-[#F3F6FA]'
                  : 'text-[#9AAABD] hover:bg-[#121E30] hover:text-[#F3F6FA]'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#36A3FF]' : 'text-[#9AAABD]'}`}
                strokeWidth={1.75}
              />
              <span className="truncate">{label}</span>
              {id === 'victims' && qualifiedCount > 0 && (
                <span className="ml-auto font-mono text-xs tabular-nums text-[#9AAABD]">
                  {qualifiedCount}
                </span>
              )}
              {id === 'news' && watchlistCount > 0 && (
                <span className="ml-auto font-mono text-xs tabular-nums text-[#9AAABD]">
                  {watchlistCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="px-5 py-4 border-t border-[#26364B] text-xs text-[#9AAABD] space-y-1">
        <p className="font-medium text-[#F3F6FA]">Public Intelligence Feed</p>
        <p className="leading-relaxed">
          Keyless GDELT DOC 2.0 and verified public RSS sources. No login required.
        </p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block lg:w-60 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#080D18]/80"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-64 max-w-[82vw] h-full z-10">{navContent}</aside>
        </div>
      )}
    </>
  );
}

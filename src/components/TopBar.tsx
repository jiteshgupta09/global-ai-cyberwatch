import {Menu, RefreshCw, Shield, X} from 'lucide-react';
import {useState} from 'react';
import type {FreshnessLabel, PageId} from '../types/intelligence';

interface TopBarProps {
  activePage: PageId;
  onSelectPage: (page: PageId) => void;
  onRefresh: () => void;
  refreshing: boolean;
  freshnessLabel: FreshnessLabel;
  freshnessColorClass: string;
}

const NAV_ITEMS: Array<{id: PageId; label: string}> = [
  {id: 'overview', label: 'Overview'},
  {id: 'map', label: 'Global Map'},
  {id: 'industries', label: 'Industries'},
  {id: 'victims', label: 'Victims'},
  {id: 'financial', label: 'Financials'},
  {id: 'radar', label: 'Risk Radar'},
  {id: 'news', label: 'News'},
  {id: 'methodology', label: 'Methodology'},
];

export function TopBar({
  activePage,
  onSelectPage,
  onRefresh,
  refreshing,
  freshnessLabel,
  freshnessColorClass,
}: TopBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (id: PageId) => {
    onSelectPage(id);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 bg-[#080D18]/95 backdrop-blur border-b border-[#26364B]">
      <div className="h-16 px-4 sm:px-6 lg:px-8 max-w-[1680px] mx-auto flex items-center justify-between gap-6">
        {/* Brand */}
        <button
          type="button"
          onClick={() => handleNav('overview')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36A3FF] rounded"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded bg-[#121E30] border border-[#26364B] text-[#36A3FF] shrink-0">
            <Shield className="h-4 w-4" strokeWidth={2.2} />
          </span>
          <span className="font-display text-[15px] font-bold tracking-tight text-[#F3F6FA]">
            Global AI CyberWatch
          </span>
        </button>

        {/* Desktop Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden xl:flex items-center gap-1 overflow-x-auto"
        >
          {NAV_ITEMS.map(({id, label}) => {
            const isActive = activePage === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNav(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative px-3.5 py-2 text-[13.5px] font-medium transition-colors whitespace-nowrap shrink-0 rounded-t focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36A3FF] ${
                  isActive
                    ? 'text-[#F3F6FA]'
                    : 'text-[#AAB9CC] hover:text-[#F3F6FA]'
                }`}
              >
                {label}
                {isActive && (
                  <span
                    className="absolute inset-x-3.5 -bottom-[13px] h-[2px] bg-[#36A3FF]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-3 shrink-0">
          <span
            className={`hidden sm:inline text-xs font-semibold tracking-wide whitespace-nowrap ${freshnessColorClass}`}
          >
            {freshnessLabel}
          </span>
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#F3F6FA] bg-[#121E30] border border-[#26364B] rounded hover:bg-[#19283C] hover:border-[#36A3FF]/60 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36A3FF]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Refreshing' : 'Refresh Data'}</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="xl:hidden p-2 text-[#AAB9CC] hover:text-[#F3F6FA] rounded hover:bg-[#121E30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36A3FF]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Tablet / Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="xl:hidden border-t border-[#26364B] bg-[#0E1726] px-4 py-3 grid grid-cols-2 sm:grid-cols-4 gap-1.5"
        >
          {NAV_ITEMS.map(({id, label}) => {
            const isActive = activePage === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNav(id)}
                className={`text-left px-3 py-2.5 text-sm font-medium rounded transition-colors ${
                  isActive
                    ? 'bg-[#19283C] text-[#36A3FF]'
                    : 'text-[#AAB9CC] hover:bg-[#121E30] hover:text-[#F3F6FA]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}

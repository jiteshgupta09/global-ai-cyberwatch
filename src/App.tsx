import {useMemo, useState} from 'react';
import {CompanyDrillDown} from './components/CompanyDrillDown';
import {CountryPanel} from './components/CountryPanel';
import {Sidebar} from './components/Sidebar';
import {TopBar} from './components/TopBar';
import {useCyberWatchData} from './hooks/useCyberWatchData';
import {CompanyVictimsPage} from './pages/CompanyVictimsPage';
import {FinancialImpactPage} from './pages/FinancialImpactPage';
import {GlobalMapPage} from './pages/GlobalMapPage';
import {IndustriesPage} from './pages/IndustriesPage';
import {MethodologyPage} from './pages/MethodologyPage';
import {NewsIntelligencePage} from './pages/NewsIntelligencePage';
import {OverviewPage} from './pages/OverviewPage';
import {RiskRadarPage} from './pages/RiskRadarPage';
import type {IncidentRecord, PageId} from './types/intelligence';
import {getQualifiedIncidents, type CountrySummary} from './utils/analytics';
import {computeFreshnessStatus} from './utils/formatters';

export default function App() {
  const {data, loading, refreshing, error, refresh} = useCyberWatchData();
  const [activePage, setActivePage] = useState<PageId>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedIncident, setSelectedIncident] = useState<IncidentRecord | null>(null);
  const [selectedCountry, setSelectedCountry] = useState<CountrySummary | null>(null);

  const qualified = useMemo(
    () => (data ? getQualifiedIncidents(data.incidents.incidents) : []),
    [data],
  );
  const watchlist = useMemo(() => data?.incidents.watchlist ?? [], [data]);

  const relatedIncidents = useMemo(() => {
    if (!selectedIncident || selectedIncident.company_name === 'Undisclosed Organisation') {
      return [];
    }
    return qualified.filter(
      (i) =>
        i.incident_id !== selectedIncident.incident_id &&
        i.company_name.toLowerCase() === selectedIncident.company_name.toLowerCase(),
    );
  }, [selectedIncident, qualified]);

  const freshness = computeFreshnessStatus(data?.metadata);

  return (
    <div className="min-h-screen bg-[#080D18] text-[#F3F6FA] flex">
      <Sidebar
        activePage={activePage}
        onSelectPage={setActivePage}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        qualifiedCount={qualified.length}
        watchlistCount={watchlist.length}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          activePage={activePage}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onRefresh={refresh}
          refreshing={refreshing}
          freshnessLabel={freshness.label}
          freshnessColorClass={freshness.colorClass}
        />

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1600px] w-full mx-auto">
          {loading && !data && (
            <div className="space-y-4 animate-pulse" aria-live="polite">
              <div className="h-12 bg-[#121E30] border border-[#26364B] rounded" />
              <div className="grid grid-cols-2 xl:grid-cols-6 gap-4">
                {Array.from({length: 6}).map((_, i) => (
                  <div key={i} className="h-28 bg-[#121E30] border border-[#26364B] rounded" />
                ))}
              </div>
              <div className="h-[420px] bg-[#121E30] border border-[#26364B] rounded" />
            </div>
          )}

          {error && !data && (
            <div className="bg-[#121E30] border border-[#FF4D5A]/50 rounded p-6 max-w-xl space-y-3">
              <h2 className="font-display text-base font-semibold text-[#F3F6FA]">
                Unable to load dataset
              </h2>
              <p className="text-sm text-[#9AAABD]">{error}</p>
              <button
                type="button"
                onClick={refresh}
                className="px-4 py-2 text-xs font-medium text-[#080D18] bg-[#36A3FF] rounded hover:bg-[#5ab3ff]"
              >
                Retry Load
              </button>
            </div>
          )}

          {data && (
            <>
              {activePage === 'overview' && (
                <OverviewPage
                  bundle={data}
                  qualified={qualified}
                  onNavigate={setActivePage}
                  onRefresh={refresh}
                  onSelectIncident={setSelectedIncident}
                  onSelectCountry={setSelectedCountry}
                />
              )}
              {activePage === 'map' && (
                <GlobalMapPage
                  bundle={data}
                  qualified={qualified}
                  onSelectCountry={setSelectedCountry}
                  onSelectIncident={setSelectedIncident}
                />
              )}
              {activePage === 'industries' && (
                <IndustriesPage
                  bundle={data}
                  qualified={qualified}
                  onSelectIncident={setSelectedIncident}
                  onNavigate={setActivePage}
                  onRefresh={refresh}
                />
              )}
              {activePage === 'victims' && (
                <CompanyVictimsPage
                  qualified={qualified}
                  watchlist={watchlist}
                  onSelectIncident={setSelectedIncident}
                  onNavigate={setActivePage}
                  onRefresh={refresh}
                />
              )}
              {activePage === 'financial' && (
                <FinancialImpactPage
                  bundle={data}
                  qualified={qualified}
                  onSelectIncident={setSelectedIncident}
                />
              )}
              {activePage === 'radar' && (
                <RiskRadarPage
                  bundle={data}
                  qualified={qualified}
                  onSelectIncident={setSelectedIncident}
                  onNavigate={setActivePage}
                  onRefresh={refresh}
                />
              )}
              {activePage === 'news' && (
                <NewsIntelligencePage
                  bundle={data}
                  qualified={qualified}
                  watchlist={watchlist}
                  onSelectIncident={setSelectedIncident}
                  onNavigate={setActivePage}
                  onRefresh={refresh}
                />
              )}
              {activePage === 'methodology' && <MethodologyPage />}
            </>
          )}
        </main>

        <footer className="border-t border-[#26364B] px-4 sm:px-6 lg:px-8 py-4 text-xs text-[#9AAABD] flex flex-wrap items-center justify-between gap-2">
          <span>Global AI CyberWatch · Tracking the Global Impact of AI-Driven Cyber Threats.</span>
          <button
            type="button"
            onClick={() => setActivePage('methodology')}
            className="text-[#36A3FF] hover:underline"
          >
            Methodology & Source Attribution
          </button>
        </footer>
      </div>

      <CountryPanel
        country={selectedCountry}
        onClose={() => setSelectedCountry(null)}
        onSelectIncident={(inc) => {
          setSelectedCountry(null);
          setSelectedIncident(inc);
        }}
      />

      <CompanyDrillDown
        incident={selectedIncident}
        relatedIncidents={relatedIncidents}
        onClose={() => setSelectedIncident(null)}
        onSelectIncident={setSelectedIncident}
      />
    </div>
  );
}

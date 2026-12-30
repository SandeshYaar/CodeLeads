import React, { useState, useEffect } from 'react';
import ChatInterface from './components/ChatInterface';
import MapPanel from './components/MapPanel';
import DataGrid from './components/DataGrid';
import OutreachModal from './components/OutreachModal';
import { HomePage } from './components/HomePage';
import { SplashLoader } from './components/SplashLoader';
import { SettingsPage } from './components/SettingsPage';
import { ShieldAlert, LayoutGrid, Settings } from 'lucide-react';
import { UserSession, ScrapedLocation } from './types';
import { dbService } from './services/dbService';
import { UserProfile } from './services/authService';

const LOCAL_USER_EMAIL = 'local@leading1.app';
const LOCAL_CRM_STORAGE_KEY = 'leading1_crm_data_LOCAL';

const DEFAULT_USER: UserProfile = {
  email: LOCAL_USER_EMAIL,
  name: 'Leading1 User',
  role: 'pro',
  isUnlimited: true,
  passTier: 'ultimate',
  leadLimit: 999999,
  leadsUsed: 0,
  unlockedStates: ['All India', 'Worldwide', 'Global']
};

const DEFAULT_SESSION: UserSession = {
  role: 'pro',
  limit: 999999,
  label: 'Leading1 User'
};

const App: React.FC = () => {
  const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [activeMapQuery, setActiveMapQuery] = useState<string>('');

  // Only 4 core views: 'home' (Start Page), 'chat'/'map' (Main Page with Map), 'grid' (CRM), 'settings' (Local API Keys)
  const [viewMode, setViewMode] = useState<'home' | 'map' | 'chat' | 'grid' | 'settings'>('home');
  const [showSplash, setShowSplash] = useState(true);

  const [allLeads, setAllLeads] = useState<ScrapedLocation[]>([]);
  const [outreachData, setOutreachData] = useState<{ type: 'email' | 'script'; content: string; leadName: string } | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    document.title = 'Leading1 — Google Maps Lead Scraper & CRM';
  }, []);

  // Load leads from localStorage / local backend on start
  useEffect(() => {
    setIsSyncing(true);
    dbService
      .loadLeads(LOCAL_USER_EMAIL)
      .then((leads) => {
        setAllLeads(leads);
        setIsSyncing(false);
      })
      .catch(() => {
        const savedData =
          localStorage.getItem(LOCAL_CRM_STORAGE_KEY) ||
          localStorage.getItem('leading1_crm_data_LOCAL') ||
          localStorage.getItem('codehtml_crm_data_LOCAL');
        if (savedData) {
          try {
            setAllLeads(JSON.parse(savedData));
          } catch {
            // ignore corrupted storage
          }
        }
        setIsSyncing(false);
      });
  }, []);

  const requestLocation = () => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation unavailable');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        });
      },
      (error) => {
        console.warn('Geolocation permission denied/unavailable:', error);
      }
    );
  };

  const handleLeadsExtracted = async (newLeads: ScrapedLocation[]) => {
    const leadMap = new Map<string, ScrapedLocation>();

    const getLeadKey = (l: ScrapedLocation) => {
      const cleanPhone = (l.phone || '').replace(/\D/g, '');
      if (cleanPhone.length >= 7) return `phone_${cleanPhone.slice(-10)}`;
      const cleanName = (l.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const cleanAddr = (l.address || '').toLowerCase().slice(0, 15).replace(/[^a-z0-9]/g, '');
      return `name_${cleanName}_${cleanAddr}`;
    };

    allLeads.forEach((existing) => {
      leadMap.set(getLeadKey(existing), existing);
    });

    newLeads.forEach((incoming) => {
      const key = getLeadKey(incoming);
      if (leadMap.has(key)) {
        const existing = leadMap.get(key)!;
        leadMap.set(key, {
          ...existing,
          email: existing.email || incoming.email,
          emailVerified: existing.emailVerified ?? incoming.emailVerified,
          website: existing.website || incoming.website,
          socials: existing.socials || incoming.socials,
          socialsMap: existing.socialsMap || incoming.socialsMap,
          opportunity: incoming.opportunity || existing.opportunity,
          opportunityLabel: incoming.opportunityLabel || existing.opportunityLabel,
          reviewCount: incoming.reviewCount || existing.reviewCount,
          rating: incoming.rating || existing.rating
        });
      } else {
        leadMap.set(key, incoming);
      }
    });

    const uniqueLeads = Array.from(leadMap.values());
    setAllLeads(uniqueLeads);
    localStorage.setItem(LOCAL_CRM_STORAGE_KEY, JSON.stringify(uniqueLeads));

    setIsSyncing(true);
    await dbService.syncLeads(LOCAL_USER_EMAIL, uniqueLeads);
    setIsSyncing(false);
  };

  const handleUpdateLead = async (id: string, updates: Partial<ScrapedLocation>) => {
    const updatedList = allLeads.map((l) => (l.id === id ? { ...l, ...updates } : l));
    setAllLeads(updatedList);
    localStorage.setItem(LOCAL_CRM_STORAGE_KEY, JSON.stringify(updatedList));
    dbService.syncLeads(LOCAL_USER_EMAIL, updatedList);
  };

  const handleBatchUpdateLeads = async (updates: Array<{ id: string; updates: Partial<ScrapedLocation> }>) => {
    const updateMap = new Map(updates.map((u) => [u.id, u.updates]));
    const updatedList = allLeads.map((l) => {
      const u = updateMap.get(l.id);
      return u ? { ...l, ...u } : l;
    });
    setAllLeads(updatedList);
    localStorage.setItem(LOCAL_CRM_STORAGE_KEY, JSON.stringify(updatedList));
    dbService.syncLeads(LOCAL_USER_EMAIL, updatedList);
  };

  const handleDeleteLead = async (id: string) => {
    const updatedList = allLeads.filter((l) => l.id !== id);
    setAllLeads(updatedList);
    localStorage.setItem(LOCAL_CRM_STORAGE_KEY, JSON.stringify(updatedList));
    dbService.deleteLead(LOCAL_USER_EMAIL, id);
  };

  const handleClearAllData = async () => {
    if (confirm('WARNING: This will permanently delete all leads in the database. Are you sure?')) {
      setAllLeads([]);
      localStorage.removeItem(LOCAL_CRM_STORAGE_KEY);
      dbService.clearAll(LOCAL_USER_EMAIL);
    }
  };

  const handleImportLeads = (newLeads: ScrapedLocation[]) => {
    setAllLeads(newLeads);
    localStorage.setItem(LOCAL_CRM_STORAGE_KEY, JSON.stringify(newLeads));
  };

  // 1. LOADING + START PAGE
  if (viewMode === 'home') {
    return (
      <>
        {showSplash && <SplashLoader onFinish={() => setShowSplash(false)} durationMs={1800} />}
        <HomePage onLaunchApp={() => setViewMode('chat')} />
      </>
    );
  }

  // 2. MAIN WORKSPACE (MAP, CRM, OR SETTINGS)
  return (
    <div className="flex flex-col h-screen w-full bg-slate-100 text-slate-800 overflow-hidden relative font-sans select-none">
      {/* Global Top Header Bar */}
      <header className="h-14 md:h-15 px-4 md:px-5 bg-white border-b border-slate-200/90 flex items-center justify-between shrink-0 z-30">
        {/* Left: Leading1 Logo & By SandeshYaar (Linktree) */}
        <div
          className="flex items-center gap-2.5 cursor-pointer select-none group"
          onClick={() => setViewMode('home')}
        >
          <div className="w-8 h-8 rounded-xl overflow-hidden shadow-md shadow-blue-500/20 group-hover:scale-105 transition-transform bg-white border border-slate-200/80 flex items-center justify-center">
            <img src="./logo.png" alt="Leading1" className="w-full h-full object-cover" />
          </div>
          <div>
            <span className="font-extrabold text-slate-900 text-base md:text-lg tracking-tight font-headline block leading-tight">
              Leading1
            </span>
            <p className="text-[10px] md:text-[11px] text-slate-400 font-medium leading-none">
              By{' '}
              <a
                href="https://linktr.ee/sandesh.agrawal"
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="text-blue-600 hover:underline font-semibold"
              >
                SandeshYaar
              </a>
            </p>
          </div>
        </div>

        {/* Center: Blank */}
        <div className="flex-1"></div>

        {/* Right Header: CRM & Settings only */}
        <div className="flex items-center gap-2 md:gap-2.5">
          {/* CRM Button */}
          <button
            onClick={() => setViewMode(viewMode === 'grid' ? 'chat' : 'grid')}
            className={`flex items-center gap-2 px-3 md:px-3.5 py-1.5 rounded-xl border font-bold text-xs shadow-2xs transition-all cursor-pointer ${
              viewMode === 'grid'
                ? 'bg-blue-600 text-white border-blue-600 shadow-blue-500/20'
                : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200/90 hover:border-slate-300'
            }`}
            title="Open Leading1 CRM Pipeline"
          >
            <LayoutGrid size={14} className={viewMode === 'grid' ? 'text-white' : 'text-blue-600'} />
            <span className="hidden sm:inline">CRM</span>
            {allLeads.length > 0 && (
              <span
                className={`px-1.5 py-0.2 rounded-full font-black text-[10px] ${
                  viewMode === 'grid' ? 'bg-blue-700 text-white' : 'bg-blue-50 text-blue-600 border border-blue-100'
                }`}
              >
                {allLeads.length}
              </span>
            )}
          </button>

          {/* Settings Button */}
          <button
            onClick={() => setViewMode(viewMode === 'settings' ? 'chat' : 'settings')}
            className={`flex items-center gap-1.5 px-3 md:px-3.5 py-1.5 rounded-xl border font-bold text-xs shadow-2xs transition-all cursor-pointer ${
              viewMode === 'settings'
                ? 'bg-blue-600 text-white border-blue-600 shadow-blue-500/20'
                : 'border-slate-200/90 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-700'
            }`}
            title="Local API Key Settings"
          >
            <Settings size={14} className={viewMode === 'settings' ? 'text-white' : 'text-slate-600'} />
            <span className="hidden sm:inline">Settings</span>
          </button>
        </div>
      </header>

      {/* Main Workspace Body */}
      <main className="flex-1 p-2.5 sm:p-3 md:p-3.5 bg-slate-100/90 overflow-hidden flex flex-col min-h-0">
        {viewMode === 'settings' ? (
          <SettingsPage onBack={() => setViewMode('chat')} />
        ) : (
        <div className="flex-1 flex flex-col lg:flex-row gap-3 md:gap-3.5 min-h-0 overflow-hidden">
          {/* Left Card: Map Panel */}
          <div
            className={`flex-1 bg-white rounded-2xl md:rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden relative ${
              viewMode === 'grid'
                ? 'hidden'
                : viewMode === 'map'
                ? 'flex flex-col'
                : 'hidden lg:flex lg:flex-col'
            }`}
          >
            <MapPanel
              query={activeMapQuery}
              location={location}
              onBackHome={() => setViewMode('home')}
              onLocationRequest={requestLocation}
            />
          </div>

          {/* Right Card: Find Leads Panel or Fullscreen CRM */}
          <div
            className={`shrink-0 bg-white rounded-2xl md:rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col transition-all duration-300 ${
              viewMode === 'grid'
                ? 'w-full flex-1'
                : viewMode === 'map'
                ? 'hidden lg:flex lg:w-[480px] xl:w-[540px]'
                : 'flex flex-1 lg:flex-none lg:w-[480px] xl:w-[540px]'
            }`}
          >
            {/* Sync Indicator */}
            <div className="h-0.5 w-full bg-slate-100 shrink-0">
              {isSyncing && <div className="h-full bg-blue-600 animate-[loading_1s_ease-in-out_infinite]"></div>}
            </div>

            {viewMode === 'grid' ? (
              <DataGrid
                leads={allLeads}
                onUpdateLead={handleUpdateLead}
                onBatchUpdateLeads={handleBatchUpdateLeads}
                onDeleteLead={handleDeleteLead}
                onClearAll={handleClearAllData}
                setOutreachData={setOutreachData}
                onClose={() => setViewMode('chat')}
                userSession={DEFAULT_SESSION}
                onImportLeads={handleImportLeads}
                onGoHome={() => setViewMode('home')}
              />
            ) : (
              <ChatInterface
                location={location}
                onLocationRequest={requestLocation}
                onMapUpdate={setActiveMapQuery}
                userSession={DEFAULT_SESSION}
                currentUser={DEFAULT_USER}
                onLeadsExtracted={handleLeadsExtracted}
                onToggleGrid={() => setViewMode('grid')}
                onLogout={() => setViewMode('home')}
                onToggleMap={() => setViewMode(viewMode === 'map' ? 'chat' : 'map')}
                onGoHome={() => setViewMode('home')}
              />
            )}
          </div>
        </div>
        )}
      </main>

      {/* Outreach Script/Email Modal */}
      {outreachData && <OutreachModal data={outreachData} onClose={() => setOutreachData(null)} />}

      {/* Location Alerts Overlay */}
      {locationError && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 animate-bounce pointer-events-none">
          <div className="flex items-center gap-3 p-4 bg-red-600/90 backdrop-blur-md border border-white/10 rounded-xl text-white text-xs font-bold uppercase shadow-2xl">
            <ShieldAlert size={18} />
            {locationError}
          </div>
        </div>
      )}
    </div>
  );
};

export default App;

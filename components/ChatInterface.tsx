import React, { useState, useEffect } from 'react';
import { 
  Loader2, 
  Search, 
  LayoutGrid, 
  Check, 
  Globe, 
  CreditCard, 
  Timer, 
  History, 
  Sliders, 
  Star, 
  MessageSquare, 
  Clock, 
  ArrowRight, 
  Utensils, 
  Dumbbell, 
  Scissors, 
  Coffee, 
  Building2, 
  MapPin, 
  ChevronDown, 
  Phone, 
  Mail, 
  Compass,
  RotateCcw,
  Trash2,
  X,
  Stethoscope,
  Scale,
  Car,
  GraduationCap,
  ShoppingBag,
  Mic,
  MicOff,
  Send
} from 'lucide-react';
import { ChatMessage, UserSession, SearchConfig, ScrapedLocation } from '../types';
import { scraperService } from '../services/scraperService';
import { Country, State, City } from 'country-state-city';
import { UserProfile } from '../services/authService';

export interface RecentSweep {
  id: string;
  category: string;
  businessType: string;
  city: string;
  state: string;
  stateCode: string;
  country: string;
  countryCode: string;
  count: number;
  timestamp: number;
}

const BUSINESS_CATEGORIES = [
  'Restaurants & Cafes',
  'Real Estate Agencies',
  'Software & IT Companies',
  'Digital Marketing Agencies',
  'Doctors & Medical Clinics',
  'Dentists & Dental Clinics',
  'Lawyers & Legal Services',
  'Chartered Accountants & Financial Advisors',
  'Gyms & Fitness Centers',
  'Hotels & Resorts',
  'Automobile Dealers & Repair',
  'Interior Designers & Architects',
  'Construction Companies & Contractors',
  'Beauty Salons & Spas',
  'Retail Stores & Supermarkets',
  'Schools & Coaching Institutes',
  'Event Planners & Caterers',
  'Manufacturers & Suppliers',
  'Pharmacies & Chemists',
  'Travel Agencies & Tour Operators',
  'Other (Custom)'
];

const DEFAULT_PRESETS = [
  {
    id: 'restaurants-bangalore',
    title: 'Restaurants',
    location: 'Bangalore, KA',
    city: 'Bengaluru',
    state: 'Karnataka',
    stateCode: 'KA',
    country: 'India',
    countryCode: 'IN',
    category: 'Restaurants & Cafes',
    results: '12.4K results',
    time: '2 hours ago',
    icon: Utensils
  },
  {
    id: 'gyms-mumbai',
    title: 'Gyms',
    location: 'Mumbai, MH',
    city: 'Mumbai',
    state: 'Maharashtra',
    stateCode: 'MH',
    country: 'India',
    countryCode: 'IN',
    category: 'Gyms & Fitness Centers',
    results: '8.1K results',
    time: '5 hours ago',
    icon: Dumbbell
  },
  {
    id: 'salons-delhi',
    title: 'Salons',
    location: 'Delhi, DL',
    city: 'Delhi',
    state: 'Delhi',
    stateCode: 'DL',
    country: 'India',
    countryCode: 'IN',
    category: 'Beauty Salons & Spas',
    results: '6.7K results',
    time: '1 day ago',
    icon: Scissors
  },
  {
    id: 'cafes-hyderabad',
    title: 'Cafes',
    location: 'Hyderabad, TG',
    city: 'Hyderabad',
    state: 'Telangana',
    stateCode: 'TG',
    country: 'India',
    countryCode: 'IN',
    category: 'Restaurants & Cafes',
    results: '4.3K results',
    time: '2 days ago',
    icon: Coffee
  }
];

const FREE_TRIAL_LIMIT = 20;

const getCountryFlag = (code: string) => {
  if (!code || code.length !== 2) return '🌐';
  return code
    .toUpperCase()
    .replace(/./g, char => String.fromCodePoint(127397 + char.charCodeAt(0)));
};

const getCategoryIcon = (category: string = '', businessType: string = '') => {
  const text = `${category} ${businessType}`.toLowerCase();
  if (text.includes('restaurant') || text.includes('food') || text.includes('dining') || text.includes('caterer')) return Utensils;
  if (text.includes('gym') || text.includes('fitness') || text.includes('workout')) return Dumbbell;
  if (text.includes('salon') || text.includes('spa') || text.includes('beauty') || text.includes('hair')) return Scissors;
  if (text.includes('cafe') || text.includes('coffee') || text.includes('bakery')) return Coffee;
  if (text.includes('doctor') || text.includes('clinic') || text.includes('medical') || text.includes('dentist') || text.includes('pharmacy')) return Stethoscope;
  if (text.includes('lawyer') || text.includes('legal') || text.includes('court') || text.includes('accountant')) return Scale;
  if (text.includes('auto') || text.includes('car') || text.includes('repair') || text.includes('dealer')) return Car;
  if (text.includes('school') || text.includes('institute') || text.includes('coaching') || text.includes('education')) return GraduationCap;
  if (text.includes('retail') || text.includes('store') || text.includes('shop') || text.includes('supermarket')) return ShoppingBag;
  if (text.includes('real estate') || text.includes('hotel') || text.includes('resort') || text.includes('property') || text.includes('builder') || text.includes('construction')) return Building2;
  return Search;
};

const formatTimeAgo = (timestamp: number) => {
  if (!timestamp) return 'Recently';
  const diffMs = Date.now() - timestamp;
  const diffSecs = Math.floor(diffMs / 1000);
  if (diffSecs < 60) return 'Just now';
  const diffMins = Math.floor(diffSecs / 60);
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};


interface ChatInterfaceProps {
  location: { latitude: number; longitude: number } | null;
  onLocationRequest: () => void;
  onMapUpdate: (query: string) => void;
  userSession: UserSession;
  currentUser?: UserProfile | null;
  onLeadsExtracted: (leads: ScrapedLocation[]) => void;
  onToggleGrid: () => void;
  onLogout: () => void;
  onToggleMap?: () => void;
  onCheckUpdate?: () => void;
  onOpenDownload?: () => void;
  onOpenAuth?: () => void;
  onOpenPricing?: () => void;
  onOpenProfile?: () => void;
  onGoHome?: () => void;
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({ 
  location, 
  onLocationRequest, 
  onMapUpdate, 
  userSession, 
  currentUser,
  onLeadsExtracted, 
  onToggleGrid, 
  onLogout, 
  onToggleMap, 
  onCheckUpdate,
  onOpenDownload,
  onOpenAuth,
  onOpenPricing,
  onOpenProfile,
  onGoHome
}) => {
  const [messages] = useState<ChatMessage[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [lastScrapedCount, setLastScrapedCount] = useState<number | null>(null);
  
  // Free Trial Quota & State Unlock State
  const [freeLeadsUsed, setFreeLeadsUsed] = useState<number>(() => {
    const saved = localStorage.getItem('leading1_free_leads_count');
    return saved ? parseInt(saved, 10) : (currentUser?.leadsUsed || 0);
  });

  const [unlockedStates, setUnlockedStates] = useState<string[]>(() => {
    const saved = localStorage.getItem('leading1_unlocked_states');
    return saved ? JSON.parse(saved) : (currentUser?.unlockedStates || []);
  });

  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

  // Command Chatbox & Mic State
  const [commandText, setCommandText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [commandFeedback, setCommandFeedback] = useState<string | null>(null);

  const handleToggleMic = () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setCommandFeedback('Voice input is not supported in this browser.');
      setTimeout(() => setCommandFeedback(null), 3000);
      return;
    }

    if (isListening) {
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang = 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
        setCommandFeedback('Listening... speak your command');
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          setCommandText(transcript);
          setCommandFeedback(`Heard: "${transcript}"`);
          setTimeout(() => setCommandFeedback(null), 3000);
        }
      };

      recognition.onerror = () => {
        setIsListening(false);
        setCommandFeedback('Could not capture audio. Please try again.');
        setTimeout(() => setCommandFeedback(null), 3000);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch {
      setIsListening(false);
    }
  };

  const handleCommandSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = commandText.trim();
    if (!raw) return;

    const lower = raw.toLowerCase();

    // Parse optional filters
    if (lower.includes('no website') || lower.includes('without website')) {
      setConfig(prev => ({ ...prev, websiteStatus: 'without_website' }));
    } else if (lower.includes('with website') || lower.includes('has website')) {
      setConfig(prev => ({ ...prev, websiteStatus: 'with_website' }));
    }

    if (lower.includes('with phone') || lower.includes('has phone')) {
      setConfig(prev => ({ ...prev, phoneStatus: 'with_phone' }));
    }

    if (lower.includes('with email') || lower.includes('has email')) {
      setConfig(prev => ({ ...prev, emailStatus: 'with_email' }));
    }

    if (lower.includes('4.5')) setConfig(prev => ({ ...prev, minRating: 4.5 }));
    else if (lower.includes('4+') || lower.includes('4.0')) setConfig(prev => ({ ...prev, minRating: 4.0 }));
    else if (lower.includes('3+') || lower.includes('3.0')) setConfig(prev => ({ ...prev, minRating: 3.0 }));

    if (lower.includes('fast')) setScanDepth('fast');
    else if (lower.includes('deep')) setScanDepth('deep');
    else if (lower.includes('whole')) setScanDepth('whole_area');

    // Parse "<industry> in <city>"
    const inMatch = raw.match(/^(?:find|search|get|show)?\s*(.+?)\s+in\s+([a-zA-Z\s]+?)(?:\s+(?:without|with|no|rating|fast|deep|whole).*)?$/i);
    if (inMatch) {
      const industryParsed = inMatch[1].trim();
      const cityParsed = inMatch[2].trim();
      if (industryParsed) {
        setBusinessType(industryParsed);
        setSelectedCategory(industryParsed);
      }
      if (cityParsed) {
        setIsMultiCity(false);
        setSelectedCity(cityParsed);
        onMapUpdate(`${industryParsed || businessType || 'Businesses'} in ${cityParsed}`);
      }
      setCommandFeedback(`Ready: ${industryParsed} in ${cityParsed}`);
    } else if (lower.includes('crm')) {
      onToggleGrid();
      setCommandFeedback('Opened CRM.');
    } else {
      setBusinessType(raw);
      setSelectedCategory(raw);
      onMapUpdate(selectedCity ? `${raw} in ${selectedCity}` : raw);
      setCommandFeedback(`Set industry to "${raw}"`);
    }

    setCommandText('');
    setTimeout(() => setCommandFeedback(null), 3500);
  };

  // Recent Sweeps History State
  const [recentSweeps, setRecentSweeps] = useState<RecentSweep[]>(() => {
    try {
      const saved = localStorage.getItem('leading1_recent_sweeps');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Search Configuration State
  const [selectedCountry, setSelectedCountry] = useState('India');
  const [selectedState, setSelectedState] = useState('Karnataka');
  const [selectedCity, setSelectedCity] = useState('');
  const [isMultiCity, setIsMultiCity] = useState(false);
  const [selectedCities, setSelectedCities] = useState<string[]>([]);

  // Cascade codes for dynamic select lists
  const [countryCode, setCountryCode] = useState('IN');
  const [stateCode, setStateCode] = useState('KA');

  // Query lists from country-state-city
  const countries = Country.getAllCountries();
  const states = countryCode ? State.getStatesOfCountry(countryCode) : [];
  const cities = (countryCode && stateCode) ? City.getCitiesOfState(countryCode, stateCode) : [];
  
  // Business Type State
  const [selectedCategory, setSelectedCategory] = useState('');
  const [businessType, setBusinessType] = useState('');

  // Scan Depth State (Default: whole_area for full metropolitan capture)
  const [scanDepth, setScanDepth] = useState<'fast' | 'deep' | 'whole_area'>('whole_area');
  const [liveExtractedCount, setLiveExtractedCount] = useState<number>(0);
  
  const [config, setConfig] = useState<SearchConfig>({
    stream: 'general',
    websiteStatus: 'any',
    phoneStatus: 'any',
    emailStatus: 'any',
    socialStatus: 'any',
    reviewCount: 0,
    priceRange: 'any',
    minRating: 0,
    radiusKm: 50
  });

  const [currentStatus, setCurrentStatus] = useState('Initializing Leading1 Engine...');
  const [scanResult, setScanResult] = useState<string | null>(null);
  const [tickCooldown, setTickCooldown] = useState<number>(0);

  const triggerPricing = () => {};

  // Tick Cooldown Timer Effect
  useEffect(() => {
    let timer: any = null;
    if (tickCooldown > 0) {
      timer = setInterval(() => {
        setTickCooldown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [tickCooldown]);

  const isMasterAdmin = currentUser?.role === 'admin';
  const hasGlobalPass = isMasterAdmin || unlockedStates.includes('Global') || unlockedStates.includes('Worldwide') || (currentUser as any)?.passTier === 'international' || (currentUser as any)?.passTier === 'ultimate';
  const hasNationalPass = hasGlobalPass || unlockedStates.includes('All India') || (currentUser as any)?.passTier === 'national';

  const isCountryAllowed = (cCode: string) => {
    if (hasGlobalPass) return true;
    return cCode === 'IN';
  };

  const isStateAllowed = (sCode: string, cCode: string) => {
    if (hasGlobalPass) return true;
    if (hasNationalPass && cCode === 'IN') return true;
    return cCode === 'IN' && sCode === 'KA';
  };

  const isCurrentSelectionUnlocked = isCountryAllowed(countryCode) && isStateAllowed(stateCode, countryCode);
  const isCurrentStateUnlocked = isCurrentSelectionUnlocked;

  const handleStateUnlocked = (unlockedName: string) => {
    const updated = [...new Set([...unlockedStates, unlockedName])];
    setUnlockedStates(updated);
    localStorage.setItem('leading1_unlocked_states', JSON.stringify(updated));
  };

  useEffect(() => {
    if (isMultiCity && selectedCities.length > 0 && businessType) {
      onMapUpdate(`${businessType} in ${selectedCities[0]}, ${selectedState}, ${selectedCountry}`);
    } else if (selectedCity && businessType) {
      onMapUpdate(`${businessType} in ${selectedCity}, ${selectedState}, ${selectedCountry}`);
    }
  }, [selectedCity, selectedCities, isMultiCity, businessType]);

  const resetFilters = () => {
    setConfig({
      stream: 'general',
      websiteStatus: 'any',
      phoneStatus: 'any',
      emailStatus: 'any',
      socialStatus: 'any',
      reviewCount: 0,
      priceRange: 'any',
      minRating: 0,
      radiusKm: 50
    });
    setScanDepth('whole_area');
  };

  const saveRecentSweep = (
    category: string,
    bType: string,
    city: string,
    state: string,
    sCode: string,
    country: string,
    cCode: string,
    count: number
  ) => {
    try {
      const newSweep: RecentSweep = {
        id: `${bType}_${city}_${Date.now()}`,
        category,
        businessType: bType,
        city,
        state,
        stateCode: sCode,
        country,
        countryCode: cCode,
        count,
        timestamp: Date.now()
      };
      const filtered = recentSweeps.filter(
        s => !(s.businessType.toLowerCase() === bType.toLowerCase() && s.city.toLowerCase() === city.toLowerCase())
      );
      const updated = [newSweep, ...filtered].slice(0, 50);
      setRecentSweeps(updated);
      localStorage.setItem('leading1_recent_sweeps', JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to save sweep bookmark', e);
    }
  };

  const handleDeleteSweep = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const updated = recentSweeps.filter(s => s.id !== id);
    setRecentSweeps(updated);
    localStorage.setItem('leading1_recent_sweeps', JSON.stringify(updated));
  };

  const handleClearAllHistory = () => {
    setRecentSweeps([]);
    localStorage.removeItem('leading1_recent_sweeps');
  };

  const handleSelectPreset = (preset: typeof DEFAULT_PRESETS[0]) => {
    setCountryCode(preset.countryCode);
    setSelectedCountry(preset.country);
    setStateCode(preset.stateCode);
    setSelectedState(preset.state);
    setSelectedCity(preset.city);
    setSelectedCategory(preset.category);
    setBusinessType(preset.title);
    onMapUpdate(`${preset.title} in ${preset.city}, ${preset.state}, ${preset.country}`);
  };

  // Combine real sweeps and default presets (up to 4 cards for quick UI grid)
  const displayedCards = React.useMemo(() => {
    const realCards = recentSweeps.map((sweep) => ({
      id: sweep.id,
      title: sweep.businessType,
      location: `${sweep.city}${sweep.stateCode ? `, ${sweep.stateCode}` : sweep.state ? `, ${sweep.state}` : ''}`,
      results: sweep.count > 0 ? `${sweep.count} leads` : 'Searched',
      time: formatTimeAgo(sweep.timestamp),
      icon: getCategoryIcon(sweep.category, sweep.businessType),
      isReal: true,
      sweepData: sweep,
      presetData: undefined as typeof DEFAULT_PRESETS[0] | undefined
    }));

    if (realCards.length < 4) {
      const remainingCount = 4 - realCards.length;
      const fallbackCards = DEFAULT_PRESETS
        .filter(p => !recentSweeps.some(s => 
          s.businessType.toLowerCase() === p.title.toLowerCase() && 
          s.city.toLowerCase() === p.city.toLowerCase()
        ))
        .slice(0, remainingCount)
        .map(p => ({
          id: p.id,
          title: p.title,
          location: p.location,
          results: p.results,
          time: p.time,
          icon: p.icon,
          isReal: false,
          sweepData: undefined as RecentSweep | undefined,
          presetData: p
        }));

      return [...realCards, ...fallbackCards];
    }

    return realCards.slice(0, 4);
  }, [recentSweeps]);

  const handleCardClick = (card: (typeof displayedCards)[0]) => {
    if (card.isReal && card.sweepData) {
      setCountryCode(card.sweepData.countryCode);
      setSelectedCountry(card.sweepData.country);
      setStateCode(card.sweepData.stateCode);
      setSelectedState(card.sweepData.state);
      setSelectedCity(card.sweepData.city);
      if (card.sweepData.category) setSelectedCategory(card.sweepData.category);
      setBusinessType(card.sweepData.businessType);
      onMapUpdate(`${card.sweepData.businessType} in ${card.sweepData.city}, ${card.sweepData.state}, ${card.sweepData.country}`);
    } else if (card.presetData) {
      handleSelectPreset(card.presetData);
    }
  };

  const executeScrape = async () => {
    const targetCities = isMultiCity 
      ? selectedCities.filter(Boolean) 
      : (selectedCity ? [selectedCity] : []);

    if (!businessType || targetCities.length === 0 || isTyping) return;

    onMapUpdate(`${businessType} in ${targetCities[0]}, ${selectedState}`);
    setScanResult(null);
    setLastScrapedCount(null);
    setLiveExtractedCount(0);
    setIsTyping(true);

    try {
      const isFreeTier = !isCurrentStateUnlocked;
      const effectiveScanDepth = isFreeTier ? 'fast' : scanDepth;
      
      let totalExtractedThisRun = 0;
      const allExtractedLeads: ScrapedLocation[] = [];

      for (let cIdx = 0; cIdx < targetCities.length; cIdx++) {
        const city = targetCities[cIdx];
        onMapUpdate(`${businessType} in ${city}, ${selectedState}`);

        // Pacing cooldown between multi-city sweeps to prevent tick rate limiting
        if (cIdx > 0) {
          setCurrentStatus(`Pacing cooldown between cities (850ms)...`);
          await new Promise((r) => setTimeout(r, 850));
        }

        setCurrentStatus(
          targetCities.length > 1
            ? `[City ${cIdx + 1}/${targetCities.length}: ${city}] Sweeping Google Maps (${effectiveScanDepth === 'whole_area' ? 'Whole Area' : effectiveScanDepth === 'deep' ? 'Deep' : 'Fast'})...`
            : `Initiating ${effectiveScanDepth === 'whole_area' ? 'Whole Area Sweep' : effectiveScanDepth === 'deep' ? 'Deep Scan' : 'Fast Scan'} in ${city}...`
        );

        const response = await scraperService.getResponse(
          businessType,
          city,
          selectedState,
          selectedCountry,
          messages,
          location,
          config,
          effectiveScanDepth,
          (statusText, currentCount) => {
            const prefix = targetCities.length > 1 ? `[${cIdx + 1}/${targetCities.length} - ${city}] ` : '';
            setCurrentStatus(`${prefix}${statusText}`);
            setLiveExtractedCount(totalExtractedThisRun + currentCount);
          }
        );

        let scrapedLeads = response.scrapedData || [];
        
        // Strict Free Tier Slicing: Max 10 leads per scan, capped by remaining free trial limit
        if (isFreeTier) {
          const remainingTrial = Math.max(0, FREE_TRIAL_LIMIT - (freeLeadsUsed + totalExtractedThisRun));
          const freeCap = Math.min(10, remainingTrial);
          scrapedLeads = scrapedLeads.slice(0, freeCap);
        }

        const newLeadsCount = scrapedLeads.length;

        if (newLeadsCount > 0) {
          totalExtractedThisRun += newLeadsCount;
          allExtractedLeads.push(...scrapedLeads);
          // Stream new leads directly to CRM live as each city completes!
          onLeadsExtracted(scrapedLeads);
        }

        saveRecentSweep(
          selectedCategory,
          businessType,
          city,
          selectedState,
          stateCode,
          selectedCountry,
          countryCode,
          newLeadsCount
        );

        if (isFreeTier && (freeLeadsUsed + totalExtractedThisRun) >= FREE_TRIAL_LIMIT) {
          break;
        }
      }

      setLastScrapedCount(totalExtractedThisRun);

      if (isFreeTier) {
        const newTotal = freeLeadsUsed + totalExtractedThisRun;
        setFreeLeadsUsed(newTotal);
        localStorage.setItem('leading1_free_leads_count', newTotal.toString());
      }

      if (totalExtractedThisRun > 0) {
        setScanResult(
          targetCities.length > 1
            ? `Multi-City Sweep Complete! Extracted ${totalExtractedThisRun} verified leads across ${targetCities.length} cities.`
            : `Sweep complete! Extracted ${totalExtractedThisRun} verified leads in ${targetCities[0]}.`
        );
      } else {
        setScanResult(`No new business profiles found matching this criteria.`);
      }

      if (allExtractedLeads[0]) {
        onMapUpdate(`${allExtractedLeads[0].name}, ${allExtractedLeads[0].address || ''}`);
      }
    } catch (error) {
      setLastScrapedCount(null);
      const errorMsg = error instanceof Error ? error.message : String(error);
      setScanResult(`Extraction Error: ${errorMsg}`);
    } finally {
      setIsTyping(false);
      setTickCooldown(3);
    }
  };


  return (
    <div className="flex flex-col h-full bg-white overflow-hidden select-none">
      
      {/* Scrollable Content Container */}
      <div className="flex-1 overflow-y-auto px-4 md:px-5 py-3.5 custom-scrollbar space-y-3.5">
        

        {/* Location & Industry 2x2 Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {/* 1. Country */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold text-slate-600">Country</label>
            </div>
            <div className="relative">
              <div className="absolute left-3 top-1/2 -translate-y-1/2 text-sm pointer-events-none">
                {getCountryFlag(countryCode)}
              </div>
              <select 
                value={countryCode}
                onChange={(e) => {
                  const code = e.target.value;
                  setCountryCode(code);
                  const c = Country.getCountryByCode(code);
                  setSelectedCountry(c ? c.name : '');
                  const countryStates = State.getStatesOfCountry(code);
                  if (countryStates.length > 0) {
                    const firstState = countryStates[0];
                    setStateCode(firstState.isoCode);
                    setSelectedState(firstState.name);
                  } else {
                    setStateCode('');
                    setSelectedState('');
                  }
                  setSelectedCity('');
                }}
                className="w-full bg-white border border-slate-200 hover:border-slate-300 text-slate-800 rounded-xl pl-9 pr-8 py-2.5 text-xs outline-none focus:border-blue-500 font-semibold cursor-pointer shadow-2xs transition-all appearance-none"
              >
                {countries.map((c) => (
                  <option key={c.isoCode} value={c.isoCode}>
                    {c.name}
                  </option>
                ))}
              </select>
              <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>

          {/* 2. State / Region */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold text-slate-600">State / Region</label>
            </div>
            <div className="relative">
              <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none">
                <Building2 size={14} />
              </div>
              {states.length > 0 ? (
                <select
                  value={stateCode}
                  onChange={(e) => {
                    const code = e.target.value;
                    setStateCode(code);
                    const s = State.getStateByCodeAndCountry(code, countryCode);
                    setSelectedState(s ? s.name : '');
                    setSelectedCity('');
                    setSelectedCities([]);
                  }}
                  disabled={!countryCode}
                  className="w-full bg-white border border-slate-200 hover:border-slate-300 text-slate-800 rounded-xl pl-9 pr-8 py-2.5 text-xs outline-none focus:border-blue-500 font-semibold cursor-pointer shadow-2xs disabled:opacity-50 transition-all appearance-none"
                >
                  {states.map((s) => (
                    <option key={s.isoCode} value={s.isoCode}>
                      {s.name} {!isStateAllowed(s.isoCode, countryCode) ? '🔒' : ''}
                    </option>
                  ))}
                </select>
              ) : (
                <input 
                  type="text" 
                  placeholder="e.g. Karnataka"
                  value={selectedState}
                  onChange={(e) => {
                    setSelectedState(e.target.value);
                    setSelectedCities([]);
                  }}
                  disabled={!countryCode}
                  className="w-full bg-white border border-slate-200 text-slate-800 rounded-xl pl-9 pr-3 py-2.5 text-xs outline-none focus:border-blue-500 font-semibold shadow-2xs disabled:opacity-50"
                />
              )}
              {states.length > 0 && (
                <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              )}
            </div>
          </div>

          {/* 3. City / Town (with Multi-Select Support) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold text-slate-600">
                {isMultiCity ? `Cities / Towns (${selectedCities.length})` : 'City / Town'}
              </label>
              <button
                type="button"
                onClick={() => {
                  const next = !isMultiCity;
                  setIsMultiCity(next);
                  if (next && selectedCity && !selectedCities.includes(selectedCity)) {
                    setSelectedCities([selectedCity]);
                  }
                }}
                className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md border transition-all cursor-pointer flex items-center gap-1 ${
                  isMultiCity
                    ? 'bg-blue-600 border-blue-600 text-white shadow-2xs'
                    : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-600'
                }`}
                title="Toggle Multi-City Selection to sweep multiple cities at once"
              >
                <span>{isMultiCity ? "✓ Multi-City" : "+ Multi-Select"}</span>
              </button>
            </div>

            {isMultiCity ? (
              <div className="space-y-2">
                {/* Selected Cities Badges / Tags */}
                {selectedCities.length > 0 && (
                  <div className="flex flex-wrap gap-1 p-1.5 bg-slate-50 border border-slate-200/90 rounded-xl max-h-24 overflow-y-auto custom-scrollbar">
                    {selectedCities.map((city) => (
                      <span
                        key={city}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-blue-50 border border-blue-200 text-blue-800 text-[11px] font-bold shadow-2xs"
                      >
                        <span>{city}</span>
                        <button
                          type="button"
                          onClick={() => setSelectedCities((prev) => prev.filter((c) => c !== city))}
                          className="hover:text-rose-600 cursor-pointer p-0.2"
                        >
                          <X size={11} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                {/* Add City Select / Input */}
                <div className="relative">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none">
                    <MapPin size={14} />
                  </div>
                  {cities.length > 0 ? (
                    <select
                      value=""
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val && !selectedCities.includes(val)) {
                          setSelectedCities((prev) => [...prev, val]);
                        }
                      }}
                      disabled={!stateCode}
                      className="w-full bg-white border border-slate-200 hover:border-slate-300 text-slate-800 rounded-xl pl-9 pr-8 py-2.5 text-xs outline-none focus:border-blue-500 font-semibold cursor-pointer shadow-2xs disabled:opacity-50 transition-all appearance-none"
                    >
                      <option value="">+ Add City from {selectedState || 'State'} ({selectedCities.length} selected)...</option>
                      {cities
                        .filter((c) => !selectedCities.includes(c.name))
                        .map((c) => (
                          <option key={c.name} value={c.name}>
                            {c.name}
                          </option>
                        ))}
                    </select>
                  ) : (
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        placeholder="Type city & press Add..."
                        value={selectedCity}
                        onChange={(e) => setSelectedCity(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && selectedCity.trim()) {
                            e.preventDefault();
                            if (!selectedCities.includes(selectedCity.trim())) {
                              setSelectedCities((prev) => [...prev, selectedCity.trim()]);
                              setSelectedCity('');
                            }
                          }
                        }}
                        className="w-full bg-white border border-slate-200 text-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs outline-none focus:border-blue-500 font-semibold shadow-2xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (selectedCity.trim() && !selectedCities.includes(selectedCity.trim())) {
                            setSelectedCities((prev) => [...prev, selectedCity.trim()]);
                            setSelectedCity('');
                          }
                        }}
                        className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shrink-0 cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  )}
                  {cities.length > 0 && (
                    <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  )}
                </div>

                {/* Quick Presets for Multi-City */}
                {cities.length > 0 && (
                  <div className="flex items-center justify-between text-[10px] font-bold px-0.5 pt-0.5">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const top5 = cities.slice(0, 5).map((c) => c.name);
                          setSelectedCities(top5);
                        }}
                        className="text-blue-600 hover:text-blue-800 cursor-pointer underline underline-offset-2"
                      >
                        + Top 5 Cities
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const top10 = cities.slice(0, 10).map((c) => c.name);
                          setSelectedCities(top10);
                        }}
                        className="text-blue-600 hover:text-blue-800 cursor-pointer underline underline-offset-2"
                      >
                        + Top 10 Cities
                      </button>
                    </div>
                    {selectedCities.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedCities([])}
                        className="text-rose-600 hover:text-rose-800 cursor-pointer"
                      >
                        Clear All
                      </button>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none">
                  <MapPin size={14} />
                </div>
                {cities.length > 0 ? (
                  <select
                    value={selectedCity}
                    onChange={(e) => setSelectedCity(e.target.value)}
                    disabled={!stateCode}
                    className="w-full bg-white border border-slate-200 hover:border-slate-300 text-slate-800 rounded-xl pl-9 pr-8 py-2.5 text-xs outline-none focus:border-blue-500 font-semibold cursor-pointer shadow-2xs disabled:opacity-50 transition-all appearance-none"
                  >
                    <option value="">Select City</option>
                    {cities.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input 
                    type="text" 
                    placeholder="e.g. Bangalore"
                    value={selectedCity}
                    onChange={(e) => setSelectedCity(e.target.value)}
                    disabled={!selectedState}
                    className="w-full bg-white border border-slate-200 text-slate-800 rounded-xl pl-9 pr-3 py-2.5 text-xs outline-none focus:border-blue-500 font-semibold shadow-2xs disabled:opacity-50"
                  />
                )}
                {cities.length > 0 && (
                  <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                )}
              </div>
            )}
          </div>

          {/* 4. Industry */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-600">Industry</label>
            <div className="relative">
              <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none">
                <Building2 size={14} />
              </div>
              <select 
                value={selectedCategory}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedCategory(val);
                  setBusinessType(val === 'Other (Custom)' ? '' : val);
                }}
                className="w-full bg-white border border-slate-200 hover:border-slate-300 text-slate-800 rounded-xl pl-9 pr-8 py-2.5 text-xs outline-none focus:border-blue-500 font-semibold cursor-pointer shadow-2xs transition-all appearance-none"
              >
                <option value="">Select Industry</option>
                {BUSINESS_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Custom Industry Input (if 'Other (Custom)' selected) */}
        {selectedCategory === 'Other (Custom)' && (
          <input 
            type="text" 
            placeholder="Type specific industry or category (e.g. Vegan Bakeries)..."
            value={businessType}
            onChange={(e) => setBusinessType(e.target.value)}
            className="w-full bg-white border border-slate-200 text-slate-800 rounded-xl px-3 py-2.5 text-xs outline-none focus:border-blue-500 font-semibold shadow-2xs"
            autoFocus
          />
        )}

        {/* Lead Filters Section */}
        <div className="space-y-3 pt-1">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Sliders size={14} className="text-blue-600" />
              <span className="font-extrabold text-xs text-slate-900">Lead Filters</span>
            </div>
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-bold text-blue-600 hover:text-blue-700 transition-colors cursor-pointer flex items-center gap-1"
            >
              <RotateCcw size={11} />
              <span>Reset All</span>
            </button>
          </div>

          {/* Row 1: Website, Phone, Email */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {/* Website */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1 text-[11px] font-bold text-slate-700">
                <Globe size={13} className="text-blue-600" />
                <span>Website</span>
              </div>
              <div className="flex rounded-xl bg-slate-100 p-0.5 border border-slate-200/80">
                {(['any', 'verified', 'none'] as const).map(status => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setConfig(prev => ({ ...prev, websiteStatus: status }))}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      config.websiteStatus === status
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {status === 'any' ? 'Any' : status === 'verified' ? 'Yes' : 'No'}
                  </button>
                ))}
              </div>
            </div>

            {/* Phone */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1 text-[11px] font-bold text-slate-700">
                <Phone size={13} className="text-blue-600" />
                <span>Phone</span>
              </div>
              <div className="flex rounded-xl bg-slate-100 p-0.5 border border-slate-200/80">
                {(['any', 'verified', 'none'] as const).map(status => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setConfig(prev => ({ ...prev, phoneStatus: status }))}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      config.phoneStatus === status
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {status === 'any' ? 'Any' : status === 'verified' ? 'Yes' : 'No'}
                  </button>
                ))}
              </div>
            </div>

            {/* Email */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1 text-[11px] font-bold text-slate-700">
                <Mail size={13} className="text-blue-600" />
                <span>Email</span>
              </div>
              <div className="flex rounded-xl bg-slate-100 p-0.5 border border-slate-200/80">
                {(['any', 'verified', 'none'] as const).map(status => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setConfig(prev => ({ ...prev, emailStatus: status }))}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      config.emailStatus === status
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {status === 'any' ? 'Any' : status === 'verified' ? 'Yes' : 'No'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Row 2: Rating & Number of Reviews */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-center">
            {/* Rating */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1 text-[11px] font-bold text-slate-700">
                <Star size={13} className="text-amber-500 fill-amber-500" />
                <span>Rating</span>
              </div>
              <div className="flex rounded-xl bg-slate-100 p-0.5 border border-slate-200/80">
                {([0, 3.0, 4.0, 4.5] as const).map(r => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setConfig(prev => ({ ...prev, minRating: r }))}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      (config.minRating || 0) === r
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {r === 0 ? 'Any' : `${r.toFixed(1)}+`}
                  </button>
                ))}
              </div>
            </div>

            {/* Number of Reviews */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1 text-[11px] font-bold text-slate-700">
                <MessageSquare size={13} className="text-blue-600" />
                <span>Number of Reviews</span>
              </div>
              <div className="flex rounded-xl bg-slate-100 p-0.5 border border-slate-200/80">
                {([0, 10, 50, 100] as const).map(cnt => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setConfig(prev => ({ ...prev, reviewCount: cnt }))}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      (config.reviewCount || 0) === cnt
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cnt === 0 ? 'Any' : `${cnt}+`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Row 3: Results Depth */}
          <div className="space-y-1.5 pt-0.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
              <div className="flex items-center gap-1">
                <Sliders size={13} className="text-blue-600" />
                <span>Results Depth</span>
              </div>
              <span className="text-[10px] text-slate-400 font-medium">
                {scanDepth === 'fast' ? 'Quick scan (~25 leads)' : scanDepth === 'deep' ? 'Deep scroll (~60 leads)' : 'Whole metropolitan capture (~120+ leads)'}
              </span>
            </div>
            <div className="flex rounded-xl bg-slate-100 p-0.5 border border-slate-200/80">
              <button
                type="button"
                onClick={() => setScanDepth('fast')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer ${
                  scanDepth === 'fast'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>⚡ Fast (~25)</span>
              </button>

              <button
                type="button"
                onClick={() => setScanDepth('deep')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer ${
                  scanDepth === 'deep'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>🔍 Deep (~60)</span>
              </button>

              <button
                type="button"
                onClick={() => setScanDepth('whole_area')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer ${
                  scanDepth === 'whole_area'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>🌐 Whole Area (~120+)</span>
              </button>
            </div>
          </div>
        </div>


        {/* Primary CTA Button */}
        <button
          onClick={executeScrape}
          disabled={!businessType || (isMultiCity ? selectedCities.length === 0 : !selectedCity) || isTyping || tickCooldown > 0}
          className={`w-full py-3 font-bold text-sm md:text-base rounded-2xl flex items-center justify-center gap-2 transition-all active:scale-[0.99] ${
            isTyping
              ? 'bg-white border-2 border-blue-600 text-blue-600 shadow-sm cursor-wait'
              : 'bg-gradient-to-r from-blue-600 via-blue-500 to-blue-600 hover:from-blue-700 hover:to-blue-700 disabled:opacity-50 text-white shadow-lg shadow-blue-500/25 cursor-pointer'
          }`}
        >
          {isTyping ? (
            <>
              <Loader2 size={17} className="animate-spin text-blue-600 shrink-0" />
              <span className="truncate max-w-[320px]">
                {liveExtractedCount > 0
                  ? `Finding Leads (${liveExtractedCount} found)...`
                  : 'Finding Leads...'}
              </span>
            </>
          ) : tickCooldown > 0 ? (
            <>
              <Timer size={16} className="animate-pulse text-amber-300" />
              <span>Tick Cooldown ({tickCooldown}s)</span>
            </>
          ) : isMultiCity && selectedCities.length > 1 ? (
            <>
              <Search size={16} />
              <span>
                Sweep {selectedCities.length} Cities ({scanDepth === 'whole_area' ? `~${selectedCities.length * 120}` : scanDepth === 'deep' ? `~${selectedCities.length * 60}` : `~${selectedCities.length * 25}`} Leads)
              </span>
              <ArrowRight size={16} />
            </>
          ) : (
            <>
              <Search size={16} />
              <span>Find Leads</span>
              <ArrowRight size={16} />
            </>
          )}
        </button>

        {/* Scan Result Report Box */}
        {!isTyping && scanResult && (
          <div className="bg-white border border-slate-200 p-3.5 rounded-2xl shadow-lg flex flex-col gap-2.5 animate-in fade-in slide-in-from-bottom duration-500">
            <div className="flex items-center gap-2.5">
              <div className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 border ${
                lastScrapedCount && lastScrapedCount > 0 
                  ? 'bg-emerald-50 border-emerald-100 text-emerald-600' 
                  : 'bg-blue-50 border-blue-100 text-blue-600'
              }`}>
                {lastScrapedCount && lastScrapedCount > 0 ? <Check size={15} /> : <Sliders size={14} />}
              </div>
              <div className="space-y-0.5 min-w-0">
                <span className="text-[9px] font-black text-slate-800 uppercase tracking-widest font-headline">Scan Report</span>
                <p className="text-slate-900 text-xs font-bold leading-tight">
                  {lastScrapedCount && lastScrapedCount > 0 ? `${lastScrapedCount} leads found and extracted` : scanResult}
                </p>
              </div>
            </div>
            
            {lastScrapedCount && lastScrapedCount > 0 ? (
              <button 
                onClick={onToggleGrid}
                className="w-full py-2 bg-blue-600 text-white hover:bg-blue-700 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 active:scale-95 shadow-md shadow-blue-600/10 cursor-pointer"
              >
                <LayoutGrid size={13} />
                <span>Open in Leading1 CRM Pipeline</span>
              </button>
            ) : null}
          </div>
        )}

      </div>

      {/* Bottom Command Chatbox with Mic */}
      <div className="shrink-0 border-t border-slate-200/80 bg-slate-50/70 px-4 md:px-5 py-3">
        {commandFeedback && (
          <p className="text-[11px] font-semibold text-blue-600 mb-1.5 truncate">
            {commandFeedback}
          </p>
        )}
        <form onSubmit={handleCommandSubmit} className="flex items-center gap-2">
          <div className="flex-1 flex items-center bg-white border border-slate-200 focus-within:border-blue-500 rounded-2xl px-3 py-2 shadow-2xs transition-all">
            <input
              type="text"
              value={commandText}
              onChange={(e) => setCommandText(e.target.value)}
              placeholder="Command e.g. 'Cafes in Indore without website'"
              className="w-full bg-transparent text-xs font-medium text-slate-800 placeholder:text-slate-400 outline-none"
            />
          </div>

          <button
            type="button"
            onClick={handleToggleMic}
            title={isListening ? 'Stop listening' : 'Speak command'}
            className={`w-9 h-9 rounded-xl flex items-center justify-center border transition-all cursor-pointer shrink-0 ${
              isListening
                ? 'bg-red-500 border-red-500 text-white animate-pulse shadow-sm'
                : 'bg-white border-slate-200 hover:border-blue-400 text-slate-600 hover:text-blue-600'
            }`}
          >
            {isListening ? <MicOff size={15} /> : <Mic size={15} />}
          </button>

          <button
            type="submit"
            disabled={!commandText.trim()}
            title="Send command"
            className="w-9 h-9 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white flex items-center justify-center shadow-sm transition-all cursor-pointer shrink-0"
          >
            <Send size={14} />
          </button>
        </form>
      </div>
    </div>
  );
};

export default ChatInterface;
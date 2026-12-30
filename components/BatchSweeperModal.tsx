import React, { useState, useRef } from 'react';
import { ScrapedLocation, SearchConfig } from '../types';
import { scraperService } from '../services/scraperService';
import { 
  X, Layers, Play, Pause, Square, CheckCircle2, AlertCircle, 
  MapPin, Loader2, Sparkles, Sliders, Database, ArrowRight 
} from 'lucide-react';
import { City } from 'country-state-city';

interface BatchSweeperModalProps {
  isOpen: boolean;
  onClose: () => void;
  country: string;
  countryCode: string;
  state: string;
  stateCode: string;
  initialCategory: string;
  searchConfig: SearchConfig;
  onLeadsExtracted: (leads: ScrapedLocation[]) => void;
  onOpenCRM: () => void;
}

export const BatchSweeperModal: React.FC<BatchSweeperModalProps> = ({
  isOpen,
  onClose,
  country,
  countryCode,
  state,
  stateCode,
  initialCategory,
  searchConfig,
  onLeadsExtracted,
  onOpenCRM
}) => {
  if (!isOpen) return null;

  // Available cities in the selected state
  const stateCities = City.getCitiesOfState(countryCode, stateCode).map(c => c.name);

  // User configured list of cities to sweep
  const [citiesInput, setCitiesInput] = useState(() => {
    return stateCities.slice(0, 6).join(', ');
  });

  const [category, setCategory] = useState(initialCategory || 'Restaurants & Cafes');
  const [limitPerCity, setLimitPerCity] = useState(25);
  const [delaySeconds, setDelaySeconds] = useState(3);

  // Execution states
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [currentCityIndex, setCurrentCityIndex] = useState(0);
  const [logs, setLogs] = useState<string[]>([]);
  const [totalExtracted, setTotalExtracted] = useState(0);
  const [isComplete, setIsComplete] = useState(false);

  const stopRequested = useRef(false);
  const pauseRequested = useRef(false);

  const parsedCities = citiesInput
    .split(/[\n,]+/)
    .map(c => c.trim())
    .filter(c => c.length > 0);

  const addLog = (msg: string) => {
    setLogs(prev => [...prev.slice(-30), `[${new Date().toLocaleTimeString()}] ${msg}`]);
  };

  const runBatchSweep = async () => {
    if (parsedCities.length === 0) {
      alert('Please enter at least one city or area to sweep.');
      return;
    }

    setIsRunning(true);
    setIsPaused(false);
    setIsComplete(false);
    setCurrentCityIndex(0);
    setTotalExtracted(0);
    setLogs([]);
    stopRequested.current = false;
    pauseRequested.current = false;

    addLog(`Initiating autonomous sweep across ${parsedCities.length} locations...`);

    let accumulatedTotal = 0;

    for (let i = 0; i < parsedCities.length; i++) {
      if (stopRequested.current) {
        addLog('Autonomous batch sweep stopped by user.');
        break;
      }

      while (pauseRequested.current) {
        await new Promise(r => setTimeout(r, 500));
        if (stopRequested.current) break;
      }
      if (stopRequested.current) break;

      const cityName = parsedCities[i];
      setCurrentCityIndex(i);
      addLog(`[${i + 1}/${parsedCities.length}] Scraping ${category} in ${cityName}, ${state}...`);

      try {
        const result = await scraperService.scrape(
          category,
          cityName,
          state,
          country,
          limitPerCity,
          searchConfig
        );

        if (result.locations && result.locations.length > 0) {
          accumulatedTotal += result.locations.length;
          setTotalExtracted(accumulatedTotal);
          onLeadsExtracted(result.locations);
          addLog(`✓ ${cityName}: Extracted ${result.locations.length} verified leads.`);
        } else {
          addLog(`⚠ ${cityName}: No active listings found.`);
        }
      } catch (err: any) {
        addLog(`✕ Error in ${cityName}: ${err?.message || 'Network timeout'}`);
      }

      // Inter-city safety sleep to prevent rate limiting
      if (i < parsedCities.length - 1 && !stopRequested.current) {
        addLog(`Cooling down for ${delaySeconds}s before next sweep...`);
        await new Promise(r => setTimeout(r, delaySeconds * 1000));
      }
    }

    setIsRunning(false);
    setIsComplete(true);
    addLog(`🎉 Batch sweep complete! Total ${accumulatedTotal} leads extracted and saved to CRM.`);
  };

  const handleStop = () => {
    stopRequested.current = true;
    setIsRunning(false);
    setIsPaused(false);
  };

  const handleTogglePause = () => {
    pauseRequested.current = !pauseRequested.current;
    setIsPaused(pauseRequested.current);
    addLog(pauseRequested.current ? 'Batch sweep paused.' : 'Resuming batch sweep...');
  };

  const progressPercent = parsedCities.length > 0 
    ? Math.round(((currentCityIndex + (isComplete ? 1 : 0)) / parsedCities.length) * 100) 
    : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in select-none">
      <div className="bg-white rounded-3xl max-w-2xl w-full border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden animate-in zoom-in-95">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/90">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
              <Layers size={20} />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900 font-headline">Multi-City Autonomous Sweeper</h2>
              <p className="text-xs text-slate-500">Queue up multiple regions & scrape high volumes automatically</p>
            </div>
          </div>

          <button 
            onClick={onClose}
            disabled={isRunning}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors disabled:opacity-40"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs custom-scrollbar">
          
          {/* Target Region Header */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MapPin size={15} className="text-blue-600" />
              <span className="font-bold text-slate-800">Target Region:</span>
              <span className="text-slate-600 font-semibold">{state}, {country}</span>
            </div>
            <span className="text-[10px] font-bold text-slate-400 uppercase">
              {parsedCities.length} Locations Queued
            </span>
          </div>

          {/* Cities Queue Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="font-bold text-slate-800">
                Cities / Areas to Sweep (Comma or Line Separated)
              </label>
              {stateCities.length > 0 && !isRunning && (
                <button
                  type="button"
                  onClick={() => setCitiesInput(stateCities.slice(0, 10).join(', '))}
                  className="text-[10px] text-blue-600 font-bold hover:underline cursor-pointer"
                >
                  Load Top 10 Cities in {state}
                </button>
              )}
            </div>
            <textarea
              value={citiesInput}
              disabled={isRunning}
              onChange={(e) => setCitiesInput(e.target.value)}
              placeholder="e.g. Indiranagar, Koramangala, Whitefield, HSR Layout, Jayanagar..."
              rows={3}
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl font-mono text-xs text-slate-800 outline-none focus:border-blue-500 disabled:opacity-70 leading-relaxed"
            />
          </div>

          {/* Category & Limits Config */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-[11px] font-bold text-slate-700 mb-1 block">Niche / Category</label>
              <input 
                type="text" 
                value={category} 
                disabled={isRunning}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500 disabled:opacity-70"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-700 mb-1 block">Leads Per City</label>
              <select
                value={limitPerCity}
                disabled={isRunning}
                onChange={(e) => setLimitPerCity(Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500 disabled:opacity-70 cursor-pointer"
              >
                <option value={10}>10 Leads (Fastest)</option>
                <option value={25}>25 Leads (Balanced)</option>
                <option value={50}>50 Leads (Deep Extraction)</option>
                <option value={100}>100 Leads (Maximum Volume)</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-700 mb-1 block">Inter-Sweep Cooldown</label>
              <select
                value={delaySeconds}
                disabled={isRunning}
                onChange={(e) => setDelaySeconds(Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500 disabled:opacity-70 cursor-pointer"
              >
                <option value={1}>1 Second (Turbo)</option>
                <option value={3}>3 Seconds (Recommended)</option>
                <option value={6}>6 Seconds (Gentle / Safe)</option>
              </select>
            </div>
          </div>

          {/* Live Progress Bar & Stats */}
          {isRunning || isComplete ? (
            <div className="space-y-2 p-4 bg-slate-50 border border-slate-200 rounded-2xl animate-in fade-in">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-800">
                  {isComplete ? '🎉 Sweep Completed' : isPaused ? '⏸ Paused' : `Processing ${parsedCities[currentCityIndex]} (${currentCityIndex + 1}/${parsedCities.length})`}
                </span>
                <span className="font-mono font-bold text-blue-600">
                  {totalExtracted} Leads Discovered
                </span>
              </div>

              <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                <div 
                  className={`h-full transition-all duration-300 ${isComplete ? 'bg-emerald-500' : 'bg-blue-600'}`}
                  style={{ width: `${Math.max(5, progressPercent)}%` }}
                ></div>
              </div>
            </div>
          ) : null}

          {/* Live Logs Terminal */}
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Sweep Activity Terminal</span>
            <div className="p-3.5 bg-slate-900 text-slate-300 rounded-2xl font-mono text-[11px] h-36 overflow-y-auto custom-scrollbar space-y-1">
              {logs.length === 0 ? (
                <div className="text-slate-500 italic">Queue ready. Click "Start Autonomous Batch Sweep" to begin.</div>
              ) : (
                logs.map((log, i) => (
                  <div key={i} className="leading-tight">{log}</div>
                ))
              )}
            </div>
          </div>

        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-150 bg-slate-50 flex items-center justify-between gap-3">
          {isComplete ? (
            <>
              <span className="text-xs font-bold text-emerald-600 flex items-center gap-1.5">
                <CheckCircle2 size={16} />
                <span>{totalExtracted} Leads Successfully Added to CRM</span>
              </span>
              <button
                onClick={() => { onClose(); onOpenCRM(); }}
                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs transition-all flex items-center gap-2 cursor-pointer shadow-md shadow-blue-600/20"
              >
                <span>Open in Leading1 CRM</span>
                <ArrowRight size={14} />
              </button>
            </>
          ) : isRunning ? (
            <div className="flex items-center gap-3 w-full justify-between">
              <div className="flex items-center gap-2">
                <Loader2 size={16} className="animate-spin text-blue-600" />
                <span className="text-xs font-bold text-slate-700">Autonomous sweeping active...</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleTogglePause}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  {isPaused ? <Play size={14} /> : <Pause size={14} />}
                  <span>{isPaused ? 'Resume' : 'Pause'}</span>
                </button>

                <button
                  onClick={handleStop}
                  className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Square size={13} />
                  <span>Stop</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between w-full">
              <span className="text-xs text-slate-500 font-medium">
                Estimated yield: ~{parsedCities.length * limitPerCity} potential business leads
              </span>

              <button
                onClick={runBatchSweep}
                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs transition-all flex items-center gap-2 cursor-pointer shadow-md shadow-blue-600/20 active:scale-95"
              >
                <Play size={14} className="fill-current" />
                <span>Start Autonomous Batch Sweep</span>
              </button>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

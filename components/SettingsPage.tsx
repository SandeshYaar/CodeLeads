import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Key,
  Eye,
  EyeOff,
  Save,
  Trash2,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  Cpu,
  MapPin,
  Webhook,
  FileText,
  GitBranch,
  ExternalLink,
  Heart,
  Youtube,
  Rocket
} from 'lucide-react';

export interface LocalApiKeys {
  geminiApiKey: string;
  groqApiKey: string;
  googleMapsApiKey: string;
  customApiKey: string;
}

const STORAGE_KEY = 'leading1_local_api_keys';
const GITHUB_URL = 'https://github.com/SandeshYaar/Leading1';
const LINKTREE_URL = 'https://linktr.ee/sandesh.agrawal';
const YOUTUBE_URL = 'https://www.youtube.com/@SandeshYaar';

const EMPTY_KEYS: LocalApiKeys = {
  geminiApiKey: '',
  groqApiKey: '',
  googleMapsApiKey: '',
  customApiKey: ''
};

export function getLocalApiKeys(): LocalApiKeys {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_KEYS;
    return { ...EMPTY_KEYS, ...JSON.parse(raw) };
  } catch {
    return EMPTY_KEYS;
  }
}

interface SettingsPageProps {
  onBack: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({ onBack }) => {
  const [keys, setKeys] = useState<LocalApiKeys>(EMPTY_KEYS);
  const [visible, setVisible] = useState<Record<keyof LocalApiKeys, boolean>>({
    geminiApiKey: false,
    groqApiKey: false,
    googleMapsApiKey: false,
    customApiKey: false
  });
  const [savedToast, setSavedToast] = useState<string | null>(null);

  useEffect(() => {
    setKeys(getLocalApiKeys());
  }, []);

  const showToast = (msg: string) => {
    setSavedToast(msg);
    setTimeout(() => setSavedToast(null), 2500);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(keys));
    showToast('API keys saved locally on this device.');
  };

  const handleClear = () => {
    setKeys(EMPTY_KEYS);
    localStorage.removeItem(STORAGE_KEY);
    showToast('All local API keys cleared.');
  };

  const toggleVisibility = (field: keyof LocalApiKeys) => {
    setVisible((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const configuredCount = Object.values(keys).filter((v) => v.trim().length > 0).length;

  const fields: Array<{
    key: keyof LocalApiKeys;
    label: string;
    description: string;
    placeholder: string;
    icon: React.ReactNode;
  }> = [
    {
      key: 'geminiApiKey',
      label: 'Google Gemini API Key',
      description: 'Used for AI-powered lead enrichment and outreach generation.',
      placeholder: 'AIza...',
      icon: <Sparkles size={15} className="text-blue-600" />
    },
    {
      key: 'groqApiKey',
      label: 'Groq API Key',
      description: 'Fast LLM inference for structuring and cleaning scraped lead data.',
      placeholder: 'gsk_...',
      icon: <Cpu size={15} className="text-blue-600" />
    },
    {
      key: 'googleMapsApiKey',
      label: 'Google Maps API Key',
      description: 'Optional Maps Places key for extended location metadata.',
      placeholder: 'AIza...',
      icon: <MapPin size={15} className="text-blue-600" />
    },
    {
      key: 'customApiKey',
      label: 'Custom / Outreach API Key',
      description: 'Optional key for custom webhooks or third-party CRM sync.',
      placeholder: 'Optional key...',
      icon: <Webhook size={15} className="text-blue-600" />
    }
  ];

  return (
    <div className="flex-1 flex flex-col lg:flex-row gap-3 md:gap-3.5 min-h-0 overflow-hidden">
      {/* LEFT HALF: Local API Keys + Terms of Free Use + Open Source Contribution & YouTube */}
      <div className="flex-1 bg-white rounded-2xl md:rounded-3xl border border-slate-200/80 shadow-sm overflow-y-auto custom-scrollbar flex flex-col">
        <div className="p-5 sm:p-6 md:p-7 space-y-6 flex-1">
          {/* Top Title Row */}
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0">
                <Key size={18} className="text-blue-600" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
                    Settings &amp; Local API Keys
                  </h1>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
                    <ShieldCheck size={11} />
                    Local Only
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  All keys are stored strictly in <code className="text-slate-700 font-semibold">localStorage</code> on your device—never uploaded to any server.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs transition-all cursor-pointer shrink-0"
            >
              <ArrowLeft size={13} />
              <span>Back to Map</span>
            </button>
          </div>

          {/* API Keys Form */}
          <form onSubmit={handleSave} className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                API Configuration ({configuredCount} / {fields.length} configured)
              </h2>
              <span className="text-[11px] font-mono text-slate-400">
                leading1_local_api_keys
              </span>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-3.5">
              {fields.map(({ key, label, description, placeholder, icon }) => {
                const isSet = keys[key].trim().length > 0;
                return (
                  <div
                    key={key}
                    className="p-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/60 hover:bg-white transition-colors space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {icon}
                        <label className="text-xs font-bold text-slate-800 truncate">
                          {label}
                        </label>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${
                          isSet
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-white text-slate-400 border-slate-200'
                        }`}
                      >
                        {isSet ? 'Saved' : 'Optional'}
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-500 leading-snug">{description}</p>

                    <div className="relative">
                      <input
                        type={visible[key] ? 'text' : 'password'}
                        value={keys[key]}
                        onChange={(e) => setKeys((prev) => ({ ...prev, [key]: e.target.value }))}
                        placeholder={placeholder}
                        autoComplete="off"
                        className="w-full bg-white border border-slate-200 focus:border-blue-500 rounded-xl pl-3 pr-9 py-2 text-xs font-mono text-slate-800 outline-none transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => toggleVisibility(key)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                        aria-label={visible[key] ? 'Hide key' : 'Show key'}
                      >
                        {visible[key] ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={handleClear}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:border-red-200 hover:bg-red-50 text-slate-600 hover:text-red-600 text-xs font-bold transition-all cursor-pointer"
              >
                <Trash2 size={13} />
                <span>Clear All</span>
              </button>

              <button
                type="submit"
                className="flex items-center gap-2 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-600/20 transition-all cursor-pointer"
              >
                <Save size={13} />
                <span>Save Locally</span>
              </button>
            </div>

            {savedToast && (
              <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                <CheckCircle2 size={15} />
                <span>{savedToast}</span>
              </div>
            )}
          </form>

          {/* Terms & Conditions of Free Use */}
          <div className="border-t border-slate-100 pt-5 space-y-2.5">
            <div className="flex items-center gap-2 text-slate-800">
              <FileText size={15} className="text-blue-600" />
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                Terms &amp; Conditions of Free Use
              </h2>
            </div>
            <ul className="space-y-1.5 text-xs text-slate-600 leading-relaxed list-disc pl-5">
              <li>
                <strong>100% Free &amp; Open Source (MIT License):</strong> You are free to use, modify, share, and self-host Leading1 for personal or commercial projects at zero cost.
              </li>
              <li>
                <strong>Local-First Privacy:</strong> All leads, CRM records, and optional API keys stay on your device. No accounts, tracking servers, or hidden fees.
              </li>
              <li>
                <strong>Responsible Outreach:</strong> You are solely responsible for how you collect, store, and contact publicly listed businesses in accordance with local laws and platform policies.
              </li>
              <li>
                <strong>No Warranty:</strong> This software is provided &ldquo;as is&rdquo; without warranty of any kind.
              </li>
            </ul>
          </div>

          {/* Bottom Open-Source Contribution & YouTube Banner */}
          <div className="border-t border-slate-100 pt-5 space-y-3">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                  <GitBranch size={14} className="text-blue-600" />
                  <span>Open to Contributions</span>
                </div>
                <p className="text-xs text-slate-600 leading-snug">
                  If you find anything worth working on in this whole project, please feel free to help — we are open to contributions!
                </p>
              </div>
              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all shrink-0"
              >
                <span>Contribute on GitHub</span>
                <ExternalLink size={12} />
              </a>
            </div>

            <div className="p-4 rounded-2xl bg-red-50/70 border border-red-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-red-700">
                  <Youtube size={15} className="text-red-600" />
                  <span>Want More Free Business Tools?</span>
                </div>
                <p className="text-xs text-slate-700 leading-snug">
                  For more easy money earning tricks and free tutorials, follow me on YouTube!
                </p>
              </div>
              <a
                href={YOUTUBE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-sm transition-all shrink-0"
              >
                <Youtube size={14} />
                <span>Follow on YouTube</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT HALF: SandeshYaar Branding & Mission */}
      <div className="w-full lg:w-[440px] xl:w-[500px] shrink-0 bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 text-white rounded-2xl md:rounded-3xl shadow-sm overflow-hidden flex flex-col justify-between p-7 sm:p-9 relative">
        {/* Soft Ambient Circles */}
        <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-16 w-64 h-64 rounded-full bg-indigo-400/20 blur-2xl pointer-events-none" />

        {/* Brand Header */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-white p-1.5 shadow-lg overflow-hidden shrink-0">
            <img src="./logo.png" alt="Leading1" className="w-full h-full object-cover rounded-xl" />
          </div>
          <div>
            <span className="text-2xl font-black tracking-tight block leading-none">
              SandeshYaar
            </span>
            <span className="text-xs font-semibold text-blue-100 mt-1 block">
              Creator of Leading1
            </span>
          </div>
        </div>

        {/* Mission Story */}
        <div className="relative z-10 my-8 space-y-5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-xs font-bold text-white">
            <Rocket size={13} />
            <span>Why I Made This</span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-black leading-tight tracking-tight">
            Built to help young entrepreneurs start their business from home — for free.
          </h2>

          <p className="text-sm text-blue-100 leading-relaxed font-medium">
            Starting out shouldn&apos;t require expensive monthly subscriptions just to find your first clients. I built Leading1 and open-sourced it so anyone with a laptop and internet can find real local businesses, pitch their services, and start earning from home with zero upfront cost.
          </p>

          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <div className="bg-white/10 border border-white/15 rounded-xl px-3 py-2.5">
              <span className="text-xs font-extrabold block">100% Free</span>
              <span className="text-[11px] text-blue-100">No passes or paywalls</span>
            </div>
            <div className="bg-white/10 border border-white/15 rounded-xl px-3 py-2.5">
              <span className="text-xs font-extrabold block">Open Source</span>
              <span className="text-[11px] text-blue-100">MIT Licensed on GitHub</span>
            </div>
            <div className="bg-white/10 border border-white/15 rounded-xl px-3 py-2.5">
              <span className="text-xs font-extrabold block">Zero Accounts</span>
              <span className="text-[11px] text-blue-100">No sign-up needed</span>
            </div>
            <div className="bg-white/10 border border-white/15 rounded-xl px-3 py-2.5">
              <span className="text-xs font-extrabold block">Local First</span>
              <span className="text-[11px] text-blue-100">Your data stays yours</span>
            </div>
          </div>
        </div>

        {/* Social Links */}
        <div className="relative z-10 space-y-2.5">
          <div className="flex items-center gap-2">
            <a
              href={YOUTUBE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-white text-blue-700 hover:bg-blue-50 text-xs font-extrabold shadow-md transition-all"
            >
              <Youtube size={15} className="text-red-600" />
              <span>YouTube</span>
            </a>
            <a
              href={LINKTREE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-bold transition-all"
            >
              <span>All Links</span>
              <ExternalLink size={13} />
            </a>
          </div>
          <p className="text-[11px] text-blue-200 flex items-center justify-center gap-1 pt-1">
            <span>Made with</span>
            <Heart size={11} className="fill-rose-300 text-rose-300" />
            <span>by SandeshYaar</span>
          </p>
        </div>
      </div>
    </div>
  );
};

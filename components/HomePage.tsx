import React from 'react';
import { ArrowRight, MapPin, Phone, SlidersHorizontal, FileSpreadsheet } from 'lucide-react';
import { UserProfile } from '../services/authService';

interface HomePageProps {
  currentUser?: UserProfile | null;
  onLoginSuccess?: (user: UserProfile) => void;
  onLaunchApp: () => void;
  onOpenDownload?: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onLaunchApp }) => {
  return (
    <div className="min-h-screen w-full bg-[#f8fafc] text-slate-900 flex flex-col lg:flex-row relative overflow-hidden font-sans select-none">
      {/* Subtle Ambient Background */}
      <div
        className="absolute inset-0 pointer-events-none opacity-70"
        style={{
          background:
            'radial-gradient(circle at 12% 20%, rgba(37, 99, 235, 0.08) 0%, transparent 45%), radial-gradient(circle at 80% 80%, rgba(37, 99, 235, 0.06) 0%, transparent 50%)'
        }}
      />

      {/* Left Panel: Brand + Simple Tool Description */}
      <div className="flex-1 flex flex-col justify-between p-8 sm:p-12 lg:p-16 relative z-10">
        {/* Top Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl overflow-hidden shadow-md shadow-blue-600/20 bg-white border border-slate-200/80 flex items-center justify-center">
            <img
              src="./logo.png"
              alt="Leading1"
              className="w-full h-full object-cover"
            />
          </div>
          <span className="text-xl font-extrabold tracking-tight text-slate-900">
            Leading1
          </span>
        </div>

        {/* Center Simple Explanation */}
        <div className="max-w-lg my-12 lg:my-0">
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-slate-900 leading-[1.1] mb-5">
            Find Business Leads{' '}
            <span className="text-blue-600">from Google Maps.</span>
          </h1>
          <p className="text-base sm:text-lg text-slate-600 leading-relaxed font-medium mb-7">
            Pick any city and business type to collect names, phone numbers,
            websites, and ratings in seconds. Manage them in the built-in CRM
            and export to CSV or PDF anytime.
          </p>

          <ul className="space-y-3">
            <li className="flex items-start gap-3 text-sm text-slate-700 font-medium">
              <span className="w-6 h-6 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 mt-0.5">
                <MapPin size={14} />
              </span>
              <span>Search any country, state, or multiple cities at once.</span>
            </li>
            <li className="flex items-start gap-3 text-sm text-slate-700 font-medium">
              <span className="w-6 h-6 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 mt-0.5">
                <Phone size={14} />
              </span>
              <span>Collect verified phone numbers, websites, ratings, and reviews.</span>
            </li>
            <li className="flex items-start gap-3 text-sm text-slate-700 font-medium">
              <span className="w-6 h-6 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 mt-0.5">
                <SlidersHorizontal size={14} />
              </span>
              <span>Filter leads by website, phone, email, or minimum rating.</span>
            </li>
            <li className="flex items-start gap-3 text-sm text-slate-700 font-medium">
              <span className="w-6 h-6 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 mt-0.5">
                <FileSpreadsheet size={14} />
              </span>
              <span>Save leads in the built-in CRM and export to CSV or PDF.</span>
            </li>
          </ul>
        </div>

        {/* Subtle Footer */}
        <div className="text-xs font-semibold text-slate-400">
          Open-source Google Maps Lead Scraper &amp; CRM
        </div>
      </div>

      {/* Right Panel: Simple Heading + Start Button */}
      <div className="w-full lg:w-[460px] xl:w-[500px] bg-white border-t lg:border-t-0 lg:border-l border-slate-200/80 shadow-xl shadow-slate-200/40 flex flex-col items-center justify-center p-8 sm:p-12 relative z-10">
        <div className="w-full max-w-sm text-center space-y-6">
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Leading1 by{' '}
            <a
              href="https://linktr.ee/sandesh.agrawal"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:underline"
            >
              SandeshYaar
            </a>
          </h2>

          <button
            onClick={onLaunchApp}
            className="w-full py-4 px-6 bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-bold text-base rounded-2xl shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2.5 transition-all cursor-pointer"
          >
            <span>Start Finding your Leads</span>
            <ArrowRight size={18} />
          </button>
        </div>
      </div>
    </div>
  );
};

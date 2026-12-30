import React, { useState } from 'react';
import { ScrapedLocation } from '../types';
import { auditReportService, AgencyInfo } from '../services/auditReportService';
import { X, Download, FileText, Check, Copy, Sparkles, Building2, Phone, Mail, Globe, ShieldCheck, Star } from 'lucide-react';
import { getSmartGreeting } from '../utils/outreachTemplates';

interface AuditPdfModalProps {
  lead: ScrapedLocation | null;
  isOpen: boolean;
  onClose: () => void;
  defaultAgencyName?: string;
}

export const AuditPdfModal: React.FC<AuditPdfModalProps> = ({
  lead,
  isOpen,
  onClose,
  defaultAgencyName = 'GrowthScale Agency'
}) => {
  if (!isOpen || !lead) return null;

  const [agency, setAgency] = useState<AgencyInfo>({
    name: defaultAgencyName,
    phone: '+91 98450 12345',
    email: 'contact@growthscale.agency',
    website: 'https://growthscale.agency'
  });

  const [copiedPitch, setCopiedPitch] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const { score, grade } = auditReportService.calculateScore(lead);
  const revCount = parseInt(lead.reviewCount || '0', 10);
  const hasSite = Boolean(lead.website && lead.website.trim().length > 3);

  const handleDownload = () => {
    setDownloading(true);
    try {
      auditReportService.downloadPdf(lead, agency);
    } finally {
      setTimeout(() => setDownloading(false), 800);
    }
  };

  const handleCopyPitch = () => {
    const greeting = getSmartGreeting(lead.name);
    const pitch = `${greeting},

I ran a quick digital visibility & Google Maps audit on ${lead.name} today and noticed a few immediate growth opportunities:

• Health Score: ${score}/100 (${grade})
• Google Reviews: ${lead.rating || '4.5'}★ (${revCount} reviews)
• Website & Direct Booking: ${hasSite ? 'Active but missing instant chat funnel' : 'NO official website detected — currently losing local searchers to competitors'}

I've attached a complimentary 1-Page Executive Audit PDF summarizing how you can easily outrank local competitors and double client inquiries.

I am an independent freelance web designer. You can check out a live demo theme with a customer digital QR code here: https://codehtml.in/themes/tinkus-cafe/
It's only $99 (lifetime, zero monthly fees) with $0 advance payment — you only pay once the work is 100% completed and approved by you!

Would you be open to a quick 5-minute chat this week to walk through the preview?

Best regards,
${agency.name || 'Freelance Web Designer'}
Demo: https://codehtml.in/themes/tinkus-cafe/
Phone: ${agency.phone || ''}`;

    navigator.clipboard.writeText(pitch);
    setCopiedPitch(true);
    setTimeout(() => setCopiedPitch(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in select-none">
      <div className="bg-white rounded-3xl max-w-2xl w-full border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden animate-in zoom-in-95">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
              <FileText size={20} />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900 font-headline">1-Click Client Audit PDF Generator</h2>
              <p className="text-xs text-slate-500">Executive 1-Page Business Health Report for {lead.name}</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs custom-scrollbar">
          
          {/* Target Lead Snapshot Card */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-black text-slate-900 truncate">{lead.name}</h3>
                <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded-md font-bold text-[10px] uppercase">
                  {lead.category || 'Local Business'}
                </span>
              </div>
              <p className="text-slate-500 truncate text-[11px]">{lead.address || 'Local Territory'}</p>
              <div className="flex items-center gap-3 text-slate-600 pt-1 font-semibold text-[11px]">
                <span className="flex items-center gap-1">
                  <Star size={12} className="text-amber-500 fill-amber-500" />
                  {lead.rating || '4.5'} ({revCount} reviews)
                </span>
                <span>•</span>
                <span>{hasSite ? lead.website : 'No Website'}</span>
              </div>
            </div>

            {/* Health Score Badge */}
            <div className="text-center bg-white border border-slate-200 rounded-2xl p-3 shrink-0 shadow-xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Health Score</span>
              <span className={`text-2xl font-black font-mono ${score >= 80 ? 'text-emerald-600' : score >= 50 ? 'text-amber-600' : 'text-rose-600'}`}>
                {score}/100
              </span>
              <span className="text-[9px] font-bold text-slate-500 block max-w-[100px] truncate">{grade}</span>
            </div>
          </div>

          {/* Agency Whitelabel Customization */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="font-bold text-slate-900 flex items-center gap-1.5">
                <Building2 size={14} className="text-blue-600" />
                <span>Whitelabel Agency Branding (Included on PDF)</span>
              </label>
              <span className="text-[10px] text-slate-400">Editable for every client</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-600 mb-1 block">Agency Name</label>
                <input 
                  type="text" 
                  value={agency.name} 
                  onChange={(e) => setAgency({ ...agency, name: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-600 mb-1 block">Agency Phone</label>
                <input 
                  type="text" 
                  value={agency.phone || ''} 
                  onChange={(e) => setAgency({ ...agency, phone: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-600 mb-1 block">Agency Email</label>
                <input 
                  type="email" 
                  value={agency.email || ''} 
                  onChange={(e) => setAgency({ ...agency, email: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-600 mb-1 block">Agency Website</label>
                <input 
                  type="text" 
                  value={agency.website || ''} 
                  onChange={(e) => setAgency({ ...agency, website: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Audit Highlights Preview */}
          <div className="p-4 bg-slate-900 text-slate-100 rounded-2xl space-y-2.5">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">PDF Report Highlights</span>
            <ul className="space-y-1.5 text-[11px] text-slate-300">
              <li className="flex items-center gap-2">
                <Check size={13} className="text-emerald-400 shrink-0" />
                <span><strong>Google Maps Health:</strong> Rating, reviews, and competitive local pack positioning.</span>
              </li>
              <li className="flex items-center gap-2">
                <Check size={13} className="text-emerald-400 shrink-0" />
                <span><strong>Opportunity Analysis:</strong> {hasSite ? 'Mobile & WhatsApp booking funnel recommendations' : 'Urgent: Missing website causing lead bounce to competitors'}.</span>
              </li>
              <li className="flex items-center gap-2">
                <Check size={13} className="text-emerald-400 shrink-0" />
                <span><strong>30-Day Growth Roadmap:</strong> Concrete 3-phase execution timeline with your agency call to action.</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-150 bg-slate-50 flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            onClick={handleCopyPitch}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs"
          >
            {copiedPitch ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
            <span>{copiedPitch ? 'Copied Pitch to Clipboard!' : 'Copy Outreach Pitch Text'}</span>
          </button>

          <button
            onClick={handleDownload}
            disabled={downloading}
            className="w-full sm:w-auto px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-blue-600/20 active:scale-95 disabled:opacity-75"
          >
            <Download size={14} />
            <span>{downloading ? 'Generating PDF...' : 'Download Client Audit PDF'}</span>
          </button>
        </div>

      </div>
    </div>
  );
};

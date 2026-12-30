import React, { useState } from 'react';
import { ScrapedLocation, LeadStatus } from '../types';
import { 
  X, Star, Phone, Mail, Globe, MapPin, Copy, ExternalLink, 
  ShieldCheck, Zap, MessageSquare, FileText, PhoneCall, Check, 
  Instagram, Linkedin, Facebook, Twitter, CheckCircle2
} from 'lucide-react';

interface LeadDrawerProps {
  lead: ScrapedLocation | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdateLead: (id: string, updates: Partial<ScrapedLocation>) => void;
  onGenerateOutreach: (lead: ScrapedLocation, type: 'email' | 'script') => void;
  onWhatsAppClick: (lead: ScrapedLocation) => void;
}

export const LeadDrawer: React.FC<LeadDrawerProps> = ({
  lead,
  isOpen,
  onClose,
  onUpdateLead,
  onGenerateOutreach,
  onWhatsAppClick
}) => {
  if (!isOpen || !lead) return null;

  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [localNotes, setLocalNotes] = useState(lead.notes || '');

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleNotesBlur = () => {
    if (localNotes !== lead.notes) {
      onUpdateLead(lead.id, { notes: localNotes });
    }
  };

  const revCount = parseInt(lead.reviewCount || '0', 10);
  const hasWebsite = Boolean(lead.website && lead.website.trim().length > 3);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-200 select-none">
      {/* Click outside backdrop */}
      <div className="flex-1" onClick={onClose}></div>

      {/* Drawer Container */}
      <div className="w-full max-w-lg bg-white h-full shadow-2xl flex flex-col border-l border-slate-200 animate-in slide-in-from-right duration-300 overflow-hidden">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-150 bg-slate-50/70 shrink-0 flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-blue-700 bg-blue-50 border border-blue-200/60 px-2 py-0.5 rounded-md">
                {lead.category || 'Local Business'}
              </span>
              <button 
                onClick={() => onUpdateLead(lead.id, { isFavorite: !lead.isFavorite })}
                className="text-slate-400 hover:text-yellow-500 transition-colors p-0.5"
                title={lead.isFavorite ? 'Remove Favorite' : 'Mark Favorite'}
              >
                <Star size={14} className={lead.isFavorite ? 'text-yellow-500 fill-yellow-500' : ''} />
              </button>
            </div>

            <h2 className="text-lg font-black text-slate-900 truncate mt-1.5 font-headline" title={lead.name}>
              {lead.name}
            </h2>

            <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
              <span className="flex items-center gap-1 font-bold text-slate-700">
                <Star size={12} className="text-yellow-500 fill-yellow-500" />
                {lead.rating || '4.5'}
              </span>
              <span>•</span>
              <span>{lead.reviewCount || '0'} Google Reviews</span>
              {lead.price && lead.price !== 'N/A' && (
                <>
                  <span>•</span>
                  <span className="font-semibold text-emerald-600">{lead.price}</span>
                </>
              )}
            </div>
          </div>

          <button 
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-all cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-5 space-y-5 bg-white">
          
          {/* Opportunity Diagnosis Banner */}
          <div className="p-4 rounded-xl border bg-gradient-to-br from-slate-50 to-blue-50/30 border-blue-150/70 shadow-2xs">
            <div className="flex items-center gap-2 mb-2">
              {!hasWebsite ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-rose-100 text-rose-800 border border-rose-200">
                  <Zap size={10} /> Opportunity: No Website
                </span>
              ) : revCount < 15 ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-200">
                  <Star size={10} /> Opportunity: Low Review Velocity
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200">
                  <ShieldCheck size={10} /> Market Leader / High Authority
                </span>
              )}
              <span className="ml-auto text-[10px] font-bold text-blue-700">Score: {lead.leadScore}/100</span>
            </div>

            <p className="text-xs text-slate-700 leading-relaxed font-medium">
              {!hasWebsite
                ? `This business has strong local reviews but lacks a dedicated website. They are actively losing inbound customers to competitors with instant mobile booking and inquiry pages.`
                : revCount < 15
                ? `Their ${lead.rating || '4.5'}★ rating is solid, but low volume (${lead.reviewCount || '0'} reviews) limits Google Maps search visibility. High-potential client for review automation & local SEO.`
                : `Dominant local authority with ${lead.reviewCount || '0'} verified reviews. Prime prospect for advanced client retargeting, VIP referral funnels, and CRM automation.`}
            </p>
          </div>

          {/* Direct Contact Points */}
          <div className="space-y-3">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Verified Contact Points</h3>
            
            {/* Phone & WhatsApp */}
            <div className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100">
                  <Phone size={14} />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Phone Number</p>
                  <p className="text-xs font-black text-slate-800 truncate font-mono">
                    {lead.phone || 'No phone listed'}
                  </p>
                </div>
              </div>

              {lead.phone ? (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => copyToClipboard(lead.phone || '', 'phone')}
                    className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 transition-all cursor-pointer shadow-2xs"
                    title="Copy Phone"
                  >
                    {copiedField === 'phone' ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                  </button>
                  <button
                    onClick={() => onWhatsAppClick(lead)}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer shadow-2xs"
                    title="Open WhatsApp Chat"
                  >
                    <MessageSquare size={12} />
                    <span>WhatsApp</span>
                  </button>
                </div>
              ) : null}
            </div>

            {/* Email + DNS MX Check */}
            <div className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0 border border-rose-100">
                  <Mail size={14} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="text-[10px] font-bold uppercase text-slate-400">Email Address</p>
                    {lead.emailVerified && (
                      <span className="inline-flex items-center gap-0.5 px-1 py-0.2 rounded text-[8px] font-bold bg-emerald-100 text-emerald-800">
                        <CheckCircle2 size={8} /> DNS MX Verified
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-black text-slate-800 truncate font-mono">
                    {lead.email || 'No email found'}
                  </p>
                </div>
              </div>

              {lead.email ? (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => copyToClipboard(lead.email || '', 'email')}
                    className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 transition-all cursor-pointer shadow-2xs"
                    title="Copy Email"
                  >
                    {copiedField === 'email' ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                  </button>
                  <button
                    onClick={() => onGenerateOutreach(lead, 'email')}
                    className="px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer shadow-2xs"
                  >
                    <FileText size={12} />
                    <span>Pitch</span>
                  </button>
                </div>
              ) : null}
            </div>

            {/* Website */}
            <div className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-100">
                  <Globe size={14} />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Website</p>
                  <p className="text-xs font-bold text-slate-800 truncate">
                    {lead.website || 'No website registered'}
                  </p>
                </div>
              </div>

              {lead.website ? (
                <button
                  onClick={() => window.open(lead.website, '_blank')}
                  className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 transition-all cursor-pointer shadow-2xs shrink-0"
                  title="Visit Website"
                >
                  <ExternalLink size={12} />
                </button>
              ) : (
                <button
                  onClick={() => window.open(`https://www.google.com/search?q=${encodeURIComponent(lead.name + ' ' + (lead.address || ''))}`, '_blank')}
                  className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-[9px] font-bold uppercase tracking-wider transition-all cursor-pointer shrink-0"
                >
                  Search Web
                </button>
              )}
            </div>

            {/* Address */}
            <div className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 border border-amber-100 mt-0.5">
                  <MapPin size={14} />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Physical Location</p>
                  <p className="text-xs text-slate-700 leading-relaxed font-medium">
                    {lead.address || 'Address not listed'}
                  </p>
                </div>
              </div>

              <button
                onClick={() => window.open(lead.mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(lead.name)}`, '_blank')}
                className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 transition-all cursor-pointer shadow-2xs shrink-0"
                title="View on Google Maps"
              >
                <ExternalLink size={12} />
              </button>
            </div>
          </div>

          {/* Discovered Social Channels */}
          <div className="space-y-2">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Social Channels</h3>
            
            {lead.socialsMap && Object.keys(lead.socialsMap).length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {lead.socialsMap.instagram && (
                  <button
                    onClick={() => window.open(lead.socialsMap?.instagram, '_blank')}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-pink-50 text-pink-700 hover:bg-pink-100 border border-pink-200 text-xs font-bold transition-all cursor-pointer shadow-2xs"
                  >
                    <Instagram size={12} />
                    <span>Instagram</span>
                  </button>
                )}
                {lead.socialsMap.linkedin && (
                  <button
                    onClick={() => window.open(lead.socialsMap?.linkedin, '_blank')}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 text-xs font-bold transition-all cursor-pointer shadow-2xs"
                  >
                    <Linkedin size={12} />
                    <span>LinkedIn</span>
                  </button>
                )}
                {lead.socialsMap.facebook && (
                  <button
                    onClick={() => window.open(lead.socialsMap?.facebook, '_blank')}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 text-xs font-bold transition-all cursor-pointer shadow-2xs"
                  >
                    <Facebook size={12} />
                    <span>Facebook</span>
                  </button>
                )}
                {lead.socialsMap.twitter && (
                  <button
                    onClick={() => window.open(lead.socialsMap?.twitter, '_blank')}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-800 hover:bg-slate-200 border border-slate-200 text-xs font-bold transition-all cursor-pointer shadow-2xs"
                  >
                    <Twitter size={12} />
                    <span>X / Twitter</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="p-3 rounded-lg border border-dashed border-slate-200 text-slate-400 text-xs text-center">
                No direct social handles found on website
              </div>
            )}
          </div>

          {/* CRM Status & Notes */}
          <div className="space-y-2">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400">CRM Pipeline Status & Notes</h3>
            
            <div className="flex items-center gap-2">
              {(['new', 'contacted', 'qualified', 'closed'] as LeadStatus[]).map((status) => (
                <button
                  key={status}
                  onClick={() => onUpdateLead(lead.id, { status })}
                  className={`flex-1 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider border transition-all cursor-pointer ${
                    lead.status === status
                      ? 'bg-blue-600 border-blue-600 text-white shadow-xs'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>

            <textarea
              value={localNotes}
              onChange={(e) => setLocalNotes(e.target.value)}
              onBlur={handleNotesBlur}
              placeholder="Add personal notes, follow-up dates, deal value, or conversation logs here..."
              rows={3}
              className="w-full mt-2 p-3 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-blue-500 focus:outline-hidden transition-all text-slate-800 placeholder:text-slate-400"
            />
          </div>

        </div>

        {/* Footer Quick Actions */}
        <div className="p-4 border-t border-slate-150 bg-slate-50/80 shrink-0 flex items-center justify-between gap-2">
          <button
            onClick={() => onGenerateOutreach(lead, 'script')}
            className="flex-1 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all shadow-2xs cursor-pointer"
          >
            <PhoneCall size={14} className="text-slate-600" />
            <span>Call Script</span>
          </button>
          
          <button
            onClick={() => onGenerateOutreach(lead, 'email')}
            className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all shadow-md shadow-blue-600/20 cursor-pointer active:scale-98"
          >
            <FileText size={14} />
            <span>Email Pitch</span>
          </button>
        </div>

      </div>
    </div>
  );
};

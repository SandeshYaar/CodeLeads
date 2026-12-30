import React, { useState, useEffect } from 'react';
import { ScrapedLocation, CadenceStep } from '../types';
import { 
  X, Phone, MessageSquare, ChevronLeft, ChevronRight, CheckCircle2, 
  Send, ExternalLink, Star, ShieldCheck, Sparkles, Check, Copy, Flame
} from 'lucide-react';
import { generateFreelanceWhatsAppMessage, getSmartGreeting, formatPhoneForWhatsApp } from '../utils/outreachTemplates';

interface WhatsAppSequencerModalProps {
  isOpen: boolean;
  onClose: () => void;
  leads: ScrapedLocation[];
  initialIndex?: number;
  onUpdateLead: (id: string, updates: Partial<ScrapedLocation>) => void;
}

type TemplateType = 'icebreaker' | 'website' | 'reviews' | 'custom';

export const WhatsAppSequencerModal: React.FC<WhatsAppSequencerModalProps> = ({
  isOpen,
  onClose,
  leads,
  initialIndex = 0,
  onUpdateLead
}) => {
  if (!isOpen || leads.length === 0) return null;

  // Filter leads that have phone numbers
  const actionableLeads = leads.filter(l => l.phone && l.phone.trim().length > 5);
  const totalActionable = actionableLeads.length > 0 ? actionableLeads.length : leads.length;
  const activeList = actionableLeads.length > 0 ? actionableLeads : leads;

  const [currentIndex, setCurrentIndex] = useState(() => Math.min(initialIndex, totalActionable - 1));
  const [templateType, setTemplateType] = useState<TemplateType>('website');
  const [customMessage, setCustomMessage] = useState('');
  const [copied, setCopied] = useState(false);

  const currentLead = activeList[currentIndex] || activeList[0];

  const getCleanPhone = (phone?: string) => {
    return formatPhoneForWhatsApp(phone);
  };

  const generateMessage = (lead: ScrapedLocation, type: TemplateType): string => {
    const greeting = getSmartGreeting(lead.name);
    const cleanName = (lead.name || 'your business').trim();
    const rating = lead.rating ? ` (${lead.rating}★)` : '';
    const revs = lead.reviewCount || '10';

    switch (type) {
      case 'website':
        return generateFreelanceWhatsAppMessage(lead);
      case 'icebreaker':
        return `${greeting},

Came across ${cleanName} on Google Maps${rating} — loved your reviews, but noticed you don't have a website or digital QR menu yet.

I'm a freelance web designer. You can have a website like this:
👉 https://codehtml.in/themes/tinkus-cafe/

It includes a customer QR Code setting you ahead of local competitors. This small effort is only $99 (lifetime, $0 advance, pay only if you like it).

Open to a free quick preview for ${cleanName}?`;
      case 'reviews':
        return `${greeting},

Saw ${cleanName} on Google Maps${rating} (${revs} reviews) — great reputation!

I'm a freelance web designer. I create modern websites with customer QR code menus like https://codehtml.in/themes/tinkus-cafe/ to set you ahead of competitors.

It's only $99 lifetime, $0 upfront, and you only pay once done if you love it.

Open to seeing a free demo preview for ${cleanName}?`;
      case 'custom':
        return customMessage || generateFreelanceWhatsAppMessage(lead);
      default:
        return '';
    }
  };

  const messageText = generateMessage(currentLead, templateType);

  const handleLaunchWhatsApp = () => {
    const phone = getCleanPhone(currentLead.phone);
    if (!phone) {
      alert(`No phone number recorded for ${currentLead.name}.`);
      return;
    }
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(messageText)}`;
    window.open(url, '_blank');
  };

  const handleAdvanceCadence = (step: CadenceStep) => {
    onUpdateLead(currentLead.id, {
      cadenceStep: step,
      status: step === 'won' ? 'closed' : step === 'lost' ? 'closed' : 'contacted',
      lastContactedAt: Date.now()
    });
    // Auto advance to next lead
    if (currentIndex < activeList.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const handleNext = () => {
    if (currentIndex < activeList.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' && !['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) {
        handleNext();
      } else if (e.key === 'ArrowLeft' && !['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) {
        handlePrev();
      } else if (e.key === 'Enter' && e.ctrlKey) {
        handleLaunchWhatsApp();
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentIndex, currentLead, templateType, customMessage]);

  const copyMessage = () => {
    navigator.clipboard.writeText(messageText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const progressPercent = Math.round(((currentIndex + 1) / activeList.length) * 100);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in select-none">
      <div className="bg-white rounded-3xl max-w-2xl w-full border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden animate-in zoom-in-95">
        
        {/* Header Bar */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/90">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-md shadow-emerald-500/20">
              <Flame size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-black text-slate-900 font-headline">WhatsApp Speed Outreach Sequencer</h2>
                <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 font-mono font-bold text-[10px] rounded-full border border-emerald-200">
                  {currentIndex + 1} of {activeList.length} Leads ({progressPercent}%)
                </span>
              </div>
              <p className="text-[11px] text-slate-400">Tap Enter to launch WhatsApp Web • Use Arrow Keys to navigate</p>
            </div>
          </div>

          <button 
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-1.5 bg-slate-100 overflow-hidden">
          <div 
            className="h-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          ></div>
        </div>

        {/* Sequencer Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs flex-1 custom-scrollbar">
          
          {/* Target Business Card */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black text-slate-900 truncate">{currentLead.name}</h3>
                <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded-md font-bold text-[10px] uppercase">
                  {currentLead.category || 'Local Business'}
                </span>
              </div>
              <p className="text-slate-500 text-[11px] truncate">{currentLead.address || 'Local Territory'}</p>
              <div className="flex items-center gap-3 text-slate-600 pt-1 font-semibold text-[11px]">
                <span className="flex items-center gap-1">
                  <Star size={12} className="text-amber-500 fill-amber-500" />
                  {currentLead.rating || '4.5'}★ ({currentLead.reviewCount || '0'} reviews)
                </span>
                <span>•</span>
                <span className="font-mono text-slate-900 font-bold">{currentLead.phone || 'No Phone'}</span>
              </div>
            </div>

            {/* Current Cadence Status Badge */}
            <div className="shrink-0 flex sm:flex-col items-end gap-1">
              <span className="text-[10px] text-slate-400 font-bold uppercase">Cadence Status</span>
              <span className={`px-2.5 py-1 rounded-full font-bold text-[10px] uppercase ${
                currentLead.cadenceStep === 'touch_1' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                currentLead.cadenceStep === 'touch_2' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                currentLead.cadenceStep === 'touch_3' ? 'bg-purple-50 text-purple-700 border border-purple-200' :
                currentLead.cadenceStep === 'won' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                'bg-slate-100 text-slate-600'
              }`}>
                {currentLead.cadenceStep ? currentLead.cadenceStep.replace('_', ' ') : 'Not Contacted'}
              </span>
            </div>
          </div>

          {/* Outreach Angle Template Tabs */}
          <div className="space-y-2">
            <label className="font-bold text-slate-800 flex items-center justify-between">
              <span>Select Outreach Pitch Angle</span>
              <span className="text-[10px] text-slate-400 font-normal">Auto-customizes with business details</span>
            </label>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => setTemplateType('icebreaker')}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  templateType === 'icebreaker'
                    ? 'border-emerald-500 bg-emerald-50/50 text-emerald-950 font-bold shadow-xs'
                    : 'border-slate-200 bg-white hover:border-slate-300 text-slate-700'
                }`}
              >
                <div className="font-bold text-[11px]">Casual Icebreaker</div>
                <div className="text-[10px] text-slate-400 truncate">General inquiry</div>
              </button>

              <button
                type="button"
                onClick={() => setTemplateType('website')}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  templateType === 'website'
                    ? 'border-emerald-500 bg-emerald-50/50 text-emerald-950 font-bold shadow-xs'
                    : 'border-slate-200 bg-white hover:border-slate-300 text-slate-700'
                }`}
              >
                <div className="font-bold text-[11px]">Website Pitch</div>
                <div className="text-[10px] text-slate-400 truncate">Booking page gap</div>
              </button>

              <button
                type="button"
                onClick={() => setTemplateType('reviews')}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  templateType === 'reviews'
                    ? 'border-emerald-500 bg-emerald-50/50 text-emerald-950 font-bold shadow-xs'
                    : 'border-slate-200 bg-white hover:border-slate-300 text-slate-700'
                }`}
              >
                <div className="font-bold text-[11px]">Review Growth</div>
                <div className="text-[10px] text-slate-400 truncate">Reputation engine</div>
              </button>

              <button
                type="button"
                onClick={() => setTemplateType('custom')}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  templateType === 'custom'
                    ? 'border-emerald-500 bg-emerald-50/50 text-emerald-950 font-bold shadow-xs'
                    : 'border-slate-200 bg-white hover:border-slate-300 text-slate-700'
                }`}
              >
                <div className="font-bold text-[11px]">Custom Message</div>
                <div className="text-[10px] text-slate-400 truncate">Write your own</div>
              </button>
            </div>
          </div>

          {/* Rendered Message Preview Box */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="font-bold text-slate-800">Pre-Formatted WhatsApp Message</label>
              <button
                onClick={copyMessage}
                className="text-[11px] font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer"
              >
                {copied ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                <span>{copied ? 'Copied' : 'Copy Text'}</span>
              </button>
            </div>

            {templateType === 'custom' ? (
              <textarea
                value={customMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                placeholder="Type your personalized outreach script here..."
                rows={4}
                className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-2xl font-sans text-xs text-slate-800 outline-none focus:border-emerald-500 leading-relaxed"
              />
            ) : (
              <div className="p-4 bg-emerald-50/60 border border-emerald-200/80 rounded-2xl text-slate-800 font-sans leading-relaxed text-xs shadow-xs">
                {messageText}
              </div>
            )}
          </div>

          {/* Quick Cadence Update Buttons */}
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Update Pipeline & Move Next</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                onClick={() => handleAdvanceCadence('touch_1')}
                className="px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-xl font-bold text-[11px] transition-all flex items-center justify-center gap-1 cursor-pointer"
              >
                <span>✓ Touch 1 Sent</span>
              </button>

              <button
                onClick={() => handleAdvanceCadence('touch_2')}
                className="px-3 py-2 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 rounded-xl font-bold text-[11px] transition-all flex items-center justify-center gap-1 cursor-pointer"
              >
                <span>↻ Touch 2 Followup</span>
              </button>

              <button
                onClick={() => handleAdvanceCadence('won')}
                className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl font-bold text-[11px] transition-all flex items-center justify-center gap-1 cursor-pointer"
              >
                <span>🏆 Mark Won / Call</span>
              </button>

              <button
                onClick={() => handleAdvanceCadence('lost')}
                className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl font-bold text-[11px] transition-all flex items-center justify-center gap-1 cursor-pointer"
              >
                <span>✕ Not Interested</span>
              </button>
            </div>
          </div>

        </div>

        {/* Footer Navigation & Launch Bar */}
        <div className="p-4 border-t border-slate-150 bg-slate-50 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrev}
              disabled={currentIndex === 0}
              className="p-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 transition-colors flex items-center gap-1 font-bold cursor-pointer"
              title="Previous Lead (Left Arrow)"
            >
              <ChevronLeft size={16} />
              <span className="hidden sm:inline text-xs">Prev</span>
            </button>

            <button
              onClick={handleNext}
              disabled={currentIndex === activeList.length - 1}
              className="p-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 transition-colors flex items-center gap-1 font-bold cursor-pointer"
              title="Next Lead (Right Arrow)"
            >
              <span className="hidden sm:inline text-xs">Next</span>
              <ChevronRight size={16} />
            </button>
          </div>

          <button
            onClick={handleLaunchWhatsApp}
            className="flex-1 max-w-sm px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-emerald-600/20 active:scale-95 text-xs"
          >
            <MessageSquare size={16} />
            <span>Open in WhatsApp Web (Enter)</span>
          </button>
        </div>

      </div>
    </div>
  );
};

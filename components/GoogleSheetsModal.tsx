import React, { useState, useEffect } from 'react';
import { ScrapedLocation } from '../types';
import { googleSheetsService } from '../services/googleSheetsService';
import { 
  X, FileSpreadsheet, Check, Copy, ExternalLink, ArrowRight, 
  Loader2, CheckCircle2, ShieldCheck, Sparkles, Send 
} from 'lucide-react';

interface GoogleSheetsModalProps {
  isOpen: boolean;
  onClose: () => void;
  leads: ScrapedLocation[];
}

export const GoogleSheetsModal: React.FC<GoogleSheetsModalProps> = ({
  isOpen,
  onClose,
  leads
}) => {
  if (!isOpen) return null;

  const [webhookUrl, setWebhookUrl] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<string | null>(null);

  useEffect(() => {
    setWebhookUrl(googleSheetsService.getWebhookUrl());
  }, [isOpen]);

  const handleCopyCode = () => {
    navigator.clipboard.writeText(googleSheetsService.getAppsScriptTemplate());
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleSaveAndSync = async () => {
    if (!webhookUrl.trim() || !webhookUrl.startsWith('http')) {
      alert('Please enter a valid Google Apps Script Web App URL (starts with https://script.google.com/...).');
      return;
    }

    googleSheetsService.saveWebhookUrl(webhookUrl);
    setIsSyncing(true);
    setSyncResult(null);

    try {
      const res = await googleSheetsService.pushLeadsToSheet(leads, webhookUrl);
      setSyncResult(res.message);
    } catch (err: any) {
      alert(err?.message || 'Sync failed.');
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in select-none">
      <div className="bg-white rounded-3xl max-w-xl w-full border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden animate-in zoom-in-95">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/90">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/20">
              <FileSpreadsheet size={20} />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900 font-headline">Google Sheets Live Sync</h2>
              <p className="text-xs text-slate-500">Push leads directly into your Google Sheet (Zero paid Zapier credits)</p>
            </div>
          </div>

          <button 
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs custom-scrollbar">
          
          {/* Quick Setup Instructions */}
          <div className="p-4 bg-emerald-50/60 border border-emerald-200 rounded-2xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-emerald-950 flex items-center gap-1.5 text-xs">
                <Sparkles size={14} className="text-emerald-600" />
                <span>Quick 60-Second Setup (100% Free Forever)</span>
              </span>
              <button
                onClick={handleCopyCode}
                className="px-3 py-1 bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100/70 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer"
              >
                {copiedCode ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                <span>{copiedCode ? 'Copied Script!' : 'Copy Apps Script Code'}</span>
              </button>
            </div>

            <ol className="text-[11px] text-emerald-900 space-y-1 list-decimal list-inside leading-relaxed">
              <li>Open any blank <strong>Google Sheet</strong> &rarr; click <strong>Extensions &gt; Apps Script</strong>.</li>
              <li>Paste the copied script code &rarr; click <strong>Deploy &gt; New Deployment</strong>.</li>
              <li>Select type: <strong>Web App</strong>, set <em>Who has access</em> to <strong>Anyone</strong>, copy the Web App URL below:</li>
            </ol>
          </div>

          {/* Webhook Input */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-800">Your Google Apps Script Web App URL</label>
            <input 
              type="url" 
              value={webhookUrl} 
              onChange={(e) => setWebhookUrl(e.target.value)}
              placeholder="https://script.google.com/macros/s/.../exec"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 font-mono text-xs text-slate-800 outline-none focus:border-emerald-500"
            />
          </div>

          {/* Success Result Banner */}
          {syncResult && (
            <div className="p-3.5 bg-emerald-100 border border-emerald-300 rounded-2xl text-emerald-900 font-bold flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
              <span>{syncResult}</span>
            </div>
          )}

          {/* Sync Stats */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-slate-600 text-xs">
            <span>Leads Queued for Transmission:</span>
            <span className="font-mono font-bold text-slate-900">{leads.length} Records</span>
          </div>

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-150 bg-slate-50 flex items-center justify-between">
          <span className="text-[11px] text-slate-400">Transmitted directly via standard HTTPS POST</span>

          <button
            onClick={handleSaveAndSync}
            disabled={isSyncing || leads.length === 0}
            className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl font-bold text-xs transition-all flex items-center gap-2 cursor-pointer shadow-md shadow-emerald-600/20 active:scale-95"
          >
            {isSyncing ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>Transmitting to Google Sheet...</span>
              </>
            ) : (
              <>
                <Send size={14} />
                <span>Push {leads.length} Leads to Sheet</span>
              </>
            )}
          </button>
        </div>

      </div>
    </div>
  );
};

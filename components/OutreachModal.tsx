
import React, { useState } from 'react';
import { X, Copy, Check, MessageSquare, Mail } from 'lucide-react';

interface OutreachModalProps {
  data: { 
    type: 'email' | 'script'; 
    content: string; 
    leadName: string; 
    phone?: string; 
    email?: string; 
  };
  onClose: () => void;
}

const OutreachModal: React.FC<OutreachModalProps> = ({ data, onClose }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(data.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSendWhatsApp = () => {
    const digits = (data.phone || '').replace(/\D/g, '');
    const phoneFormatted = digits.length === 10 ? `91${digits}` : digits;
    const url = phoneFormatted 
      ? `https://wa.me/${phoneFormatted}?text=${encodeURIComponent(data.content)}`
      : `https://wa.me/?text=${encodeURIComponent(data.content)}`;
    window.open(url, '_blank');
  };

  const handleSendEmail = () => {
    const lines = data.content.split('\n');
    let subject = `Direct inquiry regarding ${data.leadName}`;
    let body = data.content;

    const subjectLine = lines.find(l => l.toLowerCase().startsWith('subject:'));
    if (subjectLine) {
      subject = subjectLine.replace(/^subject:\s*/i, '').trim();
      body = lines.filter(l => !l.toLowerCase().startsWith('subject:')).join('\n').trim();
    }

    const mailtoUrl = `mailto:${encodeURIComponent(data.email || '')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.open(mailtoUrl, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl shadow-2xl flex flex-col max-h-[85vh] overflow-hidden animate-in slide-in-from-bottom-10 duration-300">
        
        {/* Header */}
        <div className="p-4 border-b border-slate-150 flex items-center justify-between bg-white shrink-0">
           <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg border ${data.type === 'email' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-blue-50 text-blue-600 border-blue-100'}`}>
                <MessageSquare size={20} />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider font-headline">Tailored {data.type === 'email' ? 'WhatsApp Script' : 'Sales Call Script'}</h3>
                <p className="text-[10px] text-slate-400 font-bold uppercase">Target: {data.leadName} {data.phone ? `• ${data.phone}` : ''}</p>
              </div>
           </div>
           <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-all text-slate-400 hover:text-slate-700">
             <X size={20} />
           </button>
        </div>

        {/* Content */}
        <div className="flex-1 p-6 overflow-auto custom-scrollbar bg-slate-50/50">
           <div className="prose prose-sm max-w-none">
             <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-700 font-medium">
               {data.content}
             </pre>
           </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-150 bg-white flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <button
              onClick={handleSendWhatsApp}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-all text-xs font-bold uppercase tracking-wider cursor-pointer shadow-sm"
              title="Open WhatsApp Web/App with this script pre-loaded"
            >
              <MessageSquare size={13} />
              <span>Send via WhatsApp</span>
            </button>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <button onClick={onClose} className="px-4 py-2 rounded-lg text-xs font-bold text-slate-500 hover:text-slate-800 transition-all uppercase tracking-wide">
              Close
            </button>
            <button 
              onClick={handleCopy}
              className="flex items-center gap-2 px-5 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-all text-xs font-black uppercase tracking-wide shadow-md shadow-blue-600/10 active:scale-95 cursor-pointer"
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? 'Copied' : 'Copy Pitch'}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

export default OutreachModal;

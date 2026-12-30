import React, { useState, useEffect, useRef } from 'react';
import { X, Send, Loader2, Sparkles, MessageCircle, Phone } from 'lucide-react';
import { ScrapedLocation } from '../types';

interface ChatMsg {
  role: 'user' | 'assistant';
  content: string;
}

interface SalesAgentChatProps {
  leads: ScrapedLocation[];
}

export const SalesAgentChat: React.FC<SalesAgentChatProps> = ({ leads }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState<string>('');
  const [aiStatus, setAiStatus] = useState<{ running: boolean; model: string | null }>({
    running: false,
    model: null
  });
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: 'assistant',
      content:
        "Hey! I'm SandeshYaar AI — your local sales closer powered by Ollama. Pick a business from your CRM or ask me to write a unique WhatsApp message or call script to close the deal!"
    }
  ]);

  const endRef = useRef<HTMLDivElement>(null);

  const backendUrl = String(
    (typeof process !== 'undefined' && process.env?.VITE_BACKEND_URL) ||
      (typeof window !== 'undefined' && (window as any).VITE_BACKEND_URL) ||
      'http://localhost:4001'
  ).replace(/['"]/g, '').trim() || 'http://localhost:4001';

  useEffect(() => {
    if (!isOpen) return;
    fetch(`${backendUrl}/api/ai/status`)
      .then((r) => r.json())
      .then((d) => setAiStatus({ running: Boolean(d.running), model: d.model || null }))
      .catch(() => setAiStatus({ running: false, model: null }));
  }, [isOpen, backendUrl]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  const activeLead = leads.find((l) => l.id === selectedLeadId) || null;

  const sendMessage = async (textOverride?: string) => {
    const prompt = (textOverride ?? input).trim();
    if (!prompt || isSending) return;

    const userMsg: ChatMsg = { role: 'user', content: prompt };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setIsSending(true);

    try {
      const res = await fetch(`${backendUrl}/api/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextHistory.slice(-8),
          lead: activeLead
        })
      });

      if (res.ok) {
        const data = await res.json();
        setAiStatus({ running: true, model: data.model || aiStatus.model });
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: data.reply || 'Could you try asking that in a slightly different way?' }
        ]);
      } else {
        setAiStatus({ running: false, model: null });
        const fallbackLead = activeLead?.name || 'your prospect';
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content:
              `Ollama isn't running yet (run \`npm run setup:ai\` once to install the lightweight \`qwen2.5:0.5b\` model!).\n\nHere's a quick starter for **${fallbackLead}**:\n"Hi ${fallbackLead} team! Found you on Google Maps and loved what you're doing. I help local businesses get more direct inquiries via WhatsApp & Google. Open to a quick 2-minute idea?"`
          }
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content:
            "I couldn't reach your local backend right now. Make sure the app server is running and run `npm run setup:ai` to enable the local Ollama sales AI."
        }
      ]);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end font-sans">
      {isOpen && (
        <div className="mb-3 w-[340px] sm:w-[380px] h-[480px] max-h-[75vh] bg-white rounded-3xl border border-slate-200/90 shadow-2xl flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200">
          {/* Header */}
          <div className="px-4 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src="./sandesh-avatar.jpg"
                alt="SandeshYaar AI"
                className="w-9 h-9 rounded-full object-cover border-2 border-white/80 shadow-sm shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-extrabold truncate">SandeshYaar AI</span>
                  <Sparkles size={11} className="text-amber-300 shrink-0" />
                </div>
                <span className="text-[10px] font-medium text-blue-100 flex items-center gap-1">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      aiStatus.running ? 'bg-emerald-300' : 'bg-amber-300'
                    }`}
                  />
                  {aiStatus.running ? `Ollama · ${aiStatus.model}` : 'Local AI Offline (Fallback Mode)'}
                </span>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1.5 hover:bg-white/15 rounded-full transition-colors cursor-pointer"
              aria-label="Close sales chatbot"
            >
              <X size={16} />
            </button>
          </div>

          {/* Optional Lead Selector */}
          {leads.length > 0 && (
            <div className="px-3 py-2 bg-slate-50 border-b border-slate-200/80 shrink-0">
              <select
                value={selectedLeadId}
                onChange={(e) => setSelectedLeadId(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 outline-none focus:border-blue-500 cursor-pointer"
              >
                <option value="">General Sales Coaching (or pick a lead...)</option>
                {leads.slice(0, 50).map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name} {l.website ? '' : '· No Website'}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 bg-slate-50/50 custom-scrollbar">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] px-3 py-2 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white rounded-br-md font-medium'
                      : 'bg-white border border-slate-200/80 text-slate-700 rounded-bl-md shadow-2xs'
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))}
            {isSending && (
              <div className="flex justify-start">
                <div className="px-3 py-2 rounded-2xl rounded-bl-md bg-white border border-slate-200 text-blue-600 flex items-center gap-1.5 text-xs font-semibold">
                  <Loader2 size={13} className="animate-spin" />
                  <span>Thinking...</span>
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Quick Prompt Chips */}
          <div className="px-3 py-2 border-t border-slate-100 bg-white flex items-center gap-1.5 overflow-x-auto shrink-0">
            <button
              type="button"
              onClick={() =>
                sendMessage(
                  activeLead
                    ? `Write a short, unique WhatsApp message to pitch ${activeLead.name}.`
                    : 'Give me a short, high-converting WhatsApp cold message for a local cafe without a website.'
                )
              }
              className="px-2.5 py-1 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[10px] font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <MessageCircle size={11} />
              WhatsApp Pitch
            </button>
            <button
              type="button"
              onClick={() =>
                sendMessage(
                  activeLead
                    ? `Write a crisp 30-second cold call script for ${activeLead.name}.`
                    : 'Write a 30-second cold call script to book a meeting with a local business.'
                )
              }
              className="px-2.5 py-1 rounded-full bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[10px] font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <Phone size={11} />
              Call Script
            </button>
            <button
              type="button"
              onClick={() => sendMessage('How do I handle "send me details on WhatsApp" and actually close the deal?')}
              className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold whitespace-nowrap cursor-pointer"
            >
              Close Objection
            </button>
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-2.5 border-t border-slate-200/80 bg-white flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask how to close this lead..."
              className="flex-1 bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white rounded-xl px-3 py-2 text-xs text-slate-800 outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || isSending}
              className="w-8 h-8 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white flex items-center justify-center shrink-0 cursor-pointer transition-all"
              aria-label="Send message"
            >
              <Send size={13} />
            </button>
          </form>
        </div>
      )}

      {/* Floating Avatar Trigger Button */}
      <button
        onClick={() => setIsOpen((o) => !o)}
        className="group relative w-14 h-14 rounded-full p-0.5 bg-gradient-to-br from-blue-500 to-indigo-600 shadow-xl shadow-blue-600/30 hover:scale-105 active:scale-95 transition-all cursor-pointer"
        title="Ask SandeshYaar AI Sales Closer"
      >
        <img
          src="./sandesh-avatar.jpg"
          alt="SandeshYaar AI"
          className="w-full h-full rounded-full object-cover border-2 border-white"
        />
        <span className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-white" />
      </button>
    </div>
  );
};

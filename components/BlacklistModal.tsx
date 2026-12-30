import React, { useState, useMemo } from 'react';
import { ScrapedLocation, BlacklistEntry } from '../types';
import { 
  X, ShieldAlert, Trash2, Plus, CheckCircle2, Copy, AlertTriangle, 
  Layers, Filter, ShieldCheck, RefreshCw, Check, Upload 
} from 'lucide-react';

interface BlacklistModalProps {
  isOpen: boolean;
  onClose: () => void;
  leads: ScrapedLocation[];
  onUpdateLeads: (leads: ScrapedLocation[]) => void;
}

export const BlacklistModal: React.FC<BlacklistModalProps> = ({
  isOpen,
  onClose,
  leads,
  onUpdateLeads
}) => {
  if (!isOpen) return null;

  const [activeTab, setActiveTab] = useState<'dedup' | 'blacklist'>('dedup');

  // Blacklist state stored in localStorage
  const [blacklist, setBlacklist] = useState<BlacklistEntry[]>(() => {
    try {
      const saved = localStorage.getItem('leading1_blacklist_entries');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [newType, setNewType] = useState<'phone' | 'domain' | 'name'>('phone');
  const [newValue, setNewValue] = useState('');
  const [bulkInput, setBulkInput] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  const saveBlacklist = (entries: BlacklistEntry[]) => {
    setBlacklist(entries);
    localStorage.setItem('leading1_blacklist_entries', JSON.stringify(entries));
  };

  const handleAddEntry = () => {
    const trimmed = newValue.trim();
    if (!trimmed) return;
    const newEntry: BlacklistEntry = {
      id: 'dnc_' + Math.random().toString(36).substring(2, 9),
      type: newType,
      value: trimmed.toLowerCase(),
      addedAt: Date.now()
    };
    saveBlacklist([...blacklist, newEntry]);
    setNewValue('');
    showToast(`Added ${trimmed} to Do-Not-Contact blacklist.`);
  };

  const handleBulkAdd = () => {
    const items = bulkInput
      .split(/[\n,]+/)
      .map(i => i.trim().toLowerCase())
      .filter(i => i.length > 2);

    if (items.length === 0) return;

    const newEntries: BlacklistEntry[] = items.map(val => ({
      id: 'dnc_' + Math.random().toString(36).substring(2, 9),
      type: val.includes('.') && !val.match(/^\+?\d+$/) ? 'domain' : val.match(/^\+?\d+$/) ? 'phone' : 'name',
      value: val,
      addedAt: Date.now()
    }));

    saveBlacklist([...blacklist, ...newEntries]);
    setBulkInput('');
    showToast(`Added ${newEntries.length} items to blacklist.`);
  };

  const handleDeleteEntry = (id: string) => {
    const updated = blacklist.filter(b => b.id !== id);
    saveBlacklist(updated);
  };

  // --- Deduplication Logic ---
  const duplicateClusters = useMemo(() => {
    const phoneMap = new Map<string, ScrapedLocation[]>();
    const nameMap = new Map<string, ScrapedLocation[]>();

    leads.forEach(l => {
      // Normalize phone (last 10 digits)
      if (l.phone) {
        const cleanPhone = l.phone.replace(/\D/g, '').slice(-10);
        if (cleanPhone.length >= 8) {
          if (!phoneMap.has(cleanPhone)) phoneMap.set(cleanPhone, []);
          phoneMap.get(cleanPhone)!.push(l);
        }
      }

      // Normalize name
      const cleanName = l.name.toLowerCase().trim().replace(/[^a-z0-9]/g, '');
      if (cleanName.length > 3) {
        if (!nameMap.has(cleanName)) nameMap.set(cleanName, []);
        nameMap.get(cleanName)!.push(l);
      }
    });

    const clusters: { key: string; type: string; items: ScrapedLocation[] }[] = [];
    const seenIds = new Set<string>();

    phoneMap.forEach((items, phone) => {
      if (items.length > 1) {
        clusters.push({ key: `Phone: ${phone}`, type: 'Phone Number', items });
        items.forEach(i => seenIds.add(i.id));
      }
    });

    nameMap.forEach((items, name) => {
      if (items.length > 1) {
        const nonDuplicateItems = items.filter(i => !seenIds.has(i.id));
        if (nonDuplicateItems.length > 1) {
          clusters.push({ key: `Name: ${items[0].name}`, type: 'Business Name', items });
        }
      }
    });

    return clusters;
  }, [leads]);

  const handleMergeDuplicates = () => {
    if (duplicateClusters.length === 0) {
      alert('No duplicate leads found in CRM.');
      return;
    }

    const idsToRemove = new Set<string>();

    duplicateClusters.forEach(cluster => {
      // Sort cluster to keep the most complete lead
      const sorted = [...cluster.items].sort((a, b) => {
        let scoreA = (a.email ? 2 : 0) + (a.website ? 2 : 0) + (parseInt(a.reviewCount || '0', 10));
        let scoreB = (b.email ? 2 : 0) + (b.website ? 2 : 0) + (parseInt(b.reviewCount || '0', 10));
        return scoreB - scoreA;
      });

      // Keep sorted[0], remove all others
      for (let i = 1; i < sorted.length; i++) {
        idsToRemove.add(sorted[i].id);
      }
    });

    const deduped = leads.filter(l => !idsToRemove.has(l.id));
    onUpdateLeads(deduped);
    showToast(`Removed ${idsToRemove.size} duplicate leads successfully!`);
  };

  const handleApplyBlacklist = () => {
    if (blacklist.length === 0) {
      alert('Blacklist is empty. Add entries first.');
      return;
    }

    let flaggedCount = 0;
    const updated = leads.map(l => {
      const cleanPhone = (l.phone || '').replace(/\D/g, '').toLowerCase();
      const cleanWeb = (l.website || '').toLowerCase();
      const cleanName = l.name.toLowerCase();

      const isBlocked = blacklist.some(b => {
        if (b.type === 'phone') return cleanPhone.includes(b.value.replace(/\D/g, ''));
        if (b.type === 'domain') return cleanWeb.includes(b.value);
        if (b.type === 'name') return cleanName.includes(b.value);
        return false;
      });

      if (isBlocked && !l.isBlacklisted) flaggedCount++;
      return isBlocked ? { ...l, isBlacklisted: true } : l;
    });

    onUpdateLeads(updated);
    showToast(`Applied DNC filter: flagged ${flaggedCount} blacklisted leads.`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in select-none">
      <div className="bg-white rounded-3xl max-w-2xl w-full border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden animate-in zoom-in-95">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/90">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-md shadow-slate-900/20">
              <ShieldAlert size={20} className="text-amber-400" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900 font-headline">Deduplication & Do-Not-Contact Filter</h2>
              <p className="text-xs text-slate-500">Purge redundant leads and exclude existing clients or competitors</p>
            </div>
          </div>

          <button 
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 px-6 pt-4 border-b border-slate-150 bg-white">
          <button
            onClick={() => setActiveTab('dedup')}
            className={`pb-3 text-xs font-bold transition-all flex items-center gap-2 cursor-pointer border-b-2 ${
              activeTab === 'dedup'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Layers size={14} />
            <span>Lead Deduplication ({duplicateClusters.length} Duplicates Found)</span>
          </button>

          <button
            onClick={() => setActiveTab('blacklist')}
            className={`pb-3 text-xs font-bold transition-all flex items-center gap-2 cursor-pointer border-b-2 ${
              activeTab === 'blacklist'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <ShieldCheck size={14} />
            <span>Do-Not-Contact Blacklist ({blacklist.length})</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs custom-scrollbar">
          
          {/* TAB 1: DEDUPLICATION */}
          {activeTab === 'dedup' && (
            <div className="space-y-4">
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-slate-900">Total Scanned Leads: {leads.length}</h4>
                  <p className="text-slate-500 text-[11px]">
                    Identified {duplicateClusters.length} clusters with duplicate phone numbers or exact business titles.
                  </p>
                </div>

                <button
                  onClick={handleMergeDuplicates}
                  disabled={duplicateClusters.length === 0}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer shadow-md shadow-blue-600/20 active:scale-95 shrink-0"
                >
                  <RefreshCw size={13} />
                  <span>Merge & Purge Duplicates</span>
                </button>
              </div>

              {duplicateClusters.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200/80 space-y-1">
                  <CheckCircle2 size={24} className="mx-auto text-emerald-500" />
                  <p className="font-bold text-slate-800">Database is 100% Clean</p>
                  <p className="text-slate-400 text-[11px]">Zero duplicate phone numbers or business names detected in your CRM.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Duplicate Clusters</span>
                  <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar">
                    {duplicateClusters.map((cluster, i) => (
                      <div key={i} className="p-3 bg-amber-50/60 border border-amber-200 rounded-xl space-y-1 text-slate-800">
                        <div className="flex items-center justify-between font-bold text-[11px] text-amber-900">
                          <span>{cluster.key}</span>
                          <span className="text-[10px] bg-amber-100 px-2 py-0.5 rounded-full">{cluster.items.length} Copies</span>
                        </div>
                        <div className="space-y-0.5 text-[10px] text-slate-600">
                          {cluster.items.map(item => (
                            <div key={item.id} className="truncate">
                              • {item.name} ({item.address || 'No Address'}) — Rating: {item.rating || 'N/A'}★
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: DO NOT CONTACT BLACKLIST */}
          {activeTab === 'blacklist' && (
            <div className="space-y-4">
              
              {/* Single Add Input */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-800">Add Entry to Do-Not-Contact List</label>
                <div className="flex items-center gap-2">
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as any)}
                    className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 outline-none"
                  >
                    <option value="phone">Phone Number</option>
                    <option value="domain">Domain / Website</option>
                    <option value="name">Company Name</option>
                  </select>

                  <input 
                    type="text" 
                    value={newValue} 
                    onChange={(e) => setNewValue(e.target.value)}
                    placeholder={newType === 'phone' ? '+91 98450 12345' : newType === 'domain' ? 'example.com' : 'ABC Corporation'}
                    className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500"
                  />

                  <button
                    onClick={handleAddEntry}
                    className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold text-xs transition-all flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Plus size={14} />
                    <span>Add</span>
                  </button>
                </div>
              </div>

              {/* Bulk Add Textarea */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-800">Bulk Paste Exclusion List (Comma / Line Separated)</label>
                <textarea
                  value={bulkInput}
                  onChange={(e) => setBulkInput(e.target.value)}
                  placeholder="Paste existing client phone numbers or competitor domains..."
                  rows={2}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs text-slate-800 outline-none focus:border-blue-500"
                />
                <button
                  onClick={handleBulkAdd}
                  className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-[11px] transition-all cursor-pointer"
                >
                  Import Bulk Items
                </button>
              </div>

              {/* Active Blacklist Entries */}
              <div className="space-y-2 pt-2 border-t border-slate-150">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Active Blacklist ({blacklist.length})</span>
                  <button
                    onClick={handleApplyBlacklist}
                    className="text-[11px] text-blue-600 font-bold hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <Filter size={12} />
                    <span>Flag Matching CRM Leads</span>
                  </button>
                </div>

                <div className="max-h-40 overflow-y-auto space-y-1 custom-scrollbar">
                  {blacklist.length === 0 ? (
                    <div className="text-slate-400 italic text-[11px]">No items in Do-Not-Contact list.</div>
                  ) : (
                    blacklist.map(b => (
                      <div key={b.id} className="flex items-center justify-between p-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px]">
                        <div className="flex items-center gap-2 truncate">
                          <span className="px-1.5 py-0.5 bg-slate-200 text-slate-700 rounded text-[9px] font-bold uppercase">{b.type}</span>
                          <span className="font-mono font-semibold text-slate-800 truncate">{b.value}</span>
                        </div>
                        <button
                          onClick={() => handleDeleteEntry(b.id)}
                          className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-150 bg-slate-50 flex items-center justify-between">
          <span className="text-xs text-slate-500 font-medium">
            {toast || 'Changes are saved locally and persist across sweeps.'}
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold text-xs transition-all cursor-pointer"
          >
            Done
          </button>
        </div>

      </div>
    </div>
  );
};

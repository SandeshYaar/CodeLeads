import React, { useState, useMemo, useRef, useEffect } from 'react';
import { ScrapedLocation, LeadStatus, UserSession } from '../types';
import { Star, Phone, Globe, Mail, MessageSquare, Trash2, CheckCircle, XCircle, Filter, Zap, ArrowUpDown, Search, Layers, Download, X, List, LayoutGrid, ChevronDown, Check, SlidersHorizontal, XOctagon, MapPin, Copy, ExternalLink, ShieldCheck, Upload, RefreshCw, FileJson, Home, Smartphone, FileSpreadsheet, FileText, PhoneCall, Play, ChevronLeft, ChevronRight, Send, MoreHorizontal } from 'lucide-react';
import { scraperService } from '../services/scraperService';
import { dbService } from '../services/dbService';
import { LeadDrawer } from './LeadDrawer';
import { SalesAgentChat } from './SalesAgentChat';
import { jsPDF } from 'jspdf';
import { generateFreelanceWhatsAppMessage, formatPhoneForWhatsApp } from '../utils/outreachTemplates';

interface DataGridProps {
  leads: ScrapedLocation[];
  onUpdateLead: (id: string, updates: Partial<ScrapedLocation>) => void;
  onBatchUpdateLeads?: (updates: Array<{ id: string; updates: Partial<ScrapedLocation> }>) => void;
  onDeleteLead: (id: string) => void;
  onClearAll?: () => void;
  setOutreachData: (data: { type: 'email' | 'script', content: string, leadName: string, phone?: string, email?: string } | null) => void;
  onClose?: () => void;
  userSession?: UserSession;
  onCheckUpdate?: () => void;
  onOpenDownload?: () => void;
  onImportLeads?: (leads: ScrapedLocation[]) => void;
  onGoHome?: () => void;
}

export type OpportunityTab = 'all' | 'no_website' | 'low_reviews' | 'authority' | 'has_email' | 'has_whatsapp';

interface FilterState {
  minScore: number;
  minRating: number;
  hasEmail: boolean;
  hasPhone: boolean;
  hasWebsite: boolean;
  category: string;
}

const DataGrid: React.FC<DataGridProps> = ({ 
  leads, 
  onUpdateLead, 
  onBatchUpdateLeads,
  onDeleteLead, 
  onClearAll, 
  setOutreachData, 
  onClose, 
  userSession,
  onCheckUpdate,
  onOpenDownload,
  onImportLeads
}) => {
  // View State
  const [viewType, setViewType] = useState<'table' | 'grid'>('table');
  const [showFilters, setShowFilters] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(event.target as Node)) {
        setShowMoreMenu(false);
      }
    };
    if (showMoreMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showMoreMenu]);

  // Opportunity Tab State
  const [opportunityTab, setOpportunityTab] = useState<OpportunityTab>('all');

  // Lead Drawer & Sequencer State
  const [inspectingLead, setInspectingLead] = useState<ScrapedLocation | null>(null);
  const [isSequencerOpen, setIsSequencerOpen] = useState(false);
  const [sequencerIndex, setSequencerIndex] = useState(0);

  // Filter State
  const [statusFilter, setStatusFilter] = useState<'all' | LeadStatus>('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'score' | 'date' | 'name'>('date');
  const [advancedFilters, setAdvancedFilters] = useState<FilterState>({
    minScore: 0,
    minRating: 0,
    hasEmail: false,
    hasPhone: false,
    hasWebsite: false,
    category: ''
  });

  // Action State
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showPaywall, setShowPaywall] = useState(false);

  // Long press selection helper for mobile view
  const pressTimers = React.useRef<{ [key: string]: NodeJS.Timeout }>({});

  const handlePressStart = (leadId: string) => {
    if (pressTimers.current[leadId]) {
      clearTimeout(pressTimers.current[leadId]);
    }
    pressTimers.current[leadId] = setTimeout(() => {
      toggleSelect(leadId);
      if (navigator.vibrate) navigator.vibrate(50);
    }, 600);
  };

  const handlePressEnd = (leadId: string) => {
    if (pressTimers.current[leadId]) {
      clearTimeout(pressTimers.current[leadId]);
      delete pressTimers.current[leadId];
    }
  };

  // --- Filtering & Sorting Logic ---
  const uniqueCategories = useMemo(() => Array.from(new Set(leads.map(l => l.category).filter(Boolean))), [leads]);

  const parseReviews = (raw?: string): number => {
    if (!raw) return 0;
    const str = String(raw).trim().toLowerCase();
    if (str.includes('k')) {
      const num = parseFloat(str.replace(/[^0-9.]/g, ''));
      return isNaN(num) ? 0 : Math.round(num * 1000);
    }
    const clean = str.replace(/[^0-9]/g, '');
    const val = parseInt(clean, 10);
    return isNaN(val) ? 0 : val;
  };

  // Opportunity Counts for Filter Tabs
  const tabCounts = useMemo(() => {
    return {
      all: leads.length,
      no_website: leads.filter(l => !l.website || l.website.trim().length <= 3).length,
      low_reviews: leads.filter(l => parseReviews(l.reviewCount) < 15).length,
      authority: leads.filter(l => parseReviews(l.reviewCount) >= 80).length,
      has_email: leads.filter(l => Boolean(l.email && l.email.trim())).length,
      has_whatsapp: leads.filter(l => Boolean(l.phone && l.phone.trim())).length,
    };
  }, [leads]);

  const filteredLeads = useMemo(() => {
    return leads
      .filter(l => {
        if (favoritesOnly && !l.isFavorite) return false;
        if (statusFilter !== 'all' && l.status !== statusFilter) return false;
        if (searchQuery) {
          const q = searchQuery.toLowerCase();
          const matches = l.name.toLowerCase().includes(q) || 
                 (l.category && l.category.toLowerCase().includes(q)) ||
                 (l.email && l.email.toLowerCase().includes(q)) ||
                 (l.phone && l.phone.includes(q)) ||
                 (l.address && l.address.toLowerCase().includes(q));
          if (!matches) return false;
        }

        // Opportunity Tab Filtering
        if (opportunityTab === 'no_website' && (l.website && l.website.trim().length > 3)) return false;
        if (opportunityTab === 'low_reviews' && parseReviews(l.reviewCount) >= 15) return false;
        if (opportunityTab === 'authority' && parseReviews(l.reviewCount) < 80) return false;
        if (opportunityTab === 'has_email' && !l.email) return false;
        if (opportunityTab === 'has_whatsapp' && !l.phone) return false;

        // Advanced Filters
        if (l.leadScore < advancedFilters.minScore) return false;
        if (parseFloat(l.rating || '0') < advancedFilters.minRating) return false;
        if (advancedFilters.hasEmail && !l.email) return false;
        if (advancedFilters.hasPhone && !l.phone) return false;
        if (advancedFilters.hasWebsite && !l.website) return false;
        if (advancedFilters.category && l.category !== advancedFilters.category) return false;

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'score') return b.leadScore - a.leadScore;
        if (sortBy === 'date') return (b.createdAt || 0) - (a.createdAt || 0);
        return a.name.localeCompare(b.name);
      });
  }, [leads, statusFilter, favoritesOnly, searchQuery, sortBy, advancedFilters, opportunityTab]);

  // Sequencer Keyboard Controls (ArrowLeft/Right to step, Escape to exit)
  useEffect(() => {
    if (!isSequencerOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        setSequencerIndex(i => Math.min(filteredLeads.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        setSequencerIndex(i => Math.max(0, i - 1));
      } else if (e.key === 'Escape') {
        setIsSequencerOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSequencerOpen, filteredLeads.length]);

  // --- Actions ---
  const handleGenerateOutreach = async (lead: ScrapedLocation, type: 'email' | 'script') => {
    setGeneratingId(lead.id);
    try {
      const content = await scraperService.generateOutreach(lead, type);
      setOutreachData({ type, content, leadName: lead.name, phone: lead.phone, email: lead.email });
    } finally {
      setGeneratingId(null);
    }
  };

  const handleBulkDelete = () => {
    if (confirm(`Delete ${selectedIds.size} selected records?`)) {
      selectedIds.forEach(id => onDeleteLead(id));
      setSelectedIds(new Set());
    }
  };

  const handleBulkStar = () => {
    const allSelectedLeads = leads.filter(l => selectedIds.has(l.id));
    const hasUnstarred = allSelectedLeads.some(l => !l.isFavorite);
    allSelectedLeads.forEach(lead => {
      onUpdateLead(lead.id, { isFavorite: hasUnstarred });
    });
    setSelectedIds(new Set());
  };
  const openMap = (lead: ScrapedLocation) => {
    const addressPart = lead.address && lead.address !== 'N/A' ? `, ${lead.address}` : '';
    const url = lead.mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(lead.name + addressPart)}`;
    window.open(url, '_blank');
  };
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const toggleSelect = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedIds(newSet);
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredLeads.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredLeads.map(l => l.id)));
    }
  };

  const exportToCSV = () => {
    if (filteredLeads.length === 0) {
      alert('No leads to export.');
      return;
    }
    const headers = [
      'Business Name',
      'Category',
      'Phone',
      'Email',
      'Website',
      'Address',
      'Rating',
      'Review Count',
      'Google Maps URL'
    ];

    // Priority Sort: Place all leads with verified phone numbers at the TOP
    const sortedForExport = [...filteredLeads].sort((a, b) => {
      const aHasPhone = Boolean(a.phone && a.phone.trim().length > 5);
      const bHasPhone = Boolean(b.phone && b.phone.trim().length > 5);
      if (aHasPhone && !bHasPhone) return -1;
      if (!aHasPhone && bHasPhone) return 1;
      return (b.createdAt || 0) - (a.createdAt || 0);
    });

    const rows = sortedForExport.map(l => [
      `"${(l.name || '').replace(/"/g, '""')}"`,
      `"${(l.category || '').replace(/"/g, '""')}"`,
      `"${(l.phone || '').replace(/"/g, '""')}"`,
      `"${(l.email || '').replace(/"/g, '""')}"`,
      `"${(l.website || '').replace(/"/g, '""')}"`,
      `"${(l.address || '').replace(/"/g, '""')}"`,
      `"${l.rating || ''}"`,
      `"${l.reviewCount || '0'}"`,
      `"${(l.mapUrl || '').replace(/"/g, '""')}"`
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leading1_leads_database_${Date.now()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const exportToPDF = () => {
    if (filteredLeads.length === 0) {
      alert('No leads to export.');
      return;
    }

    // Initialize Landscape A4 PDF (297 x 210 mm)
    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4'
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 12;
    let y = 14;

    const printHeader = (pageNum: number) => {
      // Dark Header Banner
      doc.setFillColor(15, 23, 42); // slate-900
      doc.rect(0, 0, pageWidth, 20, 'F');
      
      // Blue accent line
      doc.setFillColor(37, 99, 235); // blue-600
      doc.rect(0, 20, pageWidth, 1.5, 'F');

      // Header Text
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(255, 255, 255);
      doc.text('LEADING1 — VERIFIED B2B BUSINESS LEADS DATABASE', margin, 12);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184); // slate-400
      doc.text(`Total Records: ${filteredLeads.length} | Export Date: ${new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}`, margin, 17);

      doc.text(`Page ${pageNum}`, pageWidth - margin - 15, 17);

      // Table Column Header Row
      y = 28;
      doc.setFillColor(241, 245, 249); // slate-100
      doc.rect(margin, y - 5, pageWidth - (margin * 2), 7.5, 'F');
      doc.setDrawColor(203, 213, 225);
      doc.line(margin, y + 2.5, pageWidth - margin, y + 2.5);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(51, 65, 85); // slate-700
      doc.text('#', margin + 2, y);
      doc.text('BUSINESS NAME', margin + 10, y);
      doc.text('CATEGORY', margin + 68, y);
      doc.text('PHONE NUMBER', margin + 112, y);
      doc.text('CITY / ADDRESS', margin + 150, y);
      doc.text('RATING', margin + 225, y);
      doc.text('MAPS LINK', margin + 248, y);
      y += 5.5;
    };

    let currentPage = 1;
    printHeader(currentPage);

    // Priority Sort: Place all leads with verified phone numbers at the TOP
    const sortedForExport = [...filteredLeads].sort((a, b) => {
      const aHasPhone = Boolean(a.phone && a.phone.trim().length > 5);
      const bHasPhone = Boolean(b.phone && b.phone.trim().length > 5);
      if (aHasPhone && !bHasPhone) return -1;
      if (!aHasPhone && bHasPhone) return 1;
      return (b.createdAt || 0) - (a.createdAt || 0);
    });

    sortedForExport.forEach((lead, index) => {
      // Check page boundary
      if (y > pageHeight - 12) {
        doc.addPage();
        currentPage++;
        printHeader(currentPage);
      }

      // Alternate row background
      if (index % 2 === 0) {
        doc.setFillColor(248, 250, 252);
        doc.rect(margin, y - 3.8, pageWidth - (margin * 2), 6.5, 'F');
      }

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(71, 85, 105);

      // Index
      doc.text(String(index + 1), margin + 2, y);

      // Name
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      const name = doc.splitTextToSize(lead.name || 'Business', 55)[0] || '';
      doc.text(name, margin + 10, y);

      // Category
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(37, 99, 235);
      const cat = doc.splitTextToSize(lead.category || 'Local Business', 40)[0] || '';
      doc.text(cat, margin + 68, y);

      // Phone
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      const phone = lead.phone || 'No phone';
      doc.text(phone, margin + 112, y);

      // Address
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      const addr = doc.splitTextToSize(lead.address || 'Local Area', 72)[0] || '';
      doc.text(addr, margin + 150, y);

      // Rating
      doc.setTextColor(217, 119, 6);
      const ratingText = `${lead.rating || 'N/A'}★ (${lead.reviewCount || '0'})`;
      doc.text(ratingText, margin + 225, y);

      // Maps Link
      if (lead.mapUrl && lead.mapUrl.startsWith('http')) {
        doc.setTextColor(37, 99, 235);
        doc.textWithLink('View on Maps', margin + 248, y, { url: lead.mapUrl });
      } else {
        doc.setTextColor(148, 163, 184);
        doc.text('—', margin + 248, y);
      }

      y += 6.5;
    });

    doc.save(`leading1_leads_database_${Date.now()}.pdf`);
  };

  const exportForInstantly = () => {
    if (filteredLeads.length === 0) {
      alert('No leads to export.');
      return;
    }
    const headers = [
      'Email',
      'First Name',
      'Company Name',
      'Phone',
      'Website',
      'City',
      'Category',
      'Rating',
      'Reviews',
      'Opportunity Angle',
      'Icebreaker Hook'
    ];

    const rows = filteredLeads.map(l => {
      const cleanName = l.name.trim();
      const firstName = cleanName.split(/[\s,&-]+/)[0] || 'Team';
      const cleanPhone = (l.phone || '').replace(/[^\d+]/g, '');
      const rev = parseInt(l.reviewCount || '0', 10);
      const hasSite = Boolean(l.website && l.website.trim().length > 3);
      
      let angle = 'Freelance Web Design ($99 QR Code Website)';
      let hook = `Hi ${firstName}, came across ${cleanName} on Google Maps (${l.rating || '4.5'}★). I build modern websites with customer QR codes like https://codehtml.in/themes/tinkus-cafe/ to set you ahead of competitors. Only $99 lifetime, $0 advance (pay only if satisfied). Open to a free preview?`;

      if (!hasSite) {
        angle = 'Missing Website & Customer QR Menu ($99)';
        hook = `Hi ${firstName}, noticed ${cleanName} has great Google reviews (${l.rating || '4.5'}★) but no website. I create modern websites with customer QR codes like https://codehtml.in/themes/tinkus-cafe/ setting you ahead of competitors. It's only $99 ($0 advance, pay only if you like it). Open to a quick preview?`;
      } else if (rev < 15) {
        angle = 'Website Modernization & QR Code ($99)';
        hook = `Hi ${firstName}, saw ${cleanName} on Google Maps in ${l.category || 'your area'}. I help local businesses upgrade to modern mobile sites with customer QR codes like https://codehtml.in/themes/tinkus-cafe/. Only $99 lifetime, $0 advance. Open to a quick look?`;
      } else if (rev >= 80) {
        angle = 'High Authority Direct Booking & QR Code Funnel ($99)';
        hook = `Hi ${firstName}, congratulations on the high reputation for ${cleanName} (${l.rating || '4.8'}★ with ${rev}+ reviews). I can build you a direct VIP booking site with a customer QR code (demo: https://codehtml.in/themes/tinkus-cafe/) for only $99 ($0 upfront, pay only if satisfied). Open to a demo?`;
      }

      const city = l.address ? (l.address.split(',').slice(-2, -1)[0] || '').trim() : '';

      return [
        `"${l.email || ''}"`,
        `"${firstName}"`,
        `"${cleanName.replace(/"/g, '""')}"`,
        `"${cleanPhone}"`,
        `"${l.website || ''}"`,
        `"${city.replace(/"/g, '""')}"`,
        `"${(l.category || '').replace(/"/g, '""')}"`,
        `"${l.rating || ''}"`,
        `"${l.reviewCount || '0'}"`,
        `"${angle}"`,
        `"${hook.replace(/"/g, '""')}"`
      ];
    });

    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leading1_instantly_campaign_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExportFullBackup = () => {
    dbService.exportBackup(userSession?.label || 'user@leading1.in', leads);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const merged = await dbService.importBackup(userSession?.label || 'user@leading1.in', text, leads);
      if (onImportLeads) {
        onImportLeads(merged);
      }
      alert(`Backup restored successfully! ${merged.length} total leads in database.`);
    } catch (err: any) {
      alert(`Failed to import backup: ${err.message || 'Invalid file format'}`);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const StatusBadge = ({ status }: { status: string }) => {
    const styles = {
      new: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      contacted: 'bg-amber-50 text-amber-700 border-amber-200',
      qualified: 'bg-blue-50 text-blue-700 border-blue-200',
      closed: 'bg-rose-50 text-rose-700 border-rose-200'
    };
    return (
      <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider border ${styles[status as keyof typeof styles] || styles.new}`}>
        {status}
      </span>
    );
  };

  const OpportunityBadge = ({ lead }: { lead: ScrapedLocation }) => {
    const rev = parseInt(lead.reviewCount || '0', 10);
    const hasSite = Boolean(lead.website && lead.website.trim().length > 3);

    if (lead.opportunity === 'no_website' || !hasSite) {
      return (
        <span 
          className="relative inline-flex items-center justify-center w-4 h-4 rounded bg-rose-50 border border-rose-200 text-rose-600 shrink-0 shadow-2xs cursor-help"
          title="High Opportunity: Missing Website! Pitch modern landing page & booking funnel."
        >
          <Globe size={9} className="text-rose-500" />
          <span className="absolute w-3 h-[1.2px] bg-rose-600 rotate-45 rounded-full pointer-events-none"></span>
        </span>
      );
    }
    if (lead.opportunity === 'low_reviews' || rev < 15) {
      return (
        <span 
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200 shadow-2xs"
          title="Reputation Opportunity: Under 15 reviews. Pitch Google Review automation & local SEO."
        >
          <Star size={9} className="text-amber-600" />
          <span>Low Reviews</span>
        </span>
      );
    }
    if (lead.opportunity === 'high_rating' || rev >= 80) {
      return (
        <span 
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs"
          title="Top Authority: Established reputation. Pitch paid ads scaling, VIP referral funnels & CRM."
        >
          <ShieldCheck size={9} className="text-emerald-600" />
          <span>Authority</span>
        </span>
      );
    }
    return null;
  };

  const exportToVCard = () => {
    if (filteredLeads.length === 0) {
      alert('No leads to export.');
      return;
    }
    const vcards = filteredLeads.map(l => {
      const cleanPhone = (l.phone || '').replace(/[^\d+]/g, '');
      return [
        'BEGIN:VCARD',
        'VERSION:3.0',
        `FN:${l.name}`,
        `ORG:${l.name}`,
        `TITLE:${l.category || 'Business'}`,
        cleanPhone ? `TEL;TYPE=WORK,VOICE:${cleanPhone}` : '',
        l.email ? `EMAIL;TYPE=WORK:${l.email}` : '',
        l.website ? `URL:${l.website}` : '',
        l.address ? `ADR;TYPE=WORK:;;${l.address.replace(/[;\n]/g, ' ')};;;;` : '',
        `NOTE:Category: ${l.category || ''} | Rating: ${l.rating || 'N/A'} (${l.reviewCount || '0'} reviews) | Status: ${l.status}`,
        'END:VCARD'
      ].filter(Boolean).join('\r\n');
    }).join('\r\n\r\n');

    const blob = new Blob([vcards], { type: 'text/vcard;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leads_contacts_${Date.now()}.vcf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyTableForSheets = () => {
    if (filteredLeads.length === 0) {
      alert('No leads to copy.');
      return;
    }
    const headers = ['Business Name', 'Category', 'Phone', 'Email', 'Website', 'Address', 'Rating', 'Reviews', 'Google Maps URL'];
    const rows = filteredLeads.map(l => [
      l.name || '',
      l.category || '',
      l.phone || '',
      l.email || '',
      l.website || '',
      l.address || '',
      l.rating || '',
      l.reviewCount || '0',
      l.mapUrl || ''
    ]);
    const tsv = [headers.join('\t'), ...rows.map(r => r.join('\t'))].join('\n');
    navigator.clipboard.writeText(tsv);
    alert(`✓ Copied ${filteredLeads.length} leads to clipboard in spreadsheet format!\nPaste directly (Ctrl+V) into Google Sheets or Microsoft Excel.`);
  };

  const handleWhatsAppClick = (lead: ScrapedLocation) => {
    if (userSession?.role === 'trial') {
      setShowPaywall(true);
      return;
    }
    const digits = formatPhoneForWhatsApp(lead.phone);
    if (!digits) {
      alert(`No phone number available for ${lead.name}.`);
      return;
    }

    const message = generateFreelanceWhatsAppMessage(lead);

    const isMobile = typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    const whatsappUrl = isMobile
      ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
      : `https://web.whatsapp.com/send?phone=${digits}&text=${encodeURIComponent(message)}`;

    // Auto-mark as contacted in CRM pipeline
    onUpdateLead(lead.id, { status: 'contacted' });

    window.open(whatsappUrl, '_blank');
  };

  return (
    <div className="flex flex-col h-full bg-white animate-in fade-in duration-300">
      
      {/* Hidden File Input for Backup Restore */}
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        accept=".json" 
        className="hidden" 
      />

      {/* 1. Unified Compact Header Bar */}
      <div className="flex items-center justify-between gap-2 px-3 sm:px-4 py-2 border-b border-slate-200 bg-white shrink-0">
        {/* Left: Small Back Button + Compact Opportunity Filter Tabs */}
        <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar min-w-0 flex-1">
          {onClose && (
            <button
              onClick={onClose}
              className="p-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 rounded-lg transition-all flex items-center justify-center cursor-pointer shadow-xs shrink-0"
              title="Return to Scanner"
            >
              <ChevronLeft size={16} />
            </button>
          )}

          {/* Compact Opportunity Filter Tabs */}
          <div className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar">
            <button
              onClick={() => setOpportunityTab('all')}
              className={`px-2 py-1 rounded-lg text-[10px] sm:text-[11px] font-bold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                opportunityTab === 'all'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200/80'
              }`}
            >
              <span>All</span>
              <span className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold ${opportunityTab === 'all' ? 'bg-blue-700 text-white' : 'bg-slate-200/80 text-slate-600'}`}>
                {tabCounts.all}
              </span>
            </button>

            <button
              onClick={() => setOpportunityTab('no_website')}
              className={`px-2 py-1 rounded-lg text-[10px] sm:text-[11px] font-bold transition-all flex items-center gap-1 shrink-0 cursor-pointer ${
                opportunityTab === 'no_website'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200/80'
              }`}
            >
              <Zap size={11} className={opportunityTab === 'no_website' ? 'text-white' : 'text-rose-600'} />
              <span>Missing Website</span>
              <span className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold ${opportunityTab === 'no_website' ? 'bg-rose-700 text-white' : 'bg-rose-100 text-rose-700'}`}>
                {tabCounts.no_website}
              </span>
            </button>

            <button
              onClick={() => setOpportunityTab('low_reviews')}
              className={`px-2 py-1 rounded-lg text-[10px] sm:text-[11px] font-bold transition-all flex items-center gap-1 shrink-0 cursor-pointer ${
                opportunityTab === 'low_reviews'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200/80'
              }`}
            >
              <Star size={11} className={opportunityTab === 'low_reviews' ? 'text-white' : 'text-amber-600'} />
              <span>Low Reviews</span>
              <span className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold ${opportunityTab === 'low_reviews' ? 'bg-amber-700 text-white' : 'bg-amber-100 text-amber-700'}`}>
                {tabCounts.low_reviews}
              </span>
            </button>

            <button
              onClick={() => setOpportunityTab('authority')}
              className={`px-2 py-1 rounded-lg text-[10px] sm:text-[11px] font-bold transition-all flex items-center gap-1 shrink-0 cursor-pointer ${
                opportunityTab === 'authority'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200/80'
              }`}
            >
              <ShieldCheck size={11} className={opportunityTab === 'authority' ? 'text-white' : 'text-emerald-600'} />
              <span>Authority</span>
              <span className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold ${opportunityTab === 'authority' ? 'bg-emerald-700 text-white' : 'bg-emerald-100 text-emerald-700'}`}>
                {tabCounts.authority}
              </span>
            </button>

            <button
              onClick={() => setOpportunityTab('has_email')}
              className={`px-2 py-1 rounded-lg text-[10px] sm:text-[11px] font-bold transition-all flex items-center gap-1 shrink-0 cursor-pointer ${
                opportunityTab === 'has_email'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200/80'
              }`}
            >
              <Mail size={11} className={opportunityTab === 'has_email' ? 'text-white' : 'text-indigo-600'} />
              <span>Emails</span>
              <span className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold ${opportunityTab === 'has_email' ? 'bg-indigo-700 text-white' : 'bg-indigo-100 text-indigo-700'}`}>
                {tabCounts.has_email}
              </span>
            </button>

            <button
              onClick={() => setOpportunityTab('has_whatsapp')}
              className={`px-2 py-1 rounded-lg text-[10px] sm:text-[11px] font-bold transition-all flex items-center gap-1 shrink-0 cursor-pointer ${
                opportunityTab === 'has_whatsapp'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200/80'
              }`}
            >
              <MessageSquare size={11} className={opportunityTab === 'has_whatsapp' ? 'text-white' : 'text-emerald-600'} />
              <span>WhatsApp Ready</span>
              <span className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold ${opportunityTab === 'has_whatsapp' ? 'bg-emerald-700 text-white' : 'bg-emerald-100 text-emerald-700'}`}>
                {tabCounts.has_whatsapp}
              </span>
            </button>
          </div>
        </div>

        {/* Right: Only Necessary Action Buttons shifted in Header */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Search Toggle */}
          <button 
            onClick={() => setShowSearch(!showSearch)} 
            className={`p-1.5 rounded-lg border transition-all flex items-center justify-center shadow-xs cursor-pointer ${
              showSearch 
                ? 'bg-blue-600 border-blue-500 text-white' 
                : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-800'
            }`}
            title="Toggle Search"
          >
            <Search size={14} />
          </button>

          {/* Filters Toggle */}
          <button 
            onClick={() => setShowFilters(!showFilters)} 
            className={`p-1.5 rounded-lg border transition-all flex items-center justify-center shadow-xs cursor-pointer ${
              showFilters 
                ? 'bg-blue-600 border-blue-500 text-white' 
                : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-800'
            }`}
            title="Toggle Advanced Filters"
          >
            <SlidersHorizontal size={14} />
          </button>

          {/* Export CSV Button */}
          <button 
            onClick={exportToCSV} 
            className="p-1.5 bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 rounded-lg transition-all flex items-center justify-center shadow-xs cursor-pointer"
            title="Export CSV (Formatted for Excel & Google Sheets)"
          >
            <Download size={14} />
          </button>

          {/* Export PDF Button (Client-Ready Catalog) */}
          <button 
            onClick={exportToPDF} 
            className="p-1.5 bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 rounded-lg transition-all flex items-center justify-center shadow-xs cursor-pointer"
            title="Export Client-Ready PDF Leads Catalog (Ready to Sell & Deliver)"
          >
            <FileText size={14} />
          </button>

          {/* Speed Sequencer Quick Launch Button */}
          <button
            onClick={() => {
              setIsSequencerOpen(true);
              setSequencerIndex(0);
            }}
            disabled={filteredLeads.length === 0}
            className="px-2.5 py-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-40 text-white rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all shadow-xs flex items-center gap-1.5 cursor-pointer active:scale-95 shrink-0"
            title="Launch Speed Dial & Rapid Outreach Sequencer"
          >
            <Play size={10} fill="currentColor" />
            <span className="hidden md:inline">Speed Sequencer</span>
          </button>

          {/* View Toggle */}
          <div className="hidden md:flex bg-slate-100 rounded-lg p-0.5 border border-slate-200 shrink-0">
            <button 
              onClick={() => setViewType('table')} 
              className={`p-1 rounded-md transition-all cursor-pointer ${viewType === 'table' ? 'bg-white text-slate-800 shadow-xs font-bold' : 'text-slate-500 hover:text-slate-800'}`}
              title="Table View"
            >
              <List size={14} />
            </button>
            <button 
              onClick={() => setViewType('grid')} 
              className={`p-1 rounded-md transition-all cursor-pointer ${viewType === 'grid' ? 'bg-white text-slate-800 shadow-xs font-bold' : 'text-slate-500 hover:text-slate-800'}`}
              title="Card Grid View"
            >
              <LayoutGrid size={14} />
            </button>
          </div>

          {/* More Actions Dropdown */}
          <div className="relative" ref={moreMenuRef}>
            <button
              onClick={() => setShowMoreMenu(!showMoreMenu)}
              className={`p-1.5 rounded-lg border transition-all flex items-center justify-center shadow-xs cursor-pointer ${
                showMoreMenu 
                  ? 'bg-slate-200 border-slate-300 text-slate-900' 
                  : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-800'
              }`}
              title="More Actions & Exports"
            >
              <MoreHorizontal size={14} />
            </button>

            {showMoreMenu && (
              <div className="absolute right-0 top-full mt-1.5 w-52 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
                <button
                  onClick={() => { exportToVCard(); setShowMoreMenu(false); }}
                  className="w-full px-3 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                >
                  <Smartphone size={13} className="text-blue-600" />
                  <span>Export vCard (.vcf)</span>
                </button>
                <button
                  onClick={() => { copyTableForSheets(); setShowMoreMenu(false); }}
                  className="w-full px-3 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                >
                  <FileSpreadsheet size={13} className="text-emerald-600" />
                  <span>Copy TSV for Excel</span>
                </button>
                <div className="my-1 border-t border-slate-100" />
                <button
                  onClick={() => { fileInputRef.current?.click(); setShowMoreMenu(false); }}
                  className="w-full px-3 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                >
                  <Upload size={13} className="text-slate-600" />
                  <span>Restore from Backup</span>
                </button>
                {onCheckUpdate && (
                  <button
                    onClick={() => { onCheckUpdate(); setShowMoreMenu(false); }}
                    className="w-full px-3 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                  >
                    <RefreshCw size={13} className="text-amber-600" />
                    <span>Check Updates</span>
                  </button>
                )}
                {onClearAll && leads.length > 0 && (
                  <>
                    <div className="my-1 border-t border-slate-100" />
                    <button
                      onClick={() => { onClearAll(); setShowMoreMenu(false); }}
                      className="w-full px-3 py-1.5 text-left text-xs font-medium text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                    >
                      <XOctagon size={13} className="text-rose-600" />
                      <span>Purge All Leads</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3. Control Panel (Search input or filters) */}
      {(showSearch || showFilters) && (
        <div className="p-4 border-b border-slate-200 space-y-3 bg-white animate-in slide-in-from-top duration-200">
          {showSearch && (
            <div className="relative">
              <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input 
                type="text" 
                placeholder="Search leads, categories..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg py-1.5 md:py-2 pl-8 md:pl-9 pr-2.5 text-[11px] md:text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 transition-all shadow-sm"
              />
            </div>
          )}

        {/* Extended Filters Panel */}
        {showFilters && (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 pt-2 animate-in slide-in-from-top-2">
            {/* Status */}
            <div className="space-y-1">
              <label className="text-[9px] text-slate-400 font-bold uppercase">Status</label>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as any)} className="w-full bg-slate-50 border border-slate-200 rounded p-1.5 text-[10px] text-slate-800 outline-none">
                <option value="all">Any Status</option>
                <option value="new">New</option>
                <option value="contacted">Contacted</option>
                <option value="qualified">Qualified</option>
                <option value="closed">Closed</option>
              </select>
            </div>

             {/* Sort */}
             <div className="space-y-1">
              <label className="text-[9px] text-slate-400 font-bold uppercase">Sort By</label>
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value as any)} className="w-full bg-slate-50 border border-slate-200 rounded p-1.5 text-[10px] text-slate-800 outline-none">
                <option value="date">Newest First</option>
                <option value="score">Lead Score</option>
                <option value="name">Alphabetical</option>
              </select>
            </div>

            {/* Min Score */}
            <div className="space-y-1">
              <label className="text-[9px] text-slate-450 font-bold uppercase">Min Score: {advancedFilters.minScore}</label>
              <input 
                type="range" min="0" max="100" step="10" 
                value={advancedFilters.minScore}
                onChange={(e) => setAdvancedFilters(p => ({ ...p, minScore: parseInt(e.target.value) }))}
                className="w-full h-1 bg-slate-250 rounded-lg appearance-none cursor-pointer accent-blue-600"
              />
            </div>

             {/* Category */}
             <div className="space-y-1">
              <label className="text-[9px] text-slate-400 font-bold uppercase">Category</label>
              <select 
                value={advancedFilters.category} 
                onChange={(e) => setAdvancedFilters(p => ({ ...p, category: e.target.value }))} 
                className="w-full bg-slate-50 border border-slate-200 rounded p-1.5 text-[10px] text-slate-800 outline-none"
              >
                <option value="">All Categories</option>
                {uniqueCategories.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

             {/* Toggles */}
             <div className="col-span-2 space-y-1">
                <label className="text-[9px] text-slate-450 font-bold uppercase">Requirements</label>
                <div className="flex gap-2">
                  {[
                    { key: 'hasEmail', label: 'Email', icon: Mail },
                    { key: 'hasPhone', label: 'Phone', icon: Phone },
                    { key: 'hasWebsite', label: 'Web', icon: Globe }
                  ].map((item) => (
                    <button
                      key={item.key}
                      onClick={() => setAdvancedFilters(p => ({ ...p, [item.key]: !p[item.key as keyof FilterState] }))}
                      className={`flex items-center gap-1.5 px-2 py-1.5 rounded border text-[9px] font-bold uppercase transition-all shadow-sm ${
                        advancedFilters[item.key as keyof FilterState] 
                          ? 'bg-blue-600 border-blue-500 text-white' 
                          : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                      }`}
                    >
                      <item.icon size={10} /> {item.label}
                    </button>
                  ))}
                  <button 
                     onClick={() => setFavoritesOnly(!favoritesOnly)}
                     className={`flex items-center gap-1.5 px-2 py-1.5 rounded border text-[9px] font-bold uppercase transition-all shadow-sm ${
                       favoritesOnly ? 'bg-amber-50 border-amber-400 text-amber-600' : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                     }`}
                  >
                    <Star size={10} fill={favoritesOnly ? "currentColor" : "none"} /> Starred
                  </button>
                </div>
             </div>
          </div>
        )}

      </div>
      )}

      {/* Selection Actions Bar */}
      {selectedIds.size > 0 && (
        <div className="p-3 border-b border-slate-200 bg-white shrink-0">
          <div className="flex items-center justify-between bg-blue-50 border border-blue-100 p-2 rounded-xl animate-in fade-in shadow-sm">
             <div className="flex items-center gap-2">
               <button 
                 onClick={() => setSelectedIds(new Set())}
                 className="p-1 rounded-md text-blue-600 hover:bg-blue-100 transition-all flex items-center justify-center"
                 title="Clear Selection"
               >
                 <X size={12} />
               </button>
               <span className="text-[10px] font-black text-blue-700">{selectedIds.size} Selected</span>
             </div>
             
             <div className="flex items-center gap-2">
               <button 
                 onClick={handleBulkStar} 
                 className="px-2.5 py-1 bg-white border border-blue-200 text-blue-600 hover:bg-blue-50 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all flex items-center gap-1 shadow-sm"
               >
                 <Star size={10} className="fill-blue-500 text-blue-500" /> Star
               </button>
               <button 
                 onClick={handleBulkDelete} 
                 className="px-2.5 py-1 bg-rose-50 border border-rose-100 text-rose-600 hover:bg-rose-600 hover:text-white rounded-lg text-[9px] font-black uppercase tracking-wider transition-all flex items-center gap-1 shadow-sm"
               >
                 <Trash2 size={10} /> Delete
               </button>
             </div>
          </div>
        </div>
      )}

      {/* 3. The Data (Table or Grid) */}
      <div className="flex-1 overflow-auto custom-scrollbar bg-slate-50/30">
        {filteredLeads.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center p-8 text-center max-w-md mx-auto">
            <div className="w-14 h-14 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 mb-3 shadow-xs">
              <Layers size={24} />
            </div>
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-wide font-headline mb-1">
              No Leads in CRM Yet
            </h3>
            <p className="text-xs text-slate-500 font-medium mb-4 leading-relaxed max-w-xs">
              Launch a search in the Scanner to extract verified Google Maps leads and build your pipeline.
            </p>
            {onClose && (
              <button
                onClick={onClose}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-[10px] font-black uppercase tracking-wider transition-all shadow-md shadow-blue-600/20 cursor-pointer flex items-center gap-2 active:scale-95"
              >
                <span>← Start Scanning Leads</span>
              </button>
            )}
          </div>
        ) : (
          viewType === 'table' ? (
             <table className="w-full text-left border-collapse">
               <thead className="sticky top-0 bg-slate-100/90 backdrop-blur-sm z-10 text-[9px] font-black uppercase tracking-widest text-slate-500 border-b border-slate-200 shadow-sm">
                 <tr>
                   <th className="p-2.5 md:p-3">Business</th>
                   <th className="p-2.5 md:p-3">Status</th>
                   <th className="p-2.5 md:p-3 hidden md:table-cell">Category</th>
                   <th className="p-2.5 md:p-3 hidden sm:table-cell">Score</th>
                   <th className="p-2.5 md:p-3">Outreach & Contacts</th>
                 </tr>
               </thead>
               <tbody className="divide-y divide-slate-100 bg-white">
                 {filteredLeads.map(lead => (
                    <tr 
                      key={lead.id} 
                      className={`group hover:bg-slate-100/40 transition-colors select-none ${selectedIds.has(lead.id) ? 'bg-blue-55/40 hover:bg-blue-55/60' : ''}`}
                      onMouseDown={() => handlePressStart(lead.id)}
                      onMouseUp={() => handlePressEnd(lead.id)}
                      onMouseLeave={() => handlePressEnd(lead.id)}
                      onTouchStart={() => handlePressStart(lead.id)}
                      onTouchEnd={() => handlePressEnd(lead.id)}
                      onTouchMove={() => handlePressEnd(lead.id)}
                    >
                       <td className="p-2.5 md:p-3 max-w-[120px] sm:max-w-[220px]">
                         <div className="flex flex-col">
                            <div className="flex items-center gap-1.5">
                              <span 
                                onClick={() => setInspectingLead(lead)}
                                className="font-bold text-xs text-slate-800 hover:text-blue-600 transition-colors truncate cursor-pointer" 
                                title={`Inspect ${lead.name} details & CRM notes`}
                              >
                                {lead.name}
                              </span>
                              {lead.isFavorite && <Star size={8} className="text-yellow-500 fill-yellow-500 shrink-0" />}
                              <button 
                                onClick={(e) => { e.stopPropagation(); setInspectingLead(lead); }} 
                                className="text-slate-400 hover:text-blue-600 hover:scale-110 transition-all p-0.5 shrink-0 flex items-center justify-center cursor-pointer" 
                                title="Inspect Lead Drawer"
                              >
                                <ExternalLink size={10} />
                              </button>
                              <button 
                                onClick={(e) => { e.stopPropagation(); openMap(lead); }} 
                                className="text-slate-400 hover:text-blue-650 hover:scale-110 transition-all p-0.5 shrink-0 flex items-center justify-center cursor-pointer" 
                                title="Open Map"
                              >
                                <MapPin size={10} />
                              </button>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1">
                              <span className="text-[9px] text-slate-400 flex items-center gap-0.5 font-bold"><Star size={8} /> {lead.rating}</span>
                              {lead.price && <span className="text-[9px] text-emerald-600 font-semibold">{lead.price}</span>}
                              <OpportunityBadge lead={lead} />
                              {lead.phone && (
                                <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-1.5 py-0.2 rounded flex items-center gap-1">
                                  <Phone size={8} className="text-emerald-600" /> {lead.phone}
                                </span>
                              )}
                            </div>
                         </div>
                       </td>
                       <td className="p-2.5 md:p-3">
                         <div className="relative group/status inline-block">
                            <StatusBadge status={lead.status} />
                            <select 
                              value={lead.status}
                              onChange={(e) => onUpdateLead(lead.id, { status: e.target.value as LeadStatus })}
                              className="absolute inset-0 opacity-0 cursor-pointer"
                            >
                              <option value="new">New</option>
                              <option value="contacted">Contacted</option>
                              <option value="qualified">Qualified</option>
                              <option value="closed">Closed</option>
                            </select>
                         </div>
                       </td>
                       <td className="p-2.5 md:p-3 hidden md:table-cell">
                         <span className="text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-100 px-2.5 py-1 rounded-lg truncate max-w-[150px] inline-block shadow-2xs" title={lead.category}>{lead.category || 'Local Business'}</span>
                       </td>
                       <td className="p-2.5 md:p-3 hidden sm:table-cell">
                         <div className="flex items-center gap-2">
                            <div className="w-12 h-1 bg-slate-200 rounded-full overflow-hidden">
                               <div className="h-full bg-blue-600" style={{ width: `${lead.leadScore}%` }}></div>
                            </div>
                            <span className="text-[9px] font-bold text-slate-650">{lead.leadScore}</span>
                         </div>
                       </td>
                        <td className="p-2.5 md:p-3">
                            <div className="flex items-center gap-1.5 flex-wrap">
                               {/* Phone Button */}
                               {lead.phone ? (
                                  <button 
                                    onClick={() => {
                                      if (userSession?.role === 'trial') {
                                        setShowPaywall(true);
                                      } else {
                                        copyToClipboard(lead.phone || '');
                                        alert(`Phone copied to clipboard: ${lead.phone}`);
                                      }
                                    }}
                                    className="p-1.5 rounded bg-emerald-50 text-emerald-600 hover:bg-emerald-100 hover:scale-105 transition-all shadow-2xs cursor-pointer"
                                    title={`Call / Copy: ${lead.phone}`}
                                  >
                                    <Phone size={12} />
                                  </button>
                               ) : (
                                  <span className="p-1.5 rounded text-slate-250 cursor-not-allowed" title="No Phone Available"><Phone size={12} /></span>
                               )}

                               {/* 1-Click WhatsApp Direct Chat */}
                               {lead.phone ? (
                                  <button 
                                    onClick={() => handleWhatsAppClick(lead)}
                                    className="p-1.5 rounded bg-emerald-500 hover:bg-emerald-600 text-white hover:scale-105 transition-all shadow-2xs cursor-pointer flex items-center justify-center"
                                    title="1-Click WhatsApp Chat (Pre-loaded intro message)"
                                  >
                                    <MessageSquare size={12} />
                                  </button>
                               ) : (
                                  <span className="p-1.5 rounded text-slate-250 cursor-not-allowed" title="No Phone for WhatsApp"><MessageSquare size={12} /></span>
                               )}
                               
                               {/* Email + DNS MX Verified Dot */}
                               {lead.email ? (
                                  <button 
                                    onClick={() => {
                                      if (userSession?.role === 'trial') {
                                        setShowPaywall(true);
                                      } else {
                                        copyToClipboard(lead.email || '');
                                        alert(`Email copied to clipboard: ${lead.email}`);
                                      }
                                    }}
                                    className="p-1.5 rounded bg-rose-50 text-rose-600 hover:bg-rose-100 hover:scale-105 transition-all shadow-2xs relative cursor-pointer"
                                    title={`${lead.email} ${lead.emailVerified ? '• DNS MX Active (0% Bounce)' : ''}`}
                                  >
                                    <Mail size={12} />
                                    {lead.emailVerified && (
                                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 ring-1 ring-white absolute -top-0.5 -right-0.5" title="DNS MX Verified"></span>
                                    )}
                                  </button>
                               ) : (
                                  <span className="p-1.5 rounded text-slate-250 cursor-not-allowed" title="No Email Available"><Mail size={12} /></span>
                               )}
  
                               {/* Website Button */}
                               {lead.website ? (
                                  <button 
                                    onClick={() => {
                                      if (userSession?.role === 'trial') {
                                        setShowPaywall(true);
                                      } else {
                                        window.open(lead.website, '_blank');
                                      }
                                    }}
                                    className="p-1.5 rounded bg-blue-50 text-blue-655 hover:bg-blue-100 hover:scale-105 transition-all shadow-2xs cursor-pointer"
                                    title={lead.website}
                                  >
                                    <Globe size={12} />
                                  </button>
                               ) : (
                                  <button 
                                    onClick={() => {
                                      if (userSession?.role === 'trial') {
                                        setShowPaywall(true);
                                      } else {
                                        window.open(`https://www.google.com/search?q=${encodeURIComponent(lead.name + ' ' + (lead.address || ''))}`, '_blank');
                                      }
                                    }}
                                    className="p-1.5 rounded bg-slate-50 text-slate-400 hover:bg-slate-100 hover:scale-105 transition-all shadow-2xs cursor-pointer"
                                    title="Search Google for Website"
                                  >
                                    <Globe size={12} className="opacity-60" />
                                  </button>
                               )}

                               {/* Quick Pitch Action Buttons */}
                               <div className="h-4 w-px bg-slate-200 mx-0.5 hidden sm:block"></div>
                               <button
                                 onClick={() => handleGenerateOutreach(lead, 'email')}
                                 className="px-2 py-1 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[9px] font-black uppercase tracking-wider transition-all flex items-center gap-1 shadow-2xs cursor-pointer"
                                 title="Generate Unique WhatsApp Script"
                               >
                                 <MessageSquare size={10} />
                                 <span className="hidden xl:inline">WhatsApp Script</span>
                               </button>
                               <button
                                 onClick={() => handleGenerateOutreach(lead, 'script')}
                                 className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-[9px] font-black uppercase tracking-wider transition-all flex items-center gap-1 shadow-2xs cursor-pointer"
                                 title="Generate Cold Call Script"
                               >
                                 <PhoneCall size={10} />
                                 <span className="hidden xl:inline">Call Script</span>
                               </button>
                            </div>
                        </td>
                   </tr>
                ))}
              </tbody>
            </table>
          ) : (
            // GRID VIEW (Compact, Minimal & Space-Saving Cards)
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-2.5 p-3">
              {filteredLeads.map(lead => (
                 <div 
                   key={lead.id} 
                   className={`bg-white border rounded-xl p-3 hover:border-blue-400 hover:shadow-sm transition-all group flex flex-col justify-between select-none ${selectedIds.has(lead.id) ? 'border-blue-500 bg-blue-50/20 shadow-xs' : 'border-slate-200 shadow-2xs'}`}
                   onMouseDown={() => handlePressStart(lead.id)}
                   onMouseUp={() => handlePressEnd(lead.id)}
                   onMouseLeave={() => handlePressEnd(lead.id)}
                   onTouchStart={() => handlePressStart(lead.id)}
                   onTouchEnd={() => handlePressEnd(lead.id)}
                   onTouchMove={() => handlePressEnd(lead.id)}
                 >
                    {/* Top Section */}
                    <div>
                      <div className="flex items-start justify-between gap-1">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1">
                            <h3 
                              onClick={() => setInspectingLead(lead)}
                              className="font-black text-xs text-slate-900 hover:text-blue-600 transition-colors truncate font-headline cursor-pointer" 
                              title={`Inspect ${lead.name}`}
                            >
                              {lead.name}
                            </h3>
                            {lead.isFavorite && <Star size={8} className="text-yellow-500 fill-yellow-500 shrink-0" />}
                          </div>
                          
                          {/* Sub-row: Category, Rating & No-Website Logo */}
                          <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-slate-400">
                            {lead.category && (
                              <span className="truncate uppercase font-bold text-[9px] tracking-wider text-slate-400 max-w-[110px]">
                                {lead.category}
                              </span>
                            )}
                            {lead.rating && (
                              <span className="text-amber-500 font-bold flex items-center gap-0.5 shrink-0 text-[10px]">
                                ★ {lead.rating}
                                {lead.reviewCount && <span className="text-slate-400 font-normal">({lead.reviewCount})</span>}
                              </span>
                            )}
                            <OpportunityBadge lead={lead} />
                          </div>
                        </div>

                        {/* Quick Corner Actions */}
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button 
                            onClick={(e) => { e.stopPropagation(); openMap(lead); }} 
                            className="text-slate-400 hover:text-blue-600 transition-colors p-1 rounded-md hover:bg-slate-100" 
                            title="Open Google Maps"
                          >
                            <MapPin size={11} />
                          </button>
                          <button 
                            onClick={(e) => { e.stopPropagation(); setInspectingLead(lead); }} 
                            className="text-slate-400 hover:text-blue-600 transition-colors p-1 rounded-md hover:bg-slate-100" 
                            title="Inspect Lead Drawer"
                          >
                            <ExternalLink size={11} />
                          </button>
                        </div>
                      </div>

                      {/* Contact Info (Only Render What Actually Exists) */}
                      <div className="mt-2 space-y-1">
                        {lead.phone ? (
                          <div 
                            className="flex items-center justify-between gap-1 text-[11px] text-slate-700 font-mono font-medium hover:text-emerald-700 transition-colors cursor-pointer group/copy py-0.5"
                            onClick={() => {
                              copyToClipboard(lead.phone || '');
                              alert(`Copied phone: ${lead.phone}`);
                            }}
                            title="Click to copy phone"
                          >
                            <span className="flex items-center gap-1.5 truncate">
                              <Phone size={10} className="text-slate-400 shrink-0" />
                              <span className="truncate">{lead.phone}</span>
                            </span>
                            <Copy size={9} className="opacity-0 group-hover/copy:opacity-100 text-slate-400 shrink-0" />
                          </div>
                        ) : (
                          <div className="text-[10px] text-slate-300 italic flex items-center gap-1 py-0.5">
                            <Phone size={10} className="opacity-40" /> No Phone
                          </div>
                        )}

                        {lead.email && (
                          <div 
                            className="flex items-center gap-1.5 text-[11px] text-slate-600 truncate hover:text-blue-600 transition-colors cursor-pointer py-0.5"
                            onClick={() => {
                              copyToClipboard(lead.email || '');
                              alert(`Copied email: ${lead.email}`);
                            }}
                            title={lead.email}
                          >
                            <Mail size={10} className="text-slate-400 shrink-0" />
                            <span className="truncate">{lead.email}</span>
                          </div>
                        )}

                        {lead.website && (
                          <div 
                            className="flex items-center gap-1.5 text-[11px] text-blue-600 truncate hover:underline transition-colors cursor-pointer py-0.5"
                            onClick={() => window.open(lead.website, '_blank')}
                            title={lead.website}
                          >
                            <Globe size={10} className="text-blue-400 shrink-0" />
                            <span className="truncate">{lead.website.replace(/^https?:\/\/(www\.)?/, '')}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Bottom Action Row: Status + Direct Actions */}
                    <div className="flex items-center justify-between pt-2 mt-2.5 border-t border-slate-100 gap-1.5">
                      <div className="relative group/status inline-block shrink-0">
                        <StatusBadge status={lead.status} />
                        <select 
                          value={lead.status} 
                          onChange={(e) => onUpdateLead(lead.id, { status: e.target.value as LeadStatus })}
                          className="absolute inset-0 opacity-0 cursor-pointer"
                        >
                          <option value="new">New</option>
                          <option value="contacted">Contacted</option>
                          <option value="qualified">Qualified</option>
                          <option value="closed">Closed</option>
                        </select>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {lead.phone && (
                          <>
                            <a
                              href={`tel:${lead.phone.replace(/[^0-9+]/g, '')}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                onUpdateLead(lead.id, { status: 'contacted' });
                              }}
                              className="p-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 transition-all shadow-2xs cursor-pointer flex items-center justify-center"
                              title={`Direct Call: ${lead.phone}`}
                            >
                              <Phone size={10} />
                            </a>

                            <button 
                              onClick={(e) => { e.stopPropagation(); handleWhatsAppClick(lead); }}
                              className="p-1.5 rounded-lg bg-[#25D366] hover:bg-[#20bd5a] text-white shadow-2xs transition-all cursor-pointer flex items-center justify-center"
                              title="1-Click WhatsApp Direct Chat"
                            >
                              <MessageSquare size={10} />
                            </button>
                          </>
                        )}

                        <button 
                          onClick={(e) => { e.stopPropagation(); handleGenerateOutreach(lead, 'email'); }}
                          className="px-2 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-[9px] uppercase tracking-wider transition-all shadow-2xs cursor-pointer flex items-center gap-0.5"
                          title="Generate Cold Email Pitch"
                        >
                          <FileText size={9} />
                          <span>Pitch</span>
                        </button>

                        <button 
                          onClick={(e) => { e.stopPropagation(); handleGenerateOutreach(lead, 'script'); }}
                          className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[9px] uppercase tracking-wider transition-all shadow-2xs cursor-pointer flex items-center gap-0.5"
                          title="Generate Cold Call Script"
                        >
                          <PhoneCall size={9} />
                          <span>Script</span>
                        </button>
                      </div>
                    </div>
                 </div>
              ))}
            </div>
          )
        )}
      </div>

      {/* 4. Power Prospecting Sequencer ("Speed Dial & Outreach") Floating Dock */}
      {isSequencerOpen && filteredLeads.length > 0 && (() => {
        const safeIdx = Math.min(Math.max(0, sequencerIndex), filteredLeads.length - 1);
        const currentLead = filteredLeads[safeIdx];
        if (!currentLead) return null;

        const hasSite = Boolean(currentLead.website && currentLead.website.trim().length > 3);

        return (
          <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-full max-w-3xl px-3 animate-in slide-in-from-bottom-4 duration-200">
            <div className="bg-white/95 backdrop-blur-md border border-slate-200 shadow-2xl rounded-2xl p-3 sm:px-4 sm:py-2.5 text-slate-800 flex flex-col gap-2">
              
              {/* Minimal Slim Top Header: Counter, Mobile, Pitch, Mark Contacted, Close */}
              <div className="flex items-center justify-between text-xs pb-1.5 border-b border-slate-100 gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>
                  <span className="font-bold text-slate-800 font-mono text-xs shrink-0">
                    {safeIdx + 1}/{filteredLeads.length}
                  </span>
                  {currentLead.phone && (
                    <>
                      <span className="text-slate-300">·</span>
                      <span className="text-[11px] font-semibold text-slate-600 font-mono truncate">
                        {currentLead.phone}
                      </span>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => handleGenerateOutreach(currentLead, 'email')}
                    className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[11px] font-bold transition-all flex items-center gap-1 active:scale-95 cursor-pointer"
                    title="Generate Email Pitch"
                  >
                    <FileText size={11} />
                    <span>Pitch</span>
                  </button>

                  <button
                    onClick={() => {
                      onUpdateLead(currentLead.id, { status: currentLead.status === 'contacted' ? 'qualified' : 'contacted' });
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer border ${
                      currentLead.status === 'contacted'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                        : currentLead.status === 'qualified'
                        ? 'bg-blue-50 border-blue-200 text-blue-700'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                    title="Toggle CRM Status"
                  >
                    <Check size={11} />
                    <span>{currentLead.status === 'new' ? 'Mark Contacted' : currentLead.status}</span>
                  </button>

                  <button
                    onClick={() => setIsSequencerOpen(false)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer ml-1"
                    title="Close Sequencer (Esc)"
                  >
                    <X size={13} />
                  </button>
                </div>
              </div>

              {/* Lead Info & Compact Actions */}
              <div className="flex items-center justify-between gap-3 pt-0.5">
                {/* Left: Essential Lead Details Only */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h3 
                      onClick={() => setInspectingLead(currentLead)}
                      className="font-black text-sm text-slate-900 hover:text-blue-600 transition-colors truncate cursor-pointer font-headline" 
                      title="Inspect Lead Details"
                    >
                      {currentLead.name}
                    </h3>
                    <button
                      onClick={() => setInspectingLead(currentLead)}
                      className="text-slate-400 hover:text-blue-600 transition-colors p-0.5 cursor-pointer shrink-0"
                      title="Inspect Drawer"
                    >
                      <ExternalLink size={12} />
                    </button>
                  </div>

                  <div className="flex items-center gap-2 mt-0.5 flex-wrap text-xs">
                    {currentLead.rating && (
                      <span className="text-[11px] font-bold text-amber-500 flex items-center gap-0.5 shrink-0">
                        <Star size={11} fill="currentColor" /> {currentLead.rating}
                        {currentLead.reviewCount && <span className="text-slate-400 font-normal">({currentLead.reviewCount})</span>}
                      </span>
                    )}
                    {!hasSite && (
                      <span 
                        className="relative inline-flex items-center justify-center w-5 h-5 rounded-md bg-rose-50 border border-rose-200/80 text-rose-600 shrink-0 cursor-help"
                        title="High Opportunity: Missing Website"
                      >
                        <Globe size={11} className="text-rose-500" />
                        <span className="absolute w-3.5 h-[1.5px] bg-rose-600 rotate-45 rounded-full pointer-events-none"></span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Right: Quick Action Call, WhatsApp & Stepper */}
                <div className="flex items-center gap-1.5 shrink-0">
                  {currentLead.phone && (
                    <>
                      <a
                        href={`tel:${currentLead.phone.replace(/[^0-9+]/g, '')}`}
                        onClick={() => {
                          onUpdateLead(currentLead.id, { status: 'contacted' });
                        }}
                        className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold transition-all flex items-center gap-1 shadow-sm active:scale-95 cursor-pointer shrink-0"
                        title={`Direct Phone Call: ${currentLead.phone}`}
                      >
                        <Phone size={11} />
                        <span>Call</span>
                      </a>

                      <button
                        onClick={() => handleWhatsAppClick(currentLead)}
                        className="px-3 sm:px-3.5 py-1.5 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm active:scale-95 cursor-pointer shrink-0"
                        title="1-Click Direct WhatsApp (Pre-filled Script)"
                      >
                        <MessageSquare size={12} />
                        <span>WhatsApp</span>
                      </button>
                    </>
                  )}

                  {/* Minimal Compact Prev / Next Controls */}
                  <div className="flex items-center gap-1 pl-1.5 border-l border-slate-200">
                    <button
                      onClick={() => setSequencerIndex(i => Math.max(0, i - 1))}
                      disabled={safeIdx === 0}
                      className="p-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-30 text-slate-700 transition-all cursor-pointer"
                      title="Previous Lead (Left Arrow)"
                    >
                      <ChevronLeft size={14} />
                    </button>
                    <button
                      onClick={() => setSequencerIndex(i => Math.min(filteredLeads.length - 1, i + 1))}
                      disabled={safeIdx >= filteredLeads.length - 1}
                      className="px-2.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-30 text-white font-bold text-xs transition-all flex items-center gap-1 shadow-sm cursor-pointer active:scale-95"
                      title="Next Lead (Right Arrow)"
                    >
                      <span>Next</span>
                      <ChevronRight size={13} />
                    </button>
                  </div>
                </div>
              </div>

            </div>
          </div>
        );
      })()}

      {/* 5. Interactive Lead Inspector Drawer */}
      <LeadDrawer
        lead={inspectingLead}
        isOpen={Boolean(inspectingLead)}
        onClose={() => setInspectingLead(null)}
        onUpdateLead={onUpdateLead}
        onGenerateOutreach={handleGenerateOutreach}
        onWhatsAppClick={handleWhatsAppClick}
      />

      {/* 6. Floating SandeshYaar Local AI Sales Agent (Ollama) */}
      <SalesAgentChat leads={leads} />
    </div>
  );
};

export default DataGrid;
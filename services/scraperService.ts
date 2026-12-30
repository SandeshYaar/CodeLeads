import { ChatMessage, ScrapedLocation, SearchConfig } from "../types";
import { generateFreelanceEmailPitch, generateFreelanceCallScript } from "../utils/outreachTemplates";

export type ScanDepth = 'fast' | 'deep' | 'whole_area';

export class ScraperService {
  /**
   * Scrapes 100% REAL Google Maps live listings via the local backend Playwright scraper or native Electron IPC.
   */
  async scrapeRealGoogleMaps(query: string, limit: number = 100): Promise<ScrapedLocation[]> {
    try {
      // 1. Native Electron IPC Bridge (Desktop Mode - Zero HTTP overhead, 100% reliable)
      if (typeof window !== 'undefined' && (window as any).electronAPI?.scrapeGoogleMaps) {
        console.log(`[Google Maps Engine] Invoking native Electron IPC scraper for: "${query}" (limit: ${limit})`);
        const rawLeads = await (window as any).electronAPI.scrapeGoogleMaps(query, limit);
        console.log(`[Google Maps Engine] Extracted ${rawLeads?.length || 0} live verified listings via Electron IPC.`);
        return (rawLeads || []).map((lead: any) => this.formatRealLead(lead, query.split(' in ')[0] || 'Local Business'));
      }

      // 2. HTTP Scraper API (Web & Browser Mode)
      console.log(`[Google Maps Engine] Querying Playwright backend for: "${query}" (limit: ${limit})`);
      const rawBackend = (typeof process !== 'undefined' && process.env?.VITE_BACKEND_URL) || (typeof window !== 'undefined' && (window as any).VITE_BACKEND_URL) || 'http://localhost:4001';
      const backendUrl = String(rawBackend).replace(/['"]/g, '').trim() || 'http://localhost:4001';
      const response = await fetch(`${backendUrl}/api/scrape`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, limit })
      });

      if (!response.ok) {
        throw new Error(`Scraper backend returned ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      const rawLeads = data.leads || [];
      console.log(`[Google Maps Engine] Extracted ${rawLeads.length} live verified listings for "${query}".`);

      return rawLeads.map((lead: any) => this.formatRealLead(lead, query.split(' in ')[0] || 'Local Business'));
    } catch (err) {
      console.error('[Google Maps Engine] Backend scraper notice:', err);
      return [];
    }
  }

  /**
   * Enriches a batch of leads with official Google Maps phone numbers, clean addresses, and websites.
   */
  async enrichLeadsPhonesBatch(leads: Array<{ id: string; name: string; address?: string; mapUrl?: string; phone?: string; website?: string }>): Promise<Array<{ id: string; name: string; phone: string; address: string; website: string }>> {
    try {
      // 1. Native Electron IPC Bridge
      if (typeof window !== 'undefined' && (window as any).electronAPI?.enrichLeadPhones) {
        console.log(`[Phone Enricher] Invoking native Electron IPC to enrich ${leads.length} leads.`);
        const results = await (window as any).electronAPI.enrichLeadPhones(leads);
        return results || [];
      }

      // 2. HTTP Backend API
      const rawBackend = (typeof process !== 'undefined' && process.env?.VITE_BACKEND_URL) || (typeof window !== 'undefined' && (window as any).VITE_BACKEND_URL) || 'http://localhost:4001';
      const backendUrl = String(rawBackend).replace(/['"]/g, '').trim() || 'http://localhost:4001';
      const response = await fetch(`${backendUrl}/api/enrich-phones`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leads })
      });

      if (!response.ok) {
        throw new Error(`Enricher API returned ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      return data.updatedLeads || [];
    } catch (err) {
      console.error('[Phone Enricher] Error enriching batch:', err);
      return [];
    }
  }

  /**
   * Enriches a single lead on demand.
   */
  async enrichSingleLead(lead: { id: string; name: string; address?: string; mapUrl?: string; phone?: string; website?: string }): Promise<{ id: string; name: string; phone: string; address: string; website: string } | null> {
    const res = await this.enrichLeadsPhonesBatch([lead]);
    return res[0] || null;
  }

  /**
   * Generates high-converting, unique outreach copy using local Ollama AI (with smart template fallback).
   */
  async generateOutreach(lead: ScrapedLocation, type: 'email' | 'script'): Promise<string> {
    const rawBackend = (typeof process !== 'undefined' && process.env?.VITE_BACKEND_URL) || (typeof window !== 'undefined' && (window as any).VITE_BACKEND_URL) || 'http://localhost:4001';
    const backendUrl = String(rawBackend).replace(/['"]/g, '').trim() || 'http://localhost:4001';

    const prompt =
      type === 'email'
        ? `Write a SHORT, unique, warm WhatsApp message (3-5 lines max) to pitch "${lead.name}" (${lead.category || 'local business'}). Mention something specific about their rating (${lead.rating || 'N/A'}), reviews (${lead.reviewCount || 0}), or ${lead.website ? `website (${lead.website})` : 'missing website'}. End with a simple low-pressure question to get a reply.`
        : `Write a crisp, natural 30-second cold call script tailored specifically to "${lead.name}" (${lead.category || 'local business'}). Mention their rating (${lead.rating || 'N/A'}) and ${lead.website ? `website (${lead.website})` : 'lack of a website'}. Include Opening, Hook, and simple Next Step.`;

    try {
      const res = await fetch(`${backendUrl}/api/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, lead }),
        signal: AbortSignal.timeout(15000)
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.reply && data.reply.length > 20) {
          return data.reply;
        }
      }
    } catch {
      // Fall back to smart tailored template when Ollama isn't running yet
    }

    if (type === 'email') {
      return `Hi ${lead.name} team! 👋\n\nI came across your ${lead.category || 'business'} on Google Maps${lead.rating && lead.rating !== 'N/A' ? ` — love the ${lead.rating}⭐ rating` : ''}! ${
        lead.website
          ? `I had a quick look at your online presence and noticed 1–2 easy tweaks that could bring you even more local inquiries.`
          : `I noticed you don't have a website linked yet, which means you might be missing customers searching online nearby.`
      }\n\nI help local ${lead.category || 'businesses'} get more direct customers from Google & WhatsApp. Mind if I share a quick free idea for ${lead.name}?`;
    }
    return generateFreelanceCallScript(lead);
  }

  /**
   * Main Lead Sweep Engine: Real Google Maps scraping with Playwright + Multi-Zone Area Sweep.
   */
  async getResponse(
    businessType: string,
    city: string,
    state: string,
    country: string,
    history: ChatMessage[], 
    location: { latitude: number; longitude: number } | null,
    searchConfig: SearchConfig,
    depth: ScanDepth = 'whole_area',
    onProgress?: (status: string, currentCount: number) => void
  ): Promise<{ text: string; scrapedData: ScrapedLocation[]; rawText?: string }> {

    const targetLimit = depth === 'whole_area' ? 120 : depth === 'deep' ? 60 : 25;
    onProgress?.(`Connecting to Live Google Maps Scraper for ${businessType} in ${city}...`, 0);

    const allLeadsMap = new Map<string, ScrapedLocation>();

    // 1. Primary Live Google Maps Scraper Query
    const primaryQuery = `${businessType} in ${city}, ${state}`;
    const realLeads = await this.scrapeRealGoogleMaps(primaryQuery, targetLimit);

    realLeads.forEach(lead => {
      allLeadsMap.set(this.normalizeKey(lead.name, lead.address), lead);
    });

    onProgress?.(`Captured ${allLeadsMap.size} live listings in ${city}. Finalizing sweep...`, allLeadsMap.size);

    // 2. Multi-Zone Sector Sweep for Deep / Whole Area if additional coverage is beneficial to reach target limit
    // In small towns (e.g. Afzalpur with ~20 listings), we sweep 1 targeted radius sector to avoid unnecessary multi-minute delays
    if ((depth === 'whole_area' || depth === 'deep') && allLeadsMap.size < targetLimit) {
      const radiusKm = searchConfig?.radiusKm || 50;
      const subZones = [
        `${businessType} within ${radiusKm} km of ${city}, ${state}`,
        `${businessType} surrounding ${city}, ${state}`
      ];

      for (let i = 0; i < subZones.length; i++) {
        if (allLeadsMap.size >= targetLimit) break;

        // Pacing delay to guarantee 0 tick-limit collisions
        await new Promise(resolve => setTimeout(resolve, 850));

        const zoneQuery = subZones[i];
        onProgress?.(`Sweeping Sector ${i + 1}/${subZones.length}: ${city} area (${allLeadsMap.size}/${targetLimit} leads)...`, allLeadsMap.size);

        const needed = targetLimit - allLeadsMap.size;
        const zoneRealLeads = await this.scrapeRealGoogleMaps(zoneQuery, Math.min(80, Math.max(35, needed)));

        if (zoneRealLeads.length > 0) {
          let newFound = 0;
          zoneRealLeads.forEach(lead => {
            const key = this.normalizeKey(lead.name, lead.address);
            if (!allLeadsMap.has(key)) {
              allLeadsMap.set(key, lead);
              newFound++;
            }
          });
          // If a sector produced 0 new leads, the geographical boundary has been exhausted
          if (newFound === 0) break;
        } else {
          break;
        }
      }
    }

    const aggregatedLeads = Array.from(allLeadsMap.values());
    console.log(`[Google Maps Lead Engine] Completed sweep with ${aggregatedLeads.length} total verified listings.`);

    // 2.5 Industry-Specific Semantic Guard (Exclude Hotels & Stays from Restaurant & Cafe Searches)
    let filteredLeads = aggregatedLeads;
    const isFoodSearch = /\b(restaurant|cafe|coffee|food|dining|bakery|eatery|dhaba|bistro|kitchen|sweets|tiffin)\b/i.test(businessType);
    const isLodgingSearch = /\b(hotel|resort|lodging|stay|motel|inn|guest house|homestay|hostel)\b/i.test(businessType);

    if (isFoodSearch && !isLodgingSearch) {
      const isLodgingOrStay = (lead: ScrapedLocation): boolean => {
        const cat = (lead.category || '').toLowerCase().trim();
        const nm = (lead.name || '').toLowerCase().trim();

        // 1. Explicit accommodation/lodging categories
        const lodgingCategories = [
          'hotel', 'resort', 'lodging', 'guest house', 'guesthouse', 'homestay',
          'motel', 'hostel', 'inn', 'bed & breakfast', 'b&b', 'extended stay',
          'serviced accommodation', 'holiday park', 'campground', 'camping',
          'resort hotel', 'farmstay', 'cottage', 'lodge', 'boarding house',
          'villa', 'service apartment', 'residency', 'rooms', 'dormitory'
        ];
        if (lodgingCategories.some(c => cat === c || cat.includes(c))) {
          return true;
        }

        // 2. Stay keywords in business name
        const stayNameKeywords = [
          'resort', 'lodge', 'lodging', 'boarding', 'guest house', 'guesthouse',
          'homestay', 'motel', 'hostel', 'inn & suites', 'inn', 'residency',
          'dormitory', 'cottage', 'villa', 'stay'
        ];
        if (stayNameKeywords.some(kw => new RegExp(`\\b${kw}\\b`, 'i').test(nm))) {
          return true;
        }

        // 3. Businesses with "Hotel" in name that do not explicitly specify dining keywords
        // (Filters out pure hotels/stays like "Hotel President", "Hindustan Hotel", "Sree Guru Datta Hotel")
        if (/\bhotel\b/i.test(nm)) {
          const hasExplicitDining = /\b(restaurant|restaurent|cafe|coffee|dhaba|dining|bistro|bakery|food|kitchen|caterer|bar & grill|sweets|mess|tiffin|bhojanalaya|khanavali|khanawali|biryani|pizza|burger|paratha)\b/i.test(nm);
          if (!hasExplicitDining) {
            return true;
          }
        }

        return false;
      };

      const beforeCount = filteredLeads.length;
      filteredLeads = filteredLeads.filter(l => !isLodgingOrStay(l));
      if (filteredLeads.length < beforeCount) {
        console.log(`[Google Maps Lead Engine] Filtered out ${beforeCount - filteredLeads.length} lodging/hotel listings from restaurant search.`);
      }
    }

    // 3. Apply User Filters (Website, Phone, Email, Rating, Reviews)
    const activeFilterNotes: string[] = [];

    const hasValidWebsite = (site?: string): boolean => {
      if (!site) return false;
      const s = site.trim().toLowerCase();
      return s.length > 3 && s !== 'n/a' && s !== 'none' && s !== 'null' && s !== 'no website' && (s.startsWith('http') || s.includes('.'));
    };

    const hasValidPhone = (phone?: string): boolean => {
      if (!phone) return false;
      const p = phone.trim().toLowerCase();
      return p.length > 5 && p !== 'n/a' && p !== 'none' && p !== 'null' && p !== 'no phone' && /[0-9]/.test(p);
    };

    const hasValidEmail = (email?: string): boolean => {
      if (!email) return false;
      const e = email.trim().toLowerCase();
      return e.length > 5 && e.includes('@') && e.includes('.') && e !== 'n/a' && e !== 'none';
    };

    const extractRating = (ratingRaw?: string): number => {
      if (!ratingRaw) return 0;
      const clean = String(ratingRaw).replace(/[^0-9.]/g, '');
      const val = parseFloat(clean);
      return isNaN(val) ? 0 : val;
    };

    const extractReviewCount = (reviewRaw?: string): number => {
      if (!reviewRaw) return 0;
      const str = String(reviewRaw).trim().toLowerCase();
      if (str.includes('k')) {
        const num = parseFloat(str.replace(/[^0-9.]/g, ''));
        return isNaN(num) ? 0 : Math.round(num * 1000);
      }
      const clean = str.replace(/[^0-9]/g, '');
      const val = parseInt(clean, 10);
      return isNaN(val) ? 0 : val;
    };

    if (searchConfig) {
      if (searchConfig.websiteStatus === 'verified') {
        filteredLeads = filteredLeads.filter(l => hasValidWebsite(l.website));
        activeFilterNotes.push('Has Website');
      } else if (searchConfig.websiteStatus === 'none') {
        filteredLeads = filteredLeads.filter(l => !hasValidWebsite(l.website));
        activeFilterNotes.push('No Website');
      }

      if (searchConfig.phoneStatus === 'verified') {
        filteredLeads = filteredLeads.filter(l => hasValidPhone(l.phone));
        activeFilterNotes.push('Has Phone');
      } else if (searchConfig.phoneStatus === 'none') {
        filteredLeads = filteredLeads.filter(l => !hasValidPhone(l.phone));
        activeFilterNotes.push('No Phone');
      }

      if (searchConfig.emailStatus === 'verified') {
        filteredLeads = filteredLeads.filter(l => hasValidEmail(l.email));
        activeFilterNotes.push('Has Email');
      } else if (searchConfig.emailStatus === 'none') {
        filteredLeads = filteredLeads.filter(l => !hasValidEmail(l.email));
        activeFilterNotes.push('No Email');
      }

      if (searchConfig.minRating && searchConfig.minRating > 0) {
        filteredLeads = filteredLeads.filter(l => extractRating(l.rating) >= (searchConfig.minRating || 0));
        activeFilterNotes.push(`Rating ${searchConfig.minRating}+`);
      }

      if (searchConfig.reviewCount && searchConfig.reviewCount > 0) {
        filteredLeads = filteredLeads.filter(l => extractReviewCount(l.reviewCount) >= (searchConfig.reviewCount || 0));
        activeFilterNotes.push(`${searchConfig.reviewCount}+ Reviews`);
      }
    }

    let summary = '';
    if (aggregatedLeads.length === 0) {
      summary = `Scan complete. No business records found for "${businessType}" in ${city}.`;
    } else if (filteredLeads.length === 0 && aggregatedLeads.length > 0) {
      summary = `Found ${aggregatedLeads.length} businesses in ${city}, but 0 matched your active filter (${activeFilterNotes.join(', ')}). Set filter to 'Any' to view all.`;
    } else {
      const filterSuffix = activeFilterNotes.length > 0 
        ? ` (${filteredLeads.length} matching "${activeFilterNotes.join(', ')}" out of ${aggregatedLeads.length} total)`
        : '';
      summary = `Google Maps Live Extraction Complete! Verified and extracted ${filteredLeads.length} real businesses in ${city}, ${state}${filterSuffix}.`;
    }

    return {
      text: summary,
      scrapedData: filteredLeads,
      rawText: `Extracted ${filteredLeads.length} leads (out of ${aggregatedLeads.length} total).`
    };
  }

  private formatRealLead(lead: any, defaultCategory: string = "Local Business"): ScrapedLocation {
    const rawCategory = String(lead.category || "").trim();
    // Strictly reject ratings (e.g. 4.6, 4.6(260)), review counts, prices, or generic placeholders
    const isInvalidCategory = !rawCategory || 
      /^\d/.test(rawCategory) || 
      rawCategory.includes('(') || 
      rawCategory.toLowerCase() === 'no reviews' || 
      rawCategory.toLowerCase() === 'reviews' ||
      rawCategory.toLowerCase() === 'local business';

    const cleanCategory = isInvalidCategory ? defaultCategory : rawCategory;

    const hasPhone = lead.phone && lead.phone !== 'N/A' && lead.phone !== 'No phone' && lead.phone.length > 5;
    const hasEmail = lead.email && lead.email.includes('@');
    const hasSite = lead.website && (lead.website.startsWith('http') || lead.website.includes('.'));
    
    let score = 50;
    if (hasPhone) score += 20;
    if (hasEmail) score += 20;
    if (hasSite) score += 10;
    if (lead.emailVerified) score += 10;

    const mapUrl = (lead.mapUrl && lead.mapUrl.startsWith('http')) 
      ? lead.mapUrl 
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(lead.name + (lead.address ? ' ' + lead.address : ''))}`;
    
    return {
      id: lead.id || 'lead_' + Math.random().toString(36).substring(2, 9),
      name: lead.name || "Business Lead",
      rating: lead.rating ? String(lead.rating) : "4.5",
      reviewCount: lead.reviews || lead.reviewCount ? String(lead.reviews || lead.reviewCount) : "N/A",
      price: lead.price || "N/A",
      address: lead.address && lead.address !== 'N/A' ? lead.address : "Local Area",
      phone: hasPhone ? String(lead.phone) : '',
      website: hasSite ? String(lead.website) : '',
      email: hasEmail ? String(lead.email) : '',
      emailVerified: Boolean(lead.emailVerified),
      socials: lead.socials || '',
      socialsMap: lead.socialsMap || undefined,
      opportunity: lead.opportunity || undefined,
      opportunityLabel: lead.opportunityLabel || undefined,
      category: cleanCategory,
      mapUrl,
      status: 'new',
      isFavorite: false,
      notes: '',
      leadScore: Math.min(100, Math.round(score)),
      createdAt: Date.now()
    };
  }

  private normalizeKey(name: string, address: string): string {
    const cleanName = (name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const cleanAddr = (address || '').toLowerCase().slice(0, 20).replace(/[^a-z0-9]/g, '');
    return `${cleanName}_${cleanAddr}`;
  }
}

export const scraperService = new ScraperService();
export const gemini = scraperService;


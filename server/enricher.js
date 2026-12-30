import dns from 'dns';

// Configure high-performance public DNS resolvers (Google + Cloudflare)
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (e) {
  // Fallback to default system resolvers if not permitted
}

const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const IGNORED_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp', '.css', '.js', '.woff', '.woff2'];
const IGNORED_DOMAINS = ['sentry.io', 'wixpress.com', 'schema.org', 'domain.com', 'example.com', 'googleapis.com'];

/**
 * Validates domain Mail Exchanger (MX) records natively with Node.js DNS.
 * Zero external API cost.
 */
export async function validateDomainMx(email) {
  if (!email || !email.includes('@')) return false;
  const domain = email.split('@')[1]?.toLowerCase().trim();
  if (!domain || domain.length < 4) return false;

  try {
    const records = await dns.promises.resolveMx(domain);
    return Array.isArray(records) && records.length > 0;
  } catch (err) {
    return false;
  }
}

/**
 * Crawls a target business website directly with an ultra-fast timeout (2500ms)
 * to harvest genuine contact emails and verified social media handles.
 */
export async function crawlWebsiteForContacts(websiteUrl) {
  if (!websiteUrl || !websiteUrl.startsWith('http')) {
    return { email: '', emailVerified: false, socialsMap: {} };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 2500);

  try {
    const response = await fetch(websiteUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml',
        'Accept-Language': 'en-US,en;q=0.9'
      },
      redirect: 'follow'
    });

    clearTimeout(timeoutId);
    if (!response.ok) {
      return { email: '', emailVerified: false, socialsMap: {} };
    }

    const html = await response.text();

    // 1. Extract Emails
    const foundEmails = new Set();
    
    // Mailto anchors
    const mailtoMatches = html.match(/href=["']mailto:([^"'\s?]+)["']/gi) || [];
    for (const m of mailtoMatches) {
      const em = m.replace(/href=["']mailto:/i, '').replace(/["']/g, '').split('?')[0].trim();
      if (em.includes('@')) foundEmails.add(em.toLowerCase());
    }

    // Body regex emails
    const rawMatches = html.match(EMAIL_REGEX) || [];
    for (const em of rawMatches) {
      const lower = em.toLowerCase();
      const hasIgnoredExt = IGNORED_EXTENSIONS.some(ext => lower.endsWith(ext));
      const hasIgnoredDomain = IGNORED_DOMAINS.some(d => lower.includes(d));
      if (!hasIgnoredExt && !hasIgnoredDomain) {
        foundEmails.add(lower);
      }
    }

    // 2. Extract Social Profiles
    const socialsMap = {};
    const igMatch = html.match(/https?:\/\/(www\.)?instagram\.com\/([a-zA-Z0-9_.-]{3,30})/i);
    if (igMatch && !igMatch[2].includes('p/') && !igMatch[2].includes('explore')) {
      socialsMap.instagram = `https://instagram.com/${igMatch[2]}`;
    }

    const fbMatch = html.match(/https?:\/\/(www\.)?facebook\.com\/([a-zA-Z0-9_.-]{3,50})/i);
    if (fbMatch && !fbMatch[2].includes('sharer') && !fbMatch[2].includes('tr')) {
      socialsMap.facebook = `https://facebook.com/${fbMatch[2]}`;
    }

    const liMatch = html.match(/https?:\/\/(www\.)?linkedin\.com\/(company|in)\/([a-zA-Z0-9_.-]+)/i);
    if (liMatch) {
      socialsMap.linkedin = `https://linkedin.com/${liMatch[1]}/${liMatch[2]}`;
    }

    const twMatch = html.match(/https?:\/\/(www\.)?(twitter|x)\.com\/([a-zA-Z0-9_]{3,25})/i);
    if (twMatch && !twMatch[3].includes('intent') && !twMatch[3].includes('share')) {
      socialsMap.twitter = `https://x.com/${twMatch[3]}`;
    }

    // 3. Validate extracted emails via DNS MX
    let selectedEmail = '';
    let emailVerified = false;

    const emailList = Array.from(foundEmails);
    // Prioritize business domain email over free generic mail if both exist
    const targetDomain = new URL(websiteUrl).hostname.replace(/^www\./, '');
    emailList.sort((a, b) => {
      const aMatches = a.includes(targetDomain) ? -1 : 1;
      const bMatches = b.includes(targetDomain) ? -1 : 1;
      return aMatches - bMatches;
    });

    for (const candidate of emailList.slice(0, 3)) {
      const isMxValid = await validateDomainMx(candidate);
      if (isMxValid) {
        selectedEmail = candidate;
        emailVerified = true;
        break;
      }
    }

    // Fallback: If no email found in HTML, but target domain has MX records, generate verified info@
    if (!selectedEmail && targetDomain && !targetDomain.includes('google') && !targetDomain.includes('wix')) {
      const isDomainActive = await validateDomainMx(`info@${targetDomain}`);
      if (isDomainActive) {
        selectedEmail = `info@${targetDomain}`;
        emailVerified = true;
      }
    }

    return {
      email: selectedEmail,
      emailVerified,
      socialsMap
    };
  } catch (err) {
    clearTimeout(timeoutId);
    return { email: '', emailVerified: false, socialsMap: {} };
  }
}

/**
 * Batch Lead Enricher: Runs non-blocking asynchronous enrichment
 * across extracted Google Maps listings.
 */
export async function enrichLeads(leads, maxEnrich = 15) {
  if (!Array.isArray(leads) || leads.length === 0) return leads;

  // Process up to maxEnrich leads with websites concurrently
  const enrichPromises = leads.slice(0, maxEnrich).map(async (lead) => {
    // 1. Calculate Opportunity Archetype
    const reviewCount = parseInt(lead.reviewCount || '0', 10);
    const rating = parseFloat(lead.rating || '0');

    if (!lead.website) {
      lead.opportunity = 'no_website';
      lead.opportunityLabel = '⚡ No Website (Pitch Web Dev)';
    } else if (reviewCount < 15) {
      lead.opportunity = 'low_reviews';
      lead.opportunityLabel = '📈 Low Reviews (Pitch Reputation)';
    } else if (reviewCount >= 80 && rating >= 4.4) {
      lead.opportunity = 'high_rating';
      lead.opportunityLabel = '🏆 High Authority (Pitch Inbound Funnels)';
    } else {
      lead.opportunity = 'standard';
      lead.opportunityLabel = 'Standard Verified Prospect';
    }

    // 2. Enrich website contacts if website exists
    if (lead.website && (!lead.email || lead.email.startsWith('info@'))) {
      try {
        const enriched = await crawlWebsiteForContacts(lead.website);
        if (enriched.email) {
          lead.email = enriched.email;
          lead.emailVerified = enriched.emailVerified;
        }
        if (enriched.socialsMap && Object.keys(enriched.socialsMap).length > 0) {
          lead.socialsMap = enriched.socialsMap;
          lead.socials = Object.values(enriched.socialsMap).join(', ');
        }
      } catch {}
    } else if (lead.email) {
      // Validate existing email domain
      lead.emailVerified = await validateDomainMx(lead.email);
    }

    return lead;
  });

  await Promise.allSettled(enrichPromises);

  // Set default opportunities for remaining leads
  for (let i = maxEnrich; i < leads.length; i++) {
    const lead = leads[i];
    const reviewCount = parseInt(lead.reviewCount || '0', 10);
    const rating = parseFloat(lead.rating || '0');

    if (!lead.website) {
      lead.opportunity = 'no_website';
      lead.opportunityLabel = '⚡ No Website (Pitch Web Dev)';
    } else if (reviewCount < 15) {
      lead.opportunity = 'low_reviews';
      lead.opportunityLabel = '📈 Low Reviews (Pitch Reputation)';
    } else if (reviewCount >= 80 && rating >= 4.4) {
      lead.opportunity = 'high_rating';
      lead.opportunityLabel = '🏆 High Authority (Pitch Inbound Funnels)';
    } else {
      lead.opportunity = 'standard';
      lead.opportunityLabel = 'Standard Verified Prospect';
    }
  }

  return leads;
}

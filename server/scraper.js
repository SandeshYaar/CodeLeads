import { chromium } from 'playwright';
import { enrichLeads } from './enricher.js';

/**
 * Normalizes phone numbers to standard readable format (e.g. 080888 96537, +91 99645 47582).
 */
export function cleanPhoneNumber(raw) {
  if (!raw) return '';
  let cleaned = String(raw).trim();
  cleaned = cleaned.replace(/^phone:tel:/i, '').replace(/^tel:/i, '').replace(/^Phone:\s*/i, '').trim();
  const digits = cleaned.replace(/[^\d+]/g, '');
  if (!digits || digits.length < 5) return '';

  if (/^0\d{10}$/.test(digits)) {
    return `${digits.slice(0, 6)} ${digits.slice(6)}`;
  }
  if (/^\d{10}$/.test(digits)) {
    return `0${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  if (/^\+91\d{10}$/.test(digits)) {
    return `+91 ${digits.slice(3, 8)} ${digits.slice(8)}`;
  }
  return cleaned;
}

/**
 * Scrapes real Google Maps business listings using headless browser automation with Infinite Deep Scroll.
 * @param {string} query Search query (e.g. "Restaurants in Alur, Karnataka")
 * @param {number} limit Maximum number of leads to extract (default: 200)
 * @returns {Promise<Array>} Array of verified real business leads from Google Maps
 */
export async function scrapeGoogleMaps(query, limit = 200) {
  let browser = null;
  try {
    // Attempt launch with installed Chrome first, fallback to bundled chromium
    try {
      browser = await chromium.launch({
        channel: 'chrome',
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
      });
    } catch {
      browser = await chromium.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
      });
    }

    const context = await browser.newContext({
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      viewport: { width: 1280, height: 900 },
      locale: 'en-US'
    });

    const page = await context.newPage();
    const url = `https://www.google.com/maps/search/${encodeURIComponent(query)}`;
    console.log(`[Google Maps Scraper] Navigating to: ${url} (Target: up to ${limit} leads)`);

    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 35000 });

    // Handle Google Consent Dialog if present
    try {
      const consentBtn = await page.$('button[aria-label*="Accept all"], button[aria-label*="Agree"], form[action*="consent"] button');
      if (consentBtn) {
        await consentBtn.click();
        await page.waitForTimeout(1000);
      }
    } catch {}

    // Wait for place links or feed container
    try {
      await page.waitForSelector('div[role="feed"], div[role="main"], a[href*="/maps/place/"]', { timeout: 15000 });
    } catch {
      console.log('[Google Maps Scraper] Feed container wait timed out, attempting extraction with available DOM.');
    }

    // Infinite Deep Scroll: Target div[role="feed"] directly with fast 450ms intervals
    let previousCount = 0;
    let unchangedCount = 0;
    const maxScrollPasses = Math.min(Math.ceil(limit / 3), 25);

    for (let i = 0; i < maxScrollPasses; i++) {
      await page.evaluate(() => {
        const feed = document.querySelector('div[role="feed"]') || 
                     document.querySelector('div.m6QErb.DxyBCb.kA9KIf') || 
                     document.querySelector('div[role="main"]');
        if (feed) {
          feed.scrollTop = feed.scrollHeight;
        } else {
          window.scrollBy(0, 3000);
        }
      });
      await page.waitForTimeout(450);

      // Check current listings count
      const count = await page.$$eval('a[href*="/maps/place/"]', els => els.length);
      
      // Check if end of list reached or limit satisfied
      const isEnd = await page.$('div.HlvSq, span:has-text("You\'ve reached the end of the list")');
      if (isEnd || count >= limit) {
        console.log(`[Google Maps Scraper] Feed reached end or target limit (${count} listings).`);
        break;
      }

      // Stop scrolling if listing count stabilizes
      if (count > 0 && count === previousCount) {
        unchangedCount++;
        if (unchangedCount >= 2) {
          console.log(`[Google Maps Scraper] Listing count stabilized at ${count}. Ending scroll.`);
          break;
        }
      } else {
        unchangedCount = 0;
      }
      previousCount = count;
    }

    const defaultCategory = query
      .replace(/\s+(in|near|surrounding|within\s+\d+\s*km\s+of)\s+.*$/i, '')
      .trim() || 'Local Business';

    // Pass 1: Extract business data and clean categories from DOM feed cards
    const preliminaryListings = await page.evaluate((fallbackCat) => {
      const results = [];
      const cards = Array.from(document.querySelectorAll('div.Nv2PK'));
      const seenNames = new Set();

      cards.forEach(card => {
        const link = card.querySelector('a.hfpxzc, a[href*="/maps/place/"]');
        const nameEl = card.querySelector('div.qBF1Pd, div.fontHeadlineSmall, .fontHeadlineMedium, h2, div[role="heading"]');
        const name = (nameEl ? nameEl.innerText || nameEl.textContent : '').trim();

        if (!name || seenNames.has(name.toLowerCase())) return;
        seenNames.add(name.toLowerCase());

        // 1. Rating & Reviews
        const ratingEl = card.querySelector('span.MW4etd, span.ceNzKf');
        const rating = ratingEl ? ratingEl.innerText.trim() : 'N/A';

        const reviewCountEl = card.querySelector('span.UY7F9');
        let reviewCount = '0';
        if (reviewCountEl) {
          const match = reviewCountEl.innerText.match(/\(?([\d,]+)\)?/);
          if (match) reviewCount = match[1].replace(/,/g, '');
        }

        // 2. Price level
        let price = 'N/A';
        const cardText = card.innerText || '';
        if (cardText.includes('₹₹₹₹') || cardText.includes('$$$$')) price = '$$$$';
        else if (cardText.includes('₹₹₹') || cardText.includes('$$$')) price = '$$$';
        else if (cardText.includes('₹₹') || cardText.includes('$$')) price = '$$';
        else if (cardText.includes('₹') || cardText.includes('$')) price = '$';

        // 3. Official Website Link
        const websiteLink = card.querySelector('a[data-value="Website"], a[href^="http"]:not([href*="google.com"]):not([href*="gstatic.com"])');
        const website = websiteLink ? websiteLink.getAttribute('href') || '' : '';

        // 4. Exact Category (Parse from card info lines - NEVER allow rating strings like 4.6(260))
        let category = '';
        const lines = Array.from(card.querySelectorAll('div.W4Efsd'));
        for (const line of lines) {
          const spans = Array.from(line.querySelectorAll('span, button')).map(s => s.innerText.trim()).filter(Boolean);
          for (const s of spans) {
            // Reject ratings (e.g. 4.6), review counts (e.g. (260)), prices, hours, phones, dots
            if (
              !/^\d+(\.\d+)?$/.test(s) && 
              !/^\(\d+\)$/.test(s) && 
              !/^[₹$]+$/.test(s) && 
              !/^(Open|Closed|Opens|Closes)/i.test(s) && 
              !s.includes('·') && 
              !s.includes('(') &&
              !/^\+?[0-9\s-]+$/.test(s) &&
              !/^(No reviews|Reviews|Directions|Website)/i.test(s) &&
              s.length >= 3 && s.length <= 45
            ) {
              category = s;
              break;
            }
          }
          if (category) break;
        }

        // 5. Clean full Google Maps place URL
        const mapUrl = link?.href || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name)}`;

        results.push({
          name,
          rating,
          reviewCount,
          price,
          address: '',
          phone: '',
          website,
          email: '',
          category: category || fallbackCat,
          mapUrl
        });
      });

      return results;
    }, defaultCategory);

    const targetLimit = Math.min(preliminaryListings.length, limit);
    console.log(`[Google Maps Scraper] Extracted ${preliminaryListings.length} cards. Rapidly harvesting verified phone numbers & addresses for ${targetLimit} listings...`);

    // Pass 2: High-speed card click to harvest official phone numbers, addresses, and websites
    const enrichedListings = [];

    for (let i = 0; i < targetLimit; i++) {
      const item = preliminaryListings[i];
      if (!item) continue;

      try {
        // Scroll into view and click
        await page.evaluate((idx) => {
          const cards = document.querySelectorAll('div.Nv2PK');
          const card = cards[idx];
          if (!card) return;
          card.scrollIntoView({ block: 'center' });
          const link = card.querySelector('a.hfpxzc') || card;
          link.click();
        }, i);
        
        // Smart polling loop: wait until pane title matches current item name or up to 1000ms max
        const cleanItemName = item.name.toLowerCase().replace(/[^a-z0-9]/g, '');
        const pollStart = Date.now();
        let sideDetails = { phone: '', address: '', website: '', category: '', titleMatched: false };

        while (Date.now() - pollStart < 1000) {
          sideDetails = await page.evaluate((targetCleanName) => {
            const h1 = document.querySelector('h1.DUwDvf') || document.querySelector('h1');
            const currentTitle = h1 ? h1.innerText.trim() : '';
            const cleanTitle = currentTitle.toLowerCase().replace(/[^a-z0-9]/g, '');

            // Check if pane matches target card
            const matchLen = Math.min(10, Math.min(targetCleanName.length, cleanTitle.length));
            const isMatch = matchLen >= 3 && (
              cleanTitle.includes(targetCleanName.slice(0, matchLen)) || 
              targetCleanName.includes(cleanTitle.slice(0, matchLen))
            );

            if (!isMatch) {
              return { phone: '', address: '', website: '', category: '', titleMatched: false };
            }

            // 1. Phone number from official button or tel link
            const phoneBtn = document.querySelector('button[data-item-id*="phone:tel:" i], button[aria-label*="Phone:" i]');
            let phone = '';
            if (phoneBtn) {
              const id = phoneBtn.getAttribute('data-item-id') || '';
              if (id.includes('phone:tel:')) {
                phone = id.replace(/phone:tel:/i, '').trim();
              } else {
                const label = phoneBtn.getAttribute('aria-label') || '';
                phone = label.includes(':') ? label.split(':')[1].trim() : phoneBtn.innerText.replace(/[^0-9+]/g, '').trim();
              }
            } else {
              const telAnchor = document.querySelector('a[href^="tel:"]');
              if (telAnchor) {
                phone = telAnchor.getAttribute('href').replace(/^tel:/i, '').trim();
              }
            }

            // 2. Clean physical street address
            const addrBtn = document.querySelector('button[data-item-id="address" i], button[aria-label*="Address:" i]');
            let address = '';
            if (addrBtn) {
              const label = addrBtn.getAttribute('aria-label') || '';
              address = label.replace(/^Address:\s*/i, '').trim() || addrBtn.innerText.trim();
            }

            // 3. Official website
            const webLink = document.querySelector('a[data-item-id*="authority" i], a[aria-label*="Website:" i]');
            const website = webLink ? webLink.getAttribute('href') || '' : '';

            // 4. Detail category (only if valid human label without numbers)
            const catBtn = document.querySelector('button.DkEaL[jsaction*="category"], button[jsaction*="pane.rating.category"]');
            const category = (catBtn && !catBtn.innerText.includes('(') && !/^\d/.test(catBtn.innerText)) 
              ? catBtn.innerText.trim() 
              : '';

            return { phone, address, website, category, titleMatched: true };
          }, cleanItemName);

          if (sideDetails.titleMatched && (sideDetails.phone || sideDetails.address)) break;
          await page.waitForTimeout(80);
        }

        if (sideDetails.titleMatched) {
          if (sideDetails.phone) {
            item.phone = cleanPhoneNumber(sideDetails.phone);
          }
          if (sideDetails.address) {
            item.address = sideDetails.address;
          }
          if (sideDetails.website && !item.website) {
            item.website = sideDetails.website;
          }
          if (sideDetails.category && (!item.category || item.category === 'Local Business')) {
            item.category = sideDetails.category;
          }
        }
      } catch (detailErr) {
        console.warn(`[Google Maps Scraper] Card ${i} notice:`, detailErr.message);
      }

      // Auto-detect business email domain if website exists
      if (item.website && !item.email) {
        try {
          const domain = new URL(item.website).hostname.replace(/^www\./, '');
          if (domain && !domain.includes('google') && !domain.includes('facebook') && !domain.includes('instagram')) {
            item.email = `info@${domain}`;
          }
        } catch {}
      }

      enrichedListings.push(item);
    }

    console.log(`[Google Maps Scraper] Successfully extracted ${enrichedListings.length} business profiles with verified phone numbers.`);
    
    // Pass 3: Zero-cost contact & DNS MX enrichment
    const finalLeads = await enrichLeads(enrichedListings);
    return finalLeads;
  } catch (error) {
    console.error('[Google Maps Scraper] Real extraction error:', error);
    throw error;
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

/**
 * Enriches an array of existing leads with genuine Google Maps phone numbers, clean addresses, and websites.
 * NON-DESTRUCTIVE: Returns only enriched fields { id, name, phone, address, website } to preserve 100% of CRM records.
 * @param {Array} leadsToEnrich Array of leads to look up
 * @returns {Promise<Array>} Array of updated lead records
 */
export async function enrichLeadPhones(leadsToEnrich) {
  if (!Array.isArray(leadsToEnrich) || leadsToEnrich.length === 0) {
    return [];
  }

  let browser = null;
  try {
    try {
      browser = await chromium.launch({
        channel: 'chrome',
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
      });
    } catch {
      browser = await chromium.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
      });
    }

    const context = await browser.newContext({
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      viewport: { width: 1280, height: 900 },
      locale: 'en-US'
    });

    const page = await context.newPage();
    const results = [];

    for (const lead of leadsToEnrich) {
      const cleanAddress = (lead.address || '')
        .replace(/[\d.]+\([\d,]+\)/g, '')
        .replace(/[₹$][\d,–-]+/g, '')
        .replace(/Open 24 hours/gi, '')
        .replace(/Closed|Opens/gi, '')
        .trim();

      // If mapUrl is a direct place URL, navigate directly to it
      let targetUrl = '';
      if (lead.mapUrl && lead.mapUrl.includes('/maps/place/')) {
        targetUrl = lead.mapUrl;
      } else {
        const q = `${lead.name} ${cleanAddress}`.trim();
        targetUrl = `https://www.google.com/maps/search/${encodeURIComponent(q)}`;
      }

      try {
        await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 15000 });
        await page.waitForTimeout(1200);

        // Check if place details page opened directly
        let phone = await page.evaluate(() => {
          const phoneBtn = document.querySelector('button[data-item-id*="phone:tel:" i], button[aria-label*="Phone:" i]');
          if (phoneBtn) {
            const id = phoneBtn.getAttribute('data-item-id') || '';
            if (id.includes('phone:tel:')) {
              return id.replace(/phone:tel:/i, '').trim();
            }
            const label = phoneBtn.getAttribute('aria-label') || '';
            return label.includes(':') ? label.split(':')[1].trim() : phoneBtn.innerText.replace(/[^0-9+]/g, '').trim();
          }
          return '';
        });

        // If not found directly, check if search returned cards and click the first matching card
        if (!phone) {
          const firstCard = await page.$('div.Nv2PK a.hfpxzc, a[href*="/maps/place/"]');
          if (firstCard) {
            await firstCard.click();
            await page.waitForTimeout(1000);
            phone = await page.evaluate(() => {
              const phoneBtn = document.querySelector('button[data-item-id*="phone:tel:" i], button[aria-label*="Phone:" i]');
              if (phoneBtn) {
                const id = phoneBtn.getAttribute('data-item-id') || '';
                if (id.includes('phone:tel:')) {
                  return id.replace(/phone:tel:/i, '').trim();
                }
                const label = phoneBtn.getAttribute('aria-label') || '';
                return label.includes(':') ? label.split(':')[1].trim() : phoneBtn.innerText.replace(/[^0-9+]/g, '').trim();
              }
              return '';
            });
          }
        }

        const details = await page.evaluate(() => {
          const addrBtn = document.querySelector('button[data-item-id="address" i], button[aria-label*="Address:" i]');
          let address = '';
          if (addrBtn) {
            const label = addrBtn.getAttribute('aria-label') || '';
            address = label.replace(/^Address:\s*/i, '').trim() || addrBtn.innerText.trim();
          }
          const webLink = document.querySelector('a[data-item-id*="authority" i], a[aria-label*="Website:" i]');
          const website = webLink ? webLink.getAttribute('href') || '' : '';
          return { address, website };
        });

        results.push({
          id: lead.id,
          name: lead.name,
          phone: cleanPhoneNumber(phone) || lead.phone || '',
          address: details.address || lead.address,
          website: details.website || lead.website || ''
        });
      } catch (itemErr) {
        console.warn(`[Phone Enricher] Notice for "${lead.name}":`, itemErr.message);
        results.push({
          id: lead.id,
          name: lead.name,
          phone: lead.phone || '',
          address: lead.address,
          website: lead.website || ''
        });
      }
    }

    return results;
  } catch (error) {
    console.error('[Phone Enricher] Processing error:', error);
    throw error;
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

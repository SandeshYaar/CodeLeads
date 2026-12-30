import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STORAGE_FILE = path.join(__dirname, '..', 'db', 'storage.json');
const TARGET_EMAIL = 'local@leading1.app';

const QUERIES = [
  // 1. Bengaluru Food Hubs
  { query: 'Restaurants in Koramangala Bengaluru', city: 'Bengaluru' },
  { query: 'Cafes in Indiranagar Bengaluru', city: 'Bengaluru' },
  { query: 'Restaurants in Jayanagar Bengaluru', city: 'Bengaluru' },
  { query: 'Cafes in Whitefield Bengaluru', city: 'Bengaluru' },
  { query: 'Restaurants in HSR Layout Bengaluru', city: 'Bengaluru' },
  { query: 'Restaurants in Malleshwaram Bengaluru', city: 'Bengaluru' },
  { query: 'Restaurants in JP Nagar Bengaluru', city: 'Bengaluru' },
  { query: 'Cafes in MG Road Bengaluru', city: 'Bengaluru' },
  { query: 'Restaurants in Electronic City Bengaluru', city: 'Bengaluru' },

  // 2. Mysuru
  { query: 'Restaurants in Gokulam Mysuru', city: 'Mysuru' },
  { query: 'Cafes in Mysuru Karnataka', city: 'Mysuru' },
  { query: 'Restaurants in Jayalakshmipuram Mysuru', city: 'Mysuru' },
  { query: 'Vegetarian restaurants in Mysuru', city: 'Mysuru' },

  // 3. Mangaluru
  { query: 'Restaurants in Hampankatta Mangaluru', city: 'Mangaluru' },
  { query: 'Cafes in Kadri Mangaluru', city: 'Mangaluru' },
  { query: 'Seafood restaurants in Mangaluru', city: 'Mangaluru' },

  // 4. Hubballi-Dharwad
  { query: 'Restaurants in Vidyanagar Hubballi', city: 'Hubballi' },
  { query: 'Cafes in Hubballi Karnataka', city: 'Hubballi' },
  { query: 'Restaurants in Dharwad Karnataka', city: 'Dharwad' },

  // 5. Belagavi
  { query: 'Restaurants in Tilakwadi Belagavi', city: 'Belagavi' },
  { query: 'Cafes in Belagavi Karnataka', city: 'Belagavi' },

  // 6. Kalaburagi
  { query: 'Restaurants in Station Road Kalaburagi', city: 'Kalaburagi' },
  { query: 'Restaurants in Sedam Road Kalaburagi', city: 'Kalaburagi' },

  // 7. Udupi & Manipal
  { query: 'Restaurants in Tiger Circle Manipal', city: 'Manipal' },
  { query: 'Cafes in Manipal Karnataka', city: 'Manipal' },
  { query: 'Restaurants in Car Street Udupi', city: 'Udupi' },

  // 8. Shivamogga
  { query: 'Restaurants in Durgigudi Shivamogga', city: 'Shivamogga' },

  // 9. Davanagere
  { query: 'Restaurants in PB Road Davanagere', city: 'Davanagere' },

  // 10. Ballari
  { query: 'Restaurants in Gandhi Nagar Ballari', city: 'Ballari' },

  // 11. Tumakuru
  { query: 'Restaurants in BH Road Tumakuru', city: 'Tumakuru' },

  // 12. Hassan
  { query: 'Restaurants in BM Road Hassan', city: 'Hassan' },

  // 13. Chikmagalur
  { query: 'Cafes in Chikmagalur Karnataka', city: 'Chikmagalur' },
  { query: 'Restaurants in IG Road Chikmagalur', city: 'Chikmagalur' }
];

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

function isStrictlyRestaurantOrCafe(lead) {
  const cat = (lead.category || '').toLowerCase();
  const name = (lead.name || '').toLowerCase();

  const lodgingKeywords = ['hotel', 'lodging', 'resort', 'motel', 'hostel', 'inn', 'homestay', 'guest house', 'dormitory', 'paying guest', 'serviced apartment', 'cottage'];
  const foodKeywords = ['restaurant', 'cafe', 'coffee', 'bakery', 'diner', 'eatery', 'bistro', 'dhaba', 'fast food', 'food', 'pizza', 'burger', 'biryani', 'ice cream', 'sweets', 'tea', 'tiffin', 'meals', 'kitchen', 'chaat', 'bar & grill', 'pub', 'brewery'];

  const catIsLodging = lodgingKeywords.some(kw => cat.includes(kw));
  const catIsFood = foodKeywords.some(kw => cat.includes(kw));

  // If category specifically says lodging and not food -> discard
  if (catIsLodging && !catIsFood) return false;

  // If business name has explicit stay/resort/hostel keywords -> discard
  if (/(\bresort\b|\blodge\b|\bhostel\b|\bhomestay\b|\bguest house\b|\bboarding\b|\bmotel\b|\bserviced apartment\b)/i.test(name)) {
    return false;
  }

  // Address sanity check: Must not be outside Karnataka if address is present
  const addr = (lead.address || '').toLowerCase();
  const otherStates = ['maharashtra', 'tamil nadu', 'kerala', 'andhra pradesh', 'telangana', 'delhi', 'gujarat', 'mumbai', 'chennai', 'hyderabad', 'pune'];
  if (otherStates.some(st => addr.includes(st))) return false;

  return true;
}

function loadStorage() {
  try {
    if (fs.existsSync(STORAGE_FILE)) {
      return JSON.parse(fs.readFileSync(STORAGE_FILE, 'utf-8'));
    }
  } catch (err) {
    console.error('Error reading storage.json:', err);
  }
  return { users: [], leads: [], payments: [] };
}

function saveStorage(storage) {
  try {
    fs.writeFileSync(STORAGE_FILE, JSON.stringify(storage, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error writing storage.json:', err);
  }
}

async function harvest() {
  console.log('====================================================');
  console.log(`🚀 Starting Karnataka Restaurant & Cafe Lead Harvester`);
  console.log(`🎯 Target Account: ${TARGET_EMAIL}`);
  console.log(`📍 Total Planned Queries: ${QUERIES.length}`);
  console.log('====================================================\n');

  const storage = loadStorage();
  let existingLeads = storage.leads || [];

  // Track seen IDs and normalized names
  const seenMap = new Set();
  existingLeads.forEach(l => {
    const key = `${(l.name || '').toLowerCase().replace(/[^a-z0-9]/g, '')}_${(l.address || '').toLowerCase().slice(0, 15).replace(/[^a-z0-9]/g, '')}`;
    seenMap.add(key);
  });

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
    let totalHarvestedThisRun = 0;
    let totalPhonesThisRun = 0;

    for (let qIdx = 0; qIdx < QUERIES.length; qIdx++) {
      const { query, city } = QUERIES[qIdx];
      console.log(`\n[${qIdx + 1}/${QUERIES.length}] 🔍 Query: "${query}" (${city})`);

      try {
        const url = `https://www.google.com/maps/search/${encodeURIComponent(query)}`;
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 35000 });

        // Handle Google consent if any
        try {
          const consentBtn = await page.$('button[aria-label*="Accept all"], button[aria-label*="Agree"]');
          if (consentBtn) await consentBtn.click();
        } catch {}

        try {
          await page.waitForSelector('div[role="feed"], div[role="main"], a[href*="/maps/place/"]', { timeout: 12000 });
        } catch {}

        // Deep scroll feed
        for (let s = 0; s < 12; s++) {
          await page.evaluate(() => {
            const feed = document.querySelector('div[role="feed"]') || document.querySelector('div[role="main"]');
            if (feed) feed.scrollTop = feed.scrollHeight;
            else window.scrollBy(0, 3000);
          });
          await page.waitForTimeout(400);

          const count = await page.$$eval('a[href*="/maps/place/"]', els => els.length);
          if (count >= 30) break;
        }

        // Extract raw cards from feed
        const preliminaryListings = await page.evaluate((fallbackCity) => {
          const results = [];
          const cards = Array.from(document.querySelectorAll('div.Nv2PK'));
          const seen = new Set();

          cards.forEach(card => {
            const link = card.querySelector('a.hfpxzc, a[href*="/maps/place/"]');
            const nameEl = card.querySelector('div.qBF1Pd, div.fontHeadlineSmall, .fontHeadlineMedium, h2, div[role="heading"]');
            const name = (nameEl ? nameEl.innerText || nameEl.textContent : '').trim();
            if (!name || seen.has(name.toLowerCase())) return;
            seen.add(name.toLowerCase());

            const ratingEl = card.querySelector('span.MW4etd, span.ceNzKf');
            const rating = ratingEl ? ratingEl.innerText.trim() : '4.5';

            const reviewCountEl = card.querySelector('span.UY7F9');
            let reviewCount = '0';
            if (reviewCountEl) {
              const match = reviewCountEl.innerText.match(/\(?([\d,]+)\)?/);
              if (match) reviewCount = match[1].replace(/,/g, '');
            }

            let price = 'N/A';
            const cardText = card.innerText || '';
            if (cardText.includes('₹₹₹₹')) price = '$$$$';
            else if (cardText.includes('₹₹₹')) price = '$$$';
            else if (cardText.includes('₹₹')) price = '$$';
            else if (cardText.includes('₹')) price = '$';

            const websiteLink = card.querySelector('a[data-value="Website"], a[href^="http"]:not([href*="google.com"]):not([href*="gstatic.com"])');
            const website = websiteLink ? websiteLink.getAttribute('href') || '' : '';

            // Extract Category
            let category = '';
            const lines = Array.from(card.querySelectorAll('div.W4Efsd'));
            for (const line of lines) {
              const spans = Array.from(line.querySelectorAll('span, button')).map(s => s.innerText.trim()).filter(Boolean);
              for (const s of spans) {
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

            const mapUrl = link?.href || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name + ' ' + fallbackCity)}`;

            results.push({
              name,
              rating,
              reviewCount,
              price,
              address: `${fallbackCity}, Karnataka`,
              phone: '',
              website,
              category: category || 'Restaurant',
              mapUrl
            });
          });

          return results;
        }, city);

        console.log(`  Found ${preliminaryListings.length} raw cards. Harvesting details & phone numbers...`);

        const queryLeads = [];
        const limitPerQuery = Math.min(preliminaryListings.length, 25);

        for (let i = 0; i < limitPerQuery; i++) {
          const item = preliminaryListings[i];
          if (!item) continue;

          try {
            await page.evaluate((idx) => {
              const cards = document.querySelectorAll('div.Nv2PK');
              const card = cards[idx];
              if (!card) return;
              card.scrollIntoView({ block: 'center' });
              const link = card.querySelector('a.hfpxzc') || card;
              link.click();
            }, i);

            const cleanItemName = item.name.toLowerCase().replace(/[^a-z0-9]/g, '');
            const pollStart = Date.now();
            let sideDetails = { phone: '', address: '', website: '', category: '', titleMatched: false };

            while (Date.now() - pollStart < 900) {
              sideDetails = await page.evaluate((targetCleanName) => {
                const h1 = document.querySelector('h1.DUwDvf') || document.querySelector('h1');
                const currentTitle = h1 ? h1.innerText.trim() : '';
                const cleanTitle = currentTitle.toLowerCase().replace(/[^a-z0-9]/g, '');

                const matchLen = Math.min(10, Math.min(targetCleanName.length, cleanTitle.length));
                const isMatch = matchLen >= 3 && (
                  cleanTitle.includes(targetCleanName.slice(0, matchLen)) || 
                  targetCleanName.includes(cleanTitle.slice(0, matchLen))
                );

                if (!isMatch) {
                  return { phone: '', address: '', website: '', category: '', titleMatched: false };
                }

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
                  if (telAnchor) phone = telAnchor.getAttribute('href').replace(/^tel:/i, '').trim();
                }

                const addrBtn = document.querySelector('button[data-item-id="address" i], button[aria-label*="Address:" i]');
                let address = '';
                if (addrBtn) {
                  const label = addrBtn.getAttribute('aria-label') || '';
                  address = label.replace(/^Address:\s*/i, '').trim() || addrBtn.innerText.trim();
                }

                const webLink = document.querySelector('a[data-item-id*="authority" i], a[aria-label*="Website:" i]');
                const website = webLink ? webLink.getAttribute('href') || '' : '';

                const catBtn = document.querySelector('button.DkEaL[jsaction*="category"], button[jsaction*="pane.rating.category"]');
                const category = (catBtn && !catBtn.innerText.includes('(') && !/^\d/.test(catBtn.innerText)) 
                  ? catBtn.innerText.trim() 
                  : '';

                return { phone, address, website, category, titleMatched: true };
              }, cleanItemName);

              if (sideDetails.titleMatched && (sideDetails.phone || sideDetails.address)) break;
              await page.waitForTimeout(60);
            }

            if (sideDetails.titleMatched) {
              if (sideDetails.phone) item.phone = cleanPhoneNumber(sideDetails.phone);
              if (sideDetails.address) item.address = sideDetails.address;
              if (sideDetails.website && !item.website) item.website = sideDetails.website;
              if (sideDetails.category && (!item.category || item.category === 'Restaurant')) {
                item.category = sideDetails.category;
              }
            }
          } catch (e) {
            // Non-fatal
          }

          // Strict Filter: Only Karnataka Restaurants and Cafes
          if (!isStrictlyRestaurantOrCafe(item)) {
            continue;
          }

          // Deduplication key
          const leadKey = `${item.name.toLowerCase().replace(/[^a-z0-9]/g, '')}_${(item.address || '').toLowerCase().slice(0, 15).replace(/[^a-z0-9]/g, '')}`;
          if (seenMap.has(leadKey)) {
            continue;
          }
          seenMap.add(leadKey);

          // Calculate lead score & opportunity
          const hasPhone = Boolean(item.phone);
          const hasSite = Boolean(item.website);
          let score = 50;
          if (hasPhone) score += 30;
          if (hasSite) score += 10;
          if (parseInt(item.reviewCount || '0', 10) > 30) score += 10;

          let opportunity = 'standard';
          let opportunityLabel = 'Standard Verified Prospect';
          if (!hasSite) {
            opportunity = 'no_website';
            opportunityLabel = '⚡ No Website (Pitch Web Dev)';
          } else if (parseInt(item.reviewCount || '0', 10) < 15) {
            opportunity = 'low_reviews';
            opportunityLabel = '📈 Low Reviews (Pitch Reputation)';
          } else if (parseFloat(item.rating || '0') >= 4.4 && parseInt(item.reviewCount || '0', 10) >= 80) {
            opportunity = 'high_rating';
            opportunityLabel = '🏆 High Authority (Pitch Inbound Funnels)';
          }

          let detectedEmail = '';
          if (item.website) {
            try {
              const validUrl = item.website.startsWith('http') ? item.website : `https://${item.website}`;
              const domain = new URL(validUrl).hostname.replace(/^www\./, '');
              if (domain && !domain.includes('google') && !domain.includes('facebook') && !domain.includes('instagram')) {
                detectedEmail = `info@${domain}`;
              }
            } catch {}
          }

          const fullLead = {
            id: 'lead_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now().toString(36),
            name: item.name,
            rating: item.rating || '4.5',
            reviewCount: item.reviewCount || '0',
            price: item.price || 'N/A',
            address: item.address || `${city}, Karnataka`,
            phone: item.phone || '',
            website: item.website || '',
            email: detectedEmail,
            emailVerified: false,
            socials: '',
            category: item.category || (query.toLowerCase().includes('cafe') ? 'Cafe' : 'Restaurant'),
            mapUrl: item.mapUrl,
            opportunity,
            opportunityLabel,
            status: 'new',
            isFavorite: false,
            notes: `Harvested from ${city}, Karnataka (${item.category || 'Restaurant'})`,
            leadScore: Math.min(100, score),
            createdAt: Date.now(),
            userEmail: TARGET_EMAIL
          };

          queryLeads.push(fullLead);
          totalHarvestedThisRun++;
          if (fullLead.phone) totalPhonesThisRun++;
        }

        console.log(`  ✅ Added ${queryLeads.length} leads (${queryLeads.filter(l => l.phone).length} with verified phone numbers).`);

        // Incremental save to storage.json
        if (queryLeads.length > 0) {
          existingLeads = [...existingLeads, ...queryLeads];
          storage.leads = existingLeads;
          saveStorage(storage);
        }

      } catch (queryErr) {
        console.warn(`  ⚠️ Error on query "${query}":`, queryErr.message);
      }
    }

    // Sort leads: Verified phones at the top!
    const userLeads = existingLeads.filter(l => (l.userEmail || '').toLowerCase() === TARGET_EMAIL);
    userLeads.sort((a, b) => {
      const aHasPhone = a.phone && a.phone.trim().length > 5 ? 1 : 0;
      const bHasPhone = b.phone && b.phone.trim().length > 5 ? 1 : 0;
      if (bHasPhone !== aHasPhone) return bHasPhone - aHasPhone;
      return (b.leadScore || 0) - (a.leadScore || 0);
    });

    const otherUserLeads = existingLeads.filter(l => (l.userEmail || '').toLowerCase() !== TARGET_EMAIL);
    storage.leads = [...otherUserLeads, ...userLeads];
    saveStorage(storage);

    console.log('\n====================================================');
    console.log(`🎉 HARVEST COMPLETE!`);
    console.log(`Total Leads Added This Run: ${totalHarvestedThisRun}`);
    console.log(`Verified Phone Numbers: ${totalPhonesThisRun}`);
    console.log(`Total Leads on ${TARGET_EMAIL}: ${userLeads.length}`);
    console.log(`Phone-first sorted and saved to server/db/storage.json!`);
    console.log('====================================================\n');

  } catch (fatalErr) {
    console.error('Fatal harvest error:', fatalErr);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

harvest().catch(console.error);

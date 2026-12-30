import { chromium } from 'playwright';

async function test() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto('https://www.google.com/maps/search/Cafes%20in%20Indiranagar%20Bengaluru', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('div.Nv2PK', { timeout: 15000 });
  const cards = await page.$$('div.Nv2PK');
  console.log('Found cards:', cards.length);

  for (let i = 0; i < Math.min(cards.length, 5); i++) {
    const card = cards[i];
    const cardName = await card.$eval('div.qBF1Pd', el => el.innerText.trim());
    console.log(`\n--- Card ${i}: ${cardName}`);
    
    // Click card
    await page.evaluate((idx) => {
      const allCards = document.querySelectorAll('div.Nv2PK');
      const target = allCards[idx]?.querySelector('a.hfpxzc') || allCards[idx];
      if (target) target.click();
    }, i);

    // Wait until pane title matches cardName or changes
    let paneTitle = '';
    let phone = '';
    let address = '';

    for (let p = 0; p < 25; p++) {
      await page.waitForTimeout(100);
      const res = await page.evaluate(() => {
        const h1 = document.querySelector('h1.DUwDvf') || document.querySelector('h1');
        const phoneBtn = document.querySelector('button[data-item-id*="phone:tel:" i], button[aria-label*="Phone:" i]');
        let rawPhone = '';
        if (phoneBtn) {
          const id = phoneBtn.getAttribute('data-item-id') || '';
          if (id.includes('phone:tel:')) {
            rawPhone = id.replace(/phone:tel:/i, '').trim();
          } else {
            const label = phoneBtn.getAttribute('aria-label') || '';
            rawPhone = label.includes(':') ? label.split(':')[1].trim() : phoneBtn.innerText.replace(/[^0-9+]/g, '').trim();
          }
        }
        const addrBtn = document.querySelector('button[data-item-id="address" i], button[aria-label*="Address:" i]');
        let rawAddr = '';
        if (addrBtn) {
          const label = addrBtn.getAttribute('aria-label') || '';
          rawAddr = label.replace(/^Address:\s*/i, '').trim() || addrBtn.innerText.trim();
        }
        return {
          title: h1 ? h1.innerText.trim() : '',
          phone: rawPhone,
          address: rawAddr
        };
      });

      paneTitle = res.title;
      // Match the pane title to the clicked card name (or first 8 chars)
      const cleanCard = cardName.toLowerCase().replace(/[^a-z0-9]/g, '');
      const cleanPane = (res.title || '').toLowerCase().replace(/[^a-z0-9]/g, '');

      if (cleanPane && (cleanPane.includes(cleanCard.slice(0, 10)) || cleanCard.includes(cleanPane.slice(0, 10)))) {
        phone = res.phone;
        address = res.address;
        break;
      }
    }

    console.log(`Pane Title: "${paneTitle}" | Phone: "${phone}" | Addr: "${address.slice(0, 40)}"`);
  }

  await browser.close();
}

test().catch(console.error);

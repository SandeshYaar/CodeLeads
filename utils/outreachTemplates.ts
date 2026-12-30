/**
 * High-Converting Freelance Outreach & WhatsApp Pitch Templates
 * Short, punchy, showcases https://codehtml.in/themes/tinkus-cafe/ with Digital QR Code,
 * $0 advance guarantee, and only $99 lifetime price.
 */

export interface LeadOutreachContext {
  name: string;
  rating?: string;
  reviewCount?: string;
  website?: string;
  phone?: string;
  category?: string;
  address?: string;
}

/**
 * Intelligent greeting cleaner.
 * Avoids awkward greetings like "Hi The,", "Hi A,", "Hi Hotel,", "Hi Dr,"
 */
export function getSmartGreeting(businessName: string): string {
  if (!businessName) return 'Hi there';
  const trimmed = businessName.trim();
  const words = trimmed.split(/[\s,&-]+/).filter(Boolean);
  if (words.length === 0) return 'Hi there';

  const firstLower = words[0].toLowerCase();

  // Articles and common corporate prefixes
  if (['the', 'a', 'an'].includes(firstLower)) {
    if (words.length >= 2) {
      return `Hi ${words[0]} ${words[1]} team`;
    }
    return `Hi ${trimmed} team`;
  }

  // Titles or business types as first word
  const businessTypePrefixes = [
    'hotel', 'cafe', 'restaurant', 'bar', 'dhaba', 'shri', 'sri',
    'dr', 'dr.', 'mr', 'mr.', 'mrs', 'ms', 'm/s'
  ];
  if (businessTypePrefixes.includes(firstLower)) {
    if (words.length >= 2) {
      return `Hi ${words[0]} ${words[1]} team`;
    }
    return `Hi ${trimmed} team`;
  }

  // Capitalize first name/brand name
  const capitalized = words[0].charAt(0).toUpperCase() + words[0].slice(1);
  return `Hi ${capitalized}`;
}

/**
 * Clean phone number helper (auto-adds 91 for 10-digit Indian numbers, cleans non-digits)
 */
export function formatPhoneForWhatsApp(phone?: string): string {
  if (!phone) return '';
  let digits = phone.replace(/\D/g, '');
  if (digits.startsWith('0') && digits.length === 11) {
    digits = '91' + digits.substring(1);
  } else if (digits.length === 10) {
    digits = '91' + digits;
  }
  return digits;
}

/**
 * Generates the short, punchy WhatsApp message showcasing the Tinkus Cafe theme,
 * Digital QR code customer feature, and $99 lifetime price with $0 upfront.
 */
export function generateFreelanceWhatsAppMessage(lead: LeadOutreachContext): string {
  const cleanName = (lead.name || 'your business').trim();
  const greeting = getSmartGreeting(cleanName);
  const hasSite = Boolean(lead.website && lead.website.trim().length > 3);
  const ratingText = lead.rating ? ` (${lead.rating}★)` : '';
  
  // Format currency context based on phone
  const digits = (lead.phone || '').replace(/\D/g, '');
  const isIndian = digits.startsWith('91') && digits.length >= 12;
  const priceDisplay = isIndian ? 'only $99 (₹7,999)' : 'only $99';

  if (!hasSite) {
    return `${greeting},

Came across ${cleanName} on Google Maps${ratingText} — loved your reviews, but noticed you don't have an official website or digital menu yet.

I'm a freelance web designer. You can have a modern website like this:
👉 https://codehtml.in/themes/tinkus-cafe/

It includes a dynamic Digital QR Code your customers can scan on-site — instantly setting you way ahead of local competitors!

This small effort takes zero work from your side and it's ${priceDisplay} (lifetime, no monthly fees). Plus, $0 in advance — you only pay once it's done and if you like it.

Can I put together a quick free preview for ${cleanName} today?`;
  }

  return `${greeting},

Came across ${cleanName} on Google Maps${ratingText} — love your customer reviews!

I'm a freelance web designer. I help local businesses upgrade to a fast mobile website with customer QR codes like this:
👉 https://codehtml.in/themes/tinkus-cafe/

Customers can scan the QR code on-site to view your digital menu & direct booking, setting you way ahead of competitors.

This small upgrade is ${priceDisplay} (one-time lifetime price, zero monthly fees) with $0 in advance — you only pay once the work is done and if you love it.

Open to seeing a quick free preview for ${cleanName}?`;
}

/**
 * Generates the cold email pitch.
 */
export function generateFreelanceEmailPitch(lead: LeadOutreachContext): string {
  const cleanName = (lead.name || 'Business Owner').trim();
  const greeting = getSmartGreeting(cleanName);
  const ratingText = lead.rating ? ` (${lead.rating}★)` : '';
  const digits = (lead.phone || '').replace(/\D/g, '');
  const isIndian = digits.startsWith('91') && digits.length >= 12;
  const priceDisplay = isIndian ? '$99 (₹7,999)' : '$99';

  return `Subject: Modern website & digital QR code for ${cleanName}

${greeting},

I came across ${cleanName} on Google Maps${ratingText} and loved your customer reviews.

I am an independent freelance web designer. You can have a fast modern website with a dynamic digital QR code like this live demo:
👉 https://codehtml.in/themes/tinkus-cafe/

Your customers can simply scan the QR code on-site to view your digital menu and direct booking — instantly setting you ahead of local competitors.

This small effort takes zero work from your side:
• ${priceDisplay} for the complete website (one-time lifetime price, zero hidden charges, NO monthly fees)
• $0 Advance Payment: You pay nothing upfront
• 100% Satisfaction: You only pay once the website is completely done and only if you love the result.

Can I put together a free demo preview for ${cleanName} this week?

Best regards,
Independent Freelance Web Designer
Live Demo: https://codehtml.in/themes/tinkus-cafe/
Direct WhatsApp / Phone: Available upon reply`;
}

/**
 * Generates cold call / voice script.
 */
export function generateFreelanceCallScript(lead: LeadOutreachContext): string {
  const cleanName = (lead.name || 'Business').trim();

  return `=== B2B FREELANCE CALL & VOICE SCRIPT: ${cleanName.toUpperCase()} ===

[OPENER - 20 SECONDS]
"Hi, I'm calling with a quick inquiry for the owner or manager at ${cleanName}.

I saw your Google Maps listing with great reviews, but noticed you don't have an official website or digital QR menu set up yet.

I'm a freelance web designer. I build modern websites with customer QR codes like https://codehtml.in/themes/tinkus-cafe/ so your customers can scan and order directly, setting you ahead of local competitors."

[THE NO-RISK OFFER]
"This small effort takes zero work from you — it's only $99 lifetime with no recurring fees, and $0 advance. You only pay after it's live and only if you love it."

[THE CLOSE]
"Can I send you a quick 30-second WhatsApp preview link for ${cleanName}? No obligations at all."`;
}

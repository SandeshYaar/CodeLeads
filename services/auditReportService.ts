import { jsPDF } from 'jspdf';
import { ScrapedLocation } from '../types';

export interface AgencyInfo {
  name: string;
  email?: string;
  phone?: string;
  website?: string;
}

export const auditReportService = {
  calculateScore(lead: ScrapedLocation): { score: number; grade: string; color: [number, number, number] } {
    let score = 20; // Base score for having an indexed Maps pin

    const hasSite = Boolean(lead.website && lead.website.trim().length > 3);
    const revCount = parseInt(lead.reviewCount || '0', 10);
    const rating = parseFloat(lead.rating || '0');

    if (hasSite) score += 30;
    
    if (rating >= 4.7) score += 25;
    else if (rating >= 4.2) score += 18;
    else if (rating >= 3.5) score += 10;
    else score += 5;

    if (revCount >= 100) score += 25;
    else if (revCount >= 40) score += 18;
    else if (revCount >= 15) score += 10;
    else score += 4;

    if (lead.phone && lead.phone !== 'N/A') score += 10;
    if (lead.email) score += 10;

    score = Math.min(100, Math.max(15, score));

    if (score >= 80) return { score, grade: 'Strong Authority (Optimization Needed)', color: [16, 185, 129] };
    if (score >= 50) return { score, grade: 'Moderate (High Conversion Gap)', color: [245, 158, 11] };
    return { score, grade: 'Critical Gaps (Immediate Fix Needed)', color: [239, 68, 68] };
  },

  generatePdf(lead: ScrapedLocation, agency: AgencyInfo): jsPDF {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const pageWidth = 210;
    const { score, grade, color } = this.calculateScore(lead);
    const revCount = parseInt(lead.reviewCount || '0', 10);
    const hasSite = Boolean(lead.website && lead.website.trim().length > 3);
    const cleanDate = new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });

    // 1. Top Header Background (Dark Modern Theme)
    doc.setFillColor(15, 23, 42); // #0F172A
    doc.rect(0, 0, pageWidth, 38, 'F');

    // Accent line
    doc.setFillColor(37, 99, 235); // Blue #2563EB
    doc.rect(0, 38, pageWidth, 2, 'F');

    // Header Title
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.text('EXECUTIVE DIGITAL AUDIT & GROWTH ROADMAP', 14, 16);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(148, 163, 184); // Slate 400
    doc.text(`CONFIDENTIAL REPORT • PREPARED BY ${agency.name.toUpperCase()}`, 14, 23);

    // Header Right Details
    doc.setFontSize(8);
    doc.setTextColor(203, 213, 225);
    doc.text(`Date: ${cleanDate}`, pageWidth - 14, 16, { align: 'right' });
    doc.text(`Audit ID: CL-AUD-${Math.random().toString(36).substring(2, 8).toUpperCase()}`, pageWidth - 14, 23, { align: 'right' });
    if (agency.website) {
      doc.text(agency.website, pageWidth - 14, 30, { align: 'right' });
    }

    // 2. Business Overview Card
    let y = 48;
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(14, y, pageWidth - 28, 28, 3, 3, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(14, y, pageWidth - 28, 28, 3, 3, 'S');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(15, 23, 42);
    doc.text(lead.name.substring(0, 45), 20, y + 10);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    const catText = `Category: ${lead.category || 'Local Business'}  |  Location: ${(lead.address || 'Local Area').substring(0, 50)}`;
    doc.text(catText, 20, y + 18);

    const contactText = `Phone: ${lead.phone || 'Not Listed'}  |  Website: ${hasSite ? lead.website : 'NO WEBSITE DETECTED'}`;
    doc.text(contactText, 20, y + 24);

    // 3. Health Score Section
    y += 35;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('1. GOOGLE MAPS & REPUTATION HEALTH INDEX', 14, y);

    y += 4;
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(14, y, pageWidth - 28, 30, 3, 3, 'FD');

    // Score Circle / Box
    doc.setFillColor(color[0], color[1], color[2]);
    doc.roundedRect(20, y + 5, 20, 20, 2, 2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(255, 255, 255);
    doc.text(`${score}`, 30, y + 18, { align: 'center' });

    // Score Text
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(grade, 46, y + 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`Rating: ${lead.rating || 'N/A'}★ (${revCount} Google Reviews)  •  Direct Booking: ${hasSite ? 'Present' : 'Missing'}`, 46, y + 20);

    // 4. Strategic Diagnostic Findings
    y += 38;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('2. CORE AUDIT FINDINGS & LOST REVENUE ANALYSIS', 14, y);

    y += 6;

    const findings = [
      {
        status: hasSite ? 'GOOD' : 'CRITICAL',
        title: hasSite ? 'Digital Web Presence Detected' : 'Missing Dedicated Website & Direct Booking Channel',
        desc: hasSite
          ? `Official domain is listed. Recommendation: Implement mobile-speed optimization and direct WhatsApp booking prompts.`
          : `Over 73% of high-intent Google Maps prospects search for a menu, portfolio, or direct booking. Without a website, traffic bounces to competitors.`
      },
      {
        status: revCount < 20 ? 'WARNING' : 'GOOD',
        title: revCount < 20 ? 'Sub-Optimal Review Volume (< 20 Reviews)' : 'Established Local Social Proof',
        desc: revCount < 20
          ? `With only ${revCount} reviews, your listing triggers low authority in Google Maps 3-Pack rankings. Competitors with 50+ reviews capture the top spot.`
          : `Strong review base (${revCount} reviews). Focus should be maintaining review velocity with automated client feedback requests.`
      },
      {
        status: lead.phone ? 'GOOD' : 'WARNING',
        title: lead.phone ? 'Phone Connectivity Active' : 'Direct Call Action Missing',
        desc: lead.phone
          ? `Prospects can dial directly (${lead.phone}). Opportunity: Set up missed-call automated SMS to capture after-hours clients.`
          : `Phone number is not verified on the listing, causing direct lead drop-off.`
      }
    ];

    findings.forEach((item) => {
      doc.setFillColor(item.status === 'CRITICAL' ? 254 : item.status === 'WARNING' ? 255 : 240, 
                       item.status === 'CRITICAL' ? 242 : item.status === 'WARNING' ? 251 : 253, 
                       item.status === 'CRITICAL' ? 242 : item.status === 'WARNING' ? 235 : 250);
      doc.roundedRect(14, y, pageWidth - 28, 18, 2, 2, 'F');
      doc.setDrawColor(item.status === 'CRITICAL' ? 254 : item.status === 'WARNING' ? 253 : 209,
                       item.status === 'CRITICAL' ? 202 : item.status === 'WARNING' ? 230 : 250,
                       item.status === 'CRITICAL' ? 202 : item.status === 'WARNING' ? 138 : 229);
      doc.roundedRect(14, y, pageWidth - 28, 18, 2, 2, 'S');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(item.status === 'CRITICAL' ? 185 : item.status === 'WARNING' ? 180 : 4, 
                       item.status === 'CRITICAL' ? 28 : item.status === 'WARNING' ? 83 : 120, 
                       item.status === 'CRITICAL' ? 28 : item.status === 'WARNING' ? 9 : 87);
      doc.text(`[${item.status}] ${item.title}`, 18, y + 6);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(71, 85, 105);
      const splitDesc = doc.splitTextToSize(item.desc, pageWidth - 36);
      doc.text(splitDesc, 18, y + 12);

      y += 22;
    });

    // 5. Recommended 3-Phase Action Roadmap
    y += 2;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('3. RECOMMENDED 30-DAY GROWTH ROADMAP', 14, y);

    y += 6;
    const roadmap = [
      { phase: 'PHASE 1 (Week 1)', text: 'Deploy high-converting mobile landing page with direct WhatsApp click-to-book funnel.' },
      { phase: 'PHASE 2 (Weeks 2-3)', text: 'Automate Google Review collection via SMS/WhatsApp to double 5-star review velocity.' },
      { phase: 'PHASE 3 (Week 4+)', text: 'Geo-targeted local ads & retargeting to guarantee top 3 placement for high-intent searches.' }
    ];

    roadmap.forEach((r) => {
      doc.setFillColor(248, 250, 252);
      doc.rect(14, y, 38, 12, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(37, 99, 235);
      doc.text(r.phase, 17, y + 7.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(51, 65, 85);
      doc.text(r.text, 56, y + 7.5);

      doc.setDrawColor(226, 232, 240);
      doc.line(14, y + 12, pageWidth - 14, y + 12);
      y += 13;
    });

    // 6. Agency Footer / Call To Action
    y = 258;
    doc.setFillColor(37, 99, 235); // Blue CTA banner
    doc.roundedRect(14, y, pageWidth - 28, 25, 3, 3, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(255, 255, 255);
    doc.text(`Ready to Outrank Competitors & Scale Inquiries?`, 20, y + 8);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(224, 231, 255);
    doc.text(`Audit prepared by ${agency.name}. Contact us to implement this roadmap:`, 20, y + 14);

    const contactParts = [];
    if (agency.phone) contactParts.push(`Phone: ${agency.phone}`);
    if (agency.email) contactParts.push(`Email: ${agency.email}`);
    if (agency.website) contactParts.push(`Web: ${agency.website}`);
    const agencyFooter = contactParts.join('  •  ') || 'Contact your agency representative for full implementation details.';
    
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(255, 255, 255);
    doc.text(agencyFooter, 20, y + 20);

    return doc;
  },

  downloadPdf(lead: ScrapedLocation, agency: AgencyInfo) {
    const doc = this.generatePdf(lead, agency);
    const cleanName = lead.name.replace(/[^a-zA-Z0-9_-]/g, '_');
    doc.save(`${cleanName}_Digital_Audit.pdf`);
  }
};

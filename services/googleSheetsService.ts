import { ScrapedLocation } from '../types';

const STORAGE_KEY = 'leading1_google_sheets_webhook_url';

export const googleSheetsService = {
  getWebhookUrl(): string {
    return localStorage.getItem(STORAGE_KEY) || '';
  },

  saveWebhookUrl(url: string): void {
    localStorage.setItem(STORAGE_KEY, url.trim());
  },

  getAppsScriptTemplate(): string {
    return `// ==========================================
// Leading1 Google Sheets Receiver
// Paste in Extensions -> Apps Script -> Deploy as Web App
// ==========================================
function doPost(e) {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    
    // Add header row if sheet is empty
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(["Business Name", "Category", "Phone", "Email", "Website", "Address", "Rating", "Reviews", "Opportunity", "Sync Date"]);
    }
    
    var payload = JSON.parse(e.postData.contents);
    var rows = Array.isArray(payload) ? payload : [payload];
    var timestamp = new Date().toISOString();
    
    rows.forEach(function(lead) {
      sheet.appendRow([
        lead.name || "",
        lead.category || "",
        lead.phone || "",
        lead.email || "",
        lead.website || "",
        lead.address || "",
        lead.rating || "",
        lead.reviewCount || "",
        lead.opportunityLabel || "",
        timestamp
      ]);
    });
    
    return ContentService.createTextOutput(JSON.stringify({ status: "success", count: rows.length }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ status: "error", error: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}`;
  },

  async pushLeadsToSheet(leads: ScrapedLocation[], customUrl?: string): Promise<{ success: boolean; count: number; message: string }> {
    const url = customUrl || this.getWebhookUrl();
    if (!url || !url.startsWith('http')) {
      throw new Error('Please configure a valid Google Apps Script Web App URL first.');
    }

    if (leads.length === 0) {
      throw new Error('No leads to sync.');
    }

    // Standard Google Apps Script Web App POST
    try {
      await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8'
        },
        body: JSON.stringify(leads),
        mode: 'no-cors' // Google Apps Script redirects require no-cors in browser
      });

      return {
        success: true,
        count: leads.length,
        message: `Successfully transmitted ${leads.length} leads to Google Sheets!`
      };
    } catch (err: any) {
      throw new Error(`Failed to sync to Google Sheets: ${err?.message || 'Network error'}`);
    }
  }
};


import { ScrapedLocation } from "../types";

const API_URL = '/api/leads';

export const dbService = {
  
  async loadLeads(email: string): Promise<ScrapedLocation[]> {
    try {
      const res = await fetch(`${API_URL}?email=${encodeURIComponent(email)}`);
      if (!res.ok) throw new Error("Failed to fetch");
      const data = await res.json();
      return Array.isArray(data) ? data : [];
    } catch (error) {
      console.warn("Cloud DB unavailable, throwing to trigger local fallback", error);
      throw error;
    }
  },

  async syncLeads(email: string, leads: ScrapedLocation[]): Promise<void> {
    try {
      const storageKey = `codehtml_crm_data_${email.split('@')[0].toUpperCase()}`;
      localStorage.setItem(storageKey, JSON.stringify(leads));

      await fetch(API_URL + `?email=${encodeURIComponent(email)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leads })
      });
    } catch (error) {
      console.error("Failed to sync to Cloud DB", error);
    }
  },

  async deleteLead(email: string, leadId: string): Promise<void> {
    try {
      const storageKey = `codehtml_crm_data_${email.split('@')[0].toUpperCase()}`;
      const savedData = localStorage.getItem(storageKey);
      if (savedData) {
        const leads = JSON.parse(savedData) as ScrapedLocation[];
        localStorage.setItem(storageKey, JSON.stringify(leads.filter(l => l.id !== leadId)));
      }

      await fetch(`${API_URL}?email=${encodeURIComponent(email)}&id=${leadId}`, {
        method: 'DELETE'
      });
    } catch (error) {
      console.error("Failed to delete from Cloud DB", error);
    }
  },
  
  async clearAll(email: string): Promise<void> {
    try {
      const storageKey = `codehtml_crm_data_${email.split('@')[0].toUpperCase()}`;
      localStorage.removeItem(storageKey);

      await fetch(`${API_URL}?email=${encodeURIComponent(email)}`, {
        method: 'DELETE'
      });
    } catch (error) {
      console.error("Failed to clear Cloud DB", error);
    }
  },

  /**
   * Creates an automatic local snapshot before applying any updates
   */
  createPreUpdateSnapshot(email: string): boolean {
    try {
      const storageKey = `codehtml_crm_data_${email.split('@')[0].toUpperCase()}`;
      const savedData = localStorage.getItem(storageKey) || localStorage.getItem(`leading1_crm_data_${email.split('@')[0].toUpperCase()}`);
      if (savedData) {
        const backupPayload = {
          timestamp: new Date().toISOString(),
          email,
          leads: JSON.parse(savedData),
          unlockedStates: localStorage.getItem('leading1_unlocked_states') || '[]'
        };
        localStorage.setItem(`leading1_auto_backup_${Date.now()}`, JSON.stringify(backupPayload));
        localStorage.setItem('leading1_latest_auto_backup', JSON.stringify(backupPayload));
        console.log('[Data Safety] Auto-backup snapshot created before update.');
        return true;
      }
    } catch (e) {
      console.warn('[Data Safety] Failed to create pre-update snapshot:', e);
    }
    return false;
  },

  /**
   * Export all lead data as a downloadable JSON backup file
   */
  exportBackup(email: string, leads: ScrapedLocation[]) {
    try {
      const backupData = {
        exportedAt: new Date().toISOString(),
        userEmail: email,
        version: '1.0.0',
        totalLeads: leads.length,
        unlockedStates: localStorage.getItem('leading1_unlocked_states') || '[]',
        leads
      };

      const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Leading1_Backup_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to export backup:', err);
    }
  },

  /**
   * Import leads from a JSON backup file
   */
  async importBackup(email: string, jsonData: string, currentLeads: ScrapedLocation[]): Promise<ScrapedLocation[]> {
    try {
      const parsed = JSON.parse(jsonData);
      const importedLeads: ScrapedLocation[] = Array.isArray(parsed) ? parsed : (parsed.leads || []);
      
      const map = new Map<string, ScrapedLocation>();
      currentLeads.forEach(l => map.set(l.id, l));
      importedLeads.forEach(l => map.set(l.id, l));

      const merged = Array.from(map.values());
      await this.syncLeads(email, merged);
      return merged;
    } catch (err) {
      console.error('Failed to import backup:', err);
      throw new Error('Invalid backup file format');
    }
  }
};


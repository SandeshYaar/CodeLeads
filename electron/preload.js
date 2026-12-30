import { contextBridge, ipcRenderer } from 'electron';
 
// Expose safe desktop capabilities to renderer process
contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,
  isDesktop: true,
  getVersion: () => ipcRenderer.invoke('get-app-version'),
  getUserDataPath: () => ipcRenderer.invoke('get-user-data-path'),
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  scrapeGoogleMaps: (query, limit) => ipcRenderer.invoke('scrape-google-maps', { query, limit }),
  enrichLeadPhones: (leads) => ipcRenderer.invoke('enrich-lead-phones', { leads })
});


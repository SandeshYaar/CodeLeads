const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  getUserDataPath: () => ipcRenderer.invoke('get-user-data-path'),
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  scrapeGoogleMaps: (query, limit) => ipcRenderer.invoke('scrape-google-maps', { query, limit }),
  enrichLeadPhones: (leads) => ipcRenderer.invoke('enrich-lead-phones', { leads })
});

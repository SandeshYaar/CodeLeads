const { app, BrowserWindow, shell, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const { fork } = require('child_process');

let mainWindow = null;
let serverProcess = null;

// Start background express scraper server
function startBackgroundServer() {
  try {
    const serverPath = path.join(__dirname, '../server/index.js');
    serverProcess = fork(serverPath, [], {
      env: { ...process.env, PORT: '4001' },
      stdio: 'ignore'
    });

    serverProcess.on('error', (err) => {
      console.error('[Electron] Failed to start backend scraper server:', err);
    });

    console.log('[Electron] Background scraper server started on port 4001.');
  } catch (error) {
    console.error('[Electron] Error spawning background server:', error);
  }
}

function getAppIcon() {
  const candidates = [
    path.join(__dirname, '../public/logo.ico'),
    path.join(__dirname, '../public/logo.png'),
    path.join(__dirname, '../public/logo-transparent.png')
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return undefined;
}

function createWindow() {
  const iconPath = getAppIcon();

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1080,
    minHeight: 720,
    title: 'Leading1 — Google Maps Lead Scraper & CRM',
    icon: iconPath,
    autoHideMenuBar: true,
    backgroundColor: '#EFF2FD',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: true
    }
  });

  const distHtml = path.join(__dirname, '../dist/index.html');

  if (fs.existsSync(distHtml)) {
    mainWindow.loadFile(distHtml);
  } else {
    mainWindow.loadURL('http://localhost:4000');
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    mainWindow.focus();
  });

  // Allow Firebase / Google Auth popup window inside Electron, while opening other external links in OS browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (
      url.includes('accounts.google.com') || 
      url.includes('firebaseapp.com') || 
      url.includes('google.com/accounts') ||
      url.includes('apis.google.com')
    ) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 520,
          height: 680,
          autoHideMenuBar: true,
          webPreferences: {
            nodeIntegration: false,
            contextIsolation: true
          }
        }
      };
    }

    if (url.startsWith('https:') || url.startsWith('http:')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// IPC Handlers
ipcMain.handle('get-app-version', () => {
  return app.getVersion();
});

ipcMain.handle('get-user-data-path', () => {
  return app.getPath('userData');
});

ipcMain.handle('open-external', async (event, url) => {
  if (url && (url.startsWith('http://') || url.startsWith('https://'))) {
    await shell.openExternal(url);
    return true;
  }
  return false;
});

ipcMain.handle('scrape-google-maps', async (event, { query, limit = 50 }) => {
  try {
    const { scrapeGoogleMaps } = await import('../server/scraper.js');
    return await scrapeGoogleMaps(query, limit);
  } catch (err) {
    console.error('[Electron Scraper IPC] Error:', err);
    throw err;
  }
});

ipcMain.handle('enrich-lead-phones', async (event, { leads }) => {
  try {
    const { enrichLeadPhones } = await import('../server/scraper.js');
    return await enrichLeadPhones(leads);
  } catch (err) {
    console.error('[Electron Enricher IPC] Error:', err);
    throw err;
  }
});

app.whenReady().then(() => {
  startBackgroundServer();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (serverProcess) {
    serverProcess.kill();
    serverProcess = null;
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  if (serverProcess) {
    serverProcess.kill();
    serverProcess = null;
  }
});

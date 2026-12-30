export interface VersionManifest {
  latestVersion: string;
  minSupportedVersion?: string;
  releaseDate?: string;
  downloadUrl: string;
  portableUrl?: string;
  mandatory?: boolean;
  releaseNotes: string[];
  dataSafetyNotice?: string;
}

export interface UpdateCheckResult {
  hasUpdate: boolean;
  currentVersion: string;
  latestVersion: string;
  releaseNotes: string[];
  downloadUrl: string;
  portableUrl?: string;
  mandatory: boolean;
  dataSafetyNotice: string;
  releaseDate?: string;
}

export const CURRENT_APP_VERSION = '1.0.0';

/**
 * Compare two semver strings (e.g. "1.0.1" > "1.0.0").
 * Returns 1 if v1 > v2, -1 if v1 < v2, 0 if equal.
 */
export function compareVersions(v1: string, v2: string): number {
  const clean1 = v1.replace(/^v/, '').split('.').map(n => parseInt(n, 10) || 0);
  const clean2 = v2.replace(/^v/, '').split('.').map(n => parseInt(n, 10) || 0);

  const length = Math.max(clean1.length, clean2.length);
  for (let i = 0; i < length; i++) {
    const num1 = clean1[i] || 0;
    const num2 = clean2[i] || 0;
    if (num1 > num2) return 1;
    if (num1 < num2) return -1;
  }
  return 0;
}

export const updateService = {
  /**
   * Get currently running app version (via Electron bridge or constant)
   */
  async getCurrentVersion(): Promise<string> {
    try {
      if (typeof window !== 'undefined' && (window as any).electronAPI?.getVersion) {
        const ver = await (window as any).electronAPI.getVersion();
        if (ver) return ver;
      }
    } catch {
      // Fallback
    }
    return CURRENT_APP_VERSION;
  },

  /**
   * Fetch version manifest from primary or fallback endpoints
   */
  async fetchManifest(): Promise<VersionManifest> {
    const endpoints = [
      '/api/version',
      '/version.json',
      'https://leading1.in/api/version',
      'https://raw.githubusercontent.com/leading1/releases/main/version.json'
    ];

    for (const endpoint of endpoints) {
      try {
        const res = await fetch(endpoint, { cache: 'no-cache' });
        if (res.ok) {
          const data: VersionManifest = await res.json();
          if (data && data.latestVersion) {
            return data;
          }
        }
      } catch {
        // Try next endpoint
      }
    }

    // Default fallback manifest
    return {
      latestVersion: CURRENT_APP_VERSION,
      downloadUrl: 'https://leading1.in/download/Leading1-Setup.exe',
      portableUrl: 'https://leading1.in/download/Leading1-Portable.exe',
      mandatory: false,
      releaseNotes: ['Continuous performance & scraping stability improvements.'],
      dataSafetyNotice: '100% Safe Update: All your scraped leads, CRM history, notes, unlocked states, and API keys are stored in your persistent user directory and will NEVER be deleted.'
    };
  },

  /**
   * Check if a newer version exists
   */
  async checkForUpdates(forceCheck = false): Promise<UpdateCheckResult> {
    const currentVersion = await this.getCurrentVersion();
    const manifest = await this.fetchManifest();

    const hasUpdate = compareVersions(manifest.latestVersion, currentVersion) > 0;

    // Check if user snoozed this specific version (unless manual force check)
    if (!forceCheck && !manifest.mandatory) {
      const snoozedVersion = localStorage.getItem('leading1_snoozed_update_version');
      if (snoozedVersion === manifest.latestVersion) {
        return {
          hasUpdate: false,
          currentVersion,
          latestVersion: manifest.latestVersion,
          releaseNotes: manifest.releaseNotes || [],
          downloadUrl: manifest.downloadUrl,
          portableUrl: manifest.portableUrl,
          mandatory: false,
          dataSafetyNotice: manifest.dataSafetyNotice || '',
          releaseDate: manifest.releaseDate
        };
      }
    }

    return {
      hasUpdate,
      currentVersion,
      latestVersion: manifest.latestVersion,
      releaseNotes: manifest.releaseNotes || [],
      downloadUrl: manifest.downloadUrl,
      portableUrl: manifest.portableUrl,
      mandatory: manifest.mandatory || false,
      dataSafetyNotice: manifest.dataSafetyNotice || 'All your CRM data and leads are securely preserved across updates.',
      releaseDate: manifest.releaseDate
    };
  },

  /**
   * Snooze / remind later for this version
   */
  snoozeVersion(version: string) {
    localStorage.setItem('leading1_snoozed_update_version', version);
  },

  /**
   * Open the download URL in default browser
   */
  async openDownloadLink(url: string) {
    if (typeof window !== 'undefined' && (window as any).electronAPI?.openExternal) {
      await (window as any).electronAPI.openExternal(url);
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  }
};

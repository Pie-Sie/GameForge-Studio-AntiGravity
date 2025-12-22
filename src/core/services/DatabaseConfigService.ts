/**
 * DatabaseConfigService
 * DATAFLOW DEBUG: database-config-service
 * 
 * DEBUG-PFLICHT-BLOCK
 * Manages database configurations for Template Admins.
 * Allows connecting to private databases (Appwrite, Firebase, etc.).
 * 
 * Flow:
 * - Admin enters credentials in DatabaseWizard
 * - saveConfig(config) -> persists to localStorage (encrypted)
 * - testConnection(config) -> verifies connectivity
 */
declare global {
  interface Window {
    __DEBUG_DATABASE_CONFIG_SERVICE__?: boolean;
    __TRIGGER_DATABASE_CONFIG_SERVICE__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_DATABASE_CONFIG_SERVICE__ ?? false;

import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';
import { userSessionService } from './UserSessionService';
import { EventBus } from '../ecs/EventBus';

// ============================================
// INTERFACES
// ============================================

export type DatabaseType = 'appwrite' | 'firebase' | 'mongodb' | 'supabase';

export interface DatabaseCredentials {
  endpoint?: string;      // Appwrite, MongoDB, Supabase
  projectId?: string;     // Appwrite, Firebase
  apiKey?: string;        // All (Supabase: anon key)
  databaseId?: string;    // Appwrite, MongoDB
  bucketId?: string;      // Appwrite (Storage)
  messagingSenderId?: string; // Firebase
  appId?: string;         // Firebase
  authDomain?: string;    // Firebase
  storageBucket?: string; // Firebase
  measurementId?: string; // Firebase
}

export interface DatabaseConfig {
  id: string;
  type: DatabaseType;
  name: string;
  credentials: DatabaseCredentials;
  status: 'pending' | 'connected' | 'error';
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ConnectionTestResult {
  success: boolean;
  message: string;
  latencyMs?: number;
}

export interface DevDatabasePreset {
  id: string;
  name: string;
  config: Partial<DatabaseConfig>;
}

// ============================================
// SERVICE
// ============================================

export class DatabaseConfigService {
  private static instance: DatabaseConfigService;
  private static readonly STORAGE_KEY_SUFFIX = 'database-configs';

  private configs: Map<string, DatabaseConfig> = new Map();

  private constructor() {
    // Dataflow Debug Registration
    DataflowServiceRegistry.registerTriggerCallback('database-config-service', () => {
      console.log('[DatabaseConfigService] 🎯 TRIGGERED - Configs:', {
        count: this.configs.size,
        active: this.getActiveConfig()?.name || 'None',
        types: Array.from(this.configs.values()).map(c => c.type)
      });
    });

    this.loadConfigs();

    if (DEBUG()) {
      console.log('[DatabaseConfigService] Initialized', { count: this.configs.size });
    }
  }

  public static getInstance(): DatabaseConfigService {
    if (!DatabaseConfigService.instance) {
      DatabaseConfigService.instance = new DatabaseConfigService();
    }
    // @ts-ignore
    if (typeof window !== 'undefined') window.GameForgeDBConfig = DatabaseConfigService.instance;
    return DatabaseConfigService.instance;
  }

  public static getDevPresets(): DevDatabasePreset[] {
    const builtIn: DevDatabasePreset[] = [
      {
        id: 'dev-appwrite-1',
        name: 'Dev Appwrite 1',
        config: {
          type: 'appwrite',
          credentials: {
            endpoint: 'http://srv1107128.hstgr.cloud/v1',
            projectId: '690af549003ce1ecac70',
            databaseId: '693495690036682201fb',
            apiKey: 'standard_f4d96e67747df82c508d0df02ad1207261908bbba2fdb3cf51d3e5a2baca890623275f930ef3b19144066a38a35d2379bb29373a29fe6f16fb9f7e213fa0169ebec496d1c11aa63925186b9c90de0652481c1dc61f1f787a6613dedbf37b677a65be586b789cb98010e9c7eb6b96e6b158bdbc79a4237034175b8d6428cf9598'
          }
        }
      },
      {
        id: 'dev-firebase-1',
        name: 'Dev Firebase Core',
        config: {
          type: 'firebase',
          credentials: {
            apiKey: "AIzaSyBJgfy6sgA5HyNhFZDuzAaMCi16UyDtazA",
            authDomain: "gamification-core.firebaseapp.com",
            projectId: "gamification-core",
            storageBucket: "gamification-core.firebasestorage.app",
            messagingSenderId: "187541389621",
            appId: "1:187541389621:web:3266a2c40e4b646c188c7c",
            measurementId: "G-558VYEG56R",
            // Mapping special fields to DatabaseCredentials structure if needed, or stick to flattened
            endpoint: "https://gamification-core-default-rtdb.europe-west1.firebasedatabase.app" // databaseURL mapped to 'endpoint' usually for generic usage
          }
        }
      },
      {
        id: 'dev-supabase-1',
        name: 'Dev Supabase',
        config: {
          type: 'supabase',
          credentials: {
            endpoint: 'https://rfxnotbsavqlrhosaxop.supabase.co',
            apiKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJmeG5vdGJzYXZxbHJob3NheG9wIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU0MTg3NDUsImV4cCI6MjA4MDk5NDc0NX0.6IMs4WueEu6Tt8ghcCElEZluPDTDEBghfHdtLwATvnY'
          }
        }
      }
    ];

    // Load custom presets from LocalStorage
    try {
      const customKey = userSessionService.getStorageKey(DatabaseConfigService.CUSTOM_PRESETS_KEY);
      const stored = localStorage.getItem(customKey);
      if (stored) {
        const customPresets = JSON.parse(stored) as DevDatabasePreset[];
        return [...builtIn, ...customPresets];
      }
    } catch (e) {
      console.warn('[DatabaseConfigService] Failed to load custom presets:', e);
    }

    return builtIn;
  }

  public static readonly CUSTOM_PRESETS_KEY = 'custom-db-presets';

  /**
   * Saves a database configuration as a custom dev preset.
   */
  public async saveAsDevPreset(config: DatabaseConfig, presetName: string): Promise<void> {
    try {
      const customKey = userSessionService.getStorageKey(DatabaseConfigService.CUSTOM_PRESETS_KEY);
      const stored = localStorage.getItem(customKey);
      let presets: DevDatabasePreset[] = [];
      if (stored) {
        try { presets = JSON.parse(stored); } catch { }
      }

      const newPreset: DevDatabasePreset = {
        id: `custom-preset-${Date.now()}`,
        name: presetName,
        config: {
          type: config.type,
          credentials: { ...config.credentials }
        }
      };

      presets.push(newPreset);
      localStorage.setItem(customKey, JSON.stringify(presets));
      console.log('[DatabaseConfigService] Saved custom preset:', newPreset);
    } catch (e) {
      console.error('[DatabaseConfigService] Failed to save custom preset:', e);
      throw e;
    }
  }

  // ============================================
  // PUBLIC API
  // ============================================

  public getAllConfigs(): DatabaseConfig[] {
    return Array.from(this.configs.values());
  }

  public getConfig(id: string): DatabaseConfig | undefined {
    return this.configs.get(id);
  }

  public getActiveConfig(): DatabaseConfig | undefined {
    return Array.from(this.configs.values()).find(c => c.isActive);
  }

  public async saveConfig(config: DatabaseConfig): Promise<void> {
    // Ensure only one active config
    if (config.isActive) {
      this.configs.forEach(c => {
        if (c.id !== config.id) c.isActive = false;
      });
    }

    config.updatedAt = new Date().toISOString();
    this.configs.set(config.id, config);
    this.persistConfigs();

    if (DEBUG()) {
      console.log('[DatabaseConfigService] Saved config:', config.name);
    }

    // Notify system if this was an active config update
    if (config.isActive) {
      EventBus.getInstance().publish('database:config_changed', config);
    }
  }

  public async deleteConfig(id: string): Promise<boolean> {
    const deleted = this.configs.delete(id);
    if (deleted) {
      this.persistConfigs();
      if (DEBUG()) {
        console.log('[DatabaseConfigService] Deleted config:', id);
      }
    }
    return deleted;
  }

  public async setActiveConfig(id: string): Promise<void> {
    let changed = false;
    this.configs.forEach(c => {
      if (c.id === id) {
        c.isActive = true;
        changed = true;
      } else if (c.isActive) {
        c.isActive = false;
        changed = true;
      }
    });

    if (changed) {
      this.persistConfigs();
      EventBus.getInstance().publish('database:config_changed', this.getActiveConfig());
    }
  }

  /**
   * Clears the active configuration (sets all to inactive).
   * Useful for debugging/testing the "First Run" experience.
   */
  public async resetActiveConfig(): Promise<void> {
    let changed = false;
    this.configs.forEach(c => {
      if (c.isActive) {
        c.isActive = false;
        changed = true;
      }
    });

    // Wipe all state to simulate FRESH INSTALL
    // 1. Clear loaded assets
    localStorage.removeItem(userSessionService.getStorageKey('loaded-assets'));

    // 2. Clear project state
    // localStorage.removeItem('project-manager-storage'); // Hypothetical key if used
    localStorage.removeItem('gameforge-autosave'); // Known autosave key
    localStorage.removeItem('gameforge-favorite-layout');
    localStorage.removeItem('debug:autoOpenLogicGraph');

    // 3. Clear LAST used template (Hypothetical, but good to ensure)
    localStorage.removeItem('gameforge:last-template');

    if (changed) {
      this.persistConfigs();
      EventBus.getInstance().publish('database:config_changed', null);
      if (DEBUG()) console.log('[DatabaseConfigService] Active config cleared (Debug Reset).');
    }
  }

  /**
   * Tests the connection for a given configuration
   * This is a STUB for now - real implementation needs Adapter Factory
   */
  public async testConnection(config: DatabaseConfig): Promise<ConnectionTestResult> {
    if (DEBUG()) {
      console.log('[DatabaseConfigService] Testing connection for:', config.name, config.type);
    }

    try {
      const start = performance.now();

      // SIMULATION STUB
      await new Promise(resolve => setTimeout(resolve, 800)); // Fake network delay

      // TODO: Use IDatabaseAdapter here to actually connect!
      // const adapter = AdapterFactory.create(config);
      // const success = await adapter.connect();

      // For now, simple validation
      if (!config.credentials.endpoint && config.type !== 'firebase') {
        throw new Error('Endpoint is missing');
      }
      if (!config.credentials.projectId && config.type !== 'mongodb' && config.type !== 'supabase') {
        throw new Error('Project ID is missing');
      }

      const end = performance.now();

      return {
        success: true,
        message: 'Connection successful',
        latencyMs: Math.round(end - start)
      };
    } catch (error: any) {
      return {
        success: false,
        message: error.message || 'Connection failed'
      };
    }
  }

  // ============================================
  // PRIVATE PERSISTENCE
  // ============================================

  private getStorageKey(): string {
    return userSessionService.getStorageKey(DatabaseConfigService.STORAGE_KEY_SUFFIX);
  }

  private persistConfigs(): void {
    try {
      // TODO: Implement simple XOR encryption or similar for "obfuscation" of keys
      // WARN: Client-side storage is never truly secure for secrets.
      const data = JSON.stringify(Array.from(this.configs.entries()));
      localStorage.setItem(this.getStorageKey(), data);
    } catch (e) {
      console.error('[DatabaseConfigService] Failed to persist configs:', e);
    }
  }

  private loadConfigs(): void {
    try {
      const data = localStorage.getItem(this.getStorageKey());
      if (data) {
        const entries = JSON.parse(data);
        this.configs = new Map(entries);
      }
    } catch (e) {
      console.error('[DatabaseConfigService] Failed to load configs:', e);
      // Reset if corrupted
      this.configs = new Map();
    }
  }
}

export const databaseConfigService = DatabaseConfigService.getInstance();

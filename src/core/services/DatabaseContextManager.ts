/**
 * DatabaseContextManager
 * DATAFLOW DEBUG: database-context-manager
 * 
 * Manages the active database context (GameForge vs Private).
 * Acts as the source of truth for "Which DB should I talk to?".
 */
declare global {
  interface Window {
    __DEBUG_DATABASE_CONTEXT__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_DATABASE_CONTEXT__ ?? false;

import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';
import { databaseConfigService, DatabaseConfig } from './DatabaseConfigService';
import { IDatabaseAdapter } from '../data/adapters/IDatabaseAdapter';
import { AppwriteAdapter } from '../data/adapters/AppwriteAdapter'; // We will implement this next
import { EventBus } from '../ecs/EventBus';

export class DatabaseContextManager {
  private static instance: DatabaseContextManager;
  private activeAdapter: IDatabaseAdapter | null = null;

  // Allow forcing GameForge context even if a private config is active (e.g. for looking up templates)
  private forceGameforgeContext: boolean = false;

  private constructor() {
    DataflowServiceRegistry.registerTriggerCallback('database-context-manager', () => {
      if (DEBUG()) console.log('[DatabaseContextManager] 🎯 TRIGGERED - State:', {
        isGameforge: this.isGameforgeContext(),
        activeAdapter: this.activeAdapter?.type || 'None'
      });
    });

    // Listen for config changes to reset adapter
    EventBus.getInstance().subscribe('database:config_changed', async () => {
      if (DEBUG()) console.log('[DatabaseContextManager] Config changed. Resetting adapter.');
      if (this.activeAdapter) {
        // disconnect old if needed
        // await this.activeAdapter.disconnect(); 
        this.activeAdapter = null;
      }
    });

    if (DEBUG()) console.log('[DatabaseContextManager] Initialized');
  }

  public static getInstance(): DatabaseContextManager {
    if (!DatabaseContextManager.instance) {
      DatabaseContextManager.instance = new DatabaseContextManager();
    }
    return DatabaseContextManager.instance;
  }

  /**
   * returns TRUE if we should use the internal DataService (GameForge DB)
   * returns FALSE if we should use an external Adapter (Private DB)
   */
  public isGameforgeContext(): boolean {
    if (this.forceGameforgeContext) return true;

    // If no active config is set, default to GameForge
    const activeConfig = databaseConfigService.getActiveConfig();
    return !activeConfig;
  }

  public getActiveConfig(): DatabaseConfig {
    const config = databaseConfigService.getActiveConfig();
    if (!config) {
      // Fallback pseudo-config for GameForge
      return {
        id: 'gameforge-default',
        type: 'appwrite',
        name: 'GameForge Internal',
        credentials: {},
        status: 'connected',
        isActive: true,
        createdAt: '',
        updatedAt: ''
      };
    }
    return config;
  }

  /**
   * Gets or creates the adapter for the current active configuration.
   * Throws if connection fails.
   */
  public async getAdapter(): Promise<IDatabaseAdapter> {
    if (this.isGameforgeContext()) {
      throw new Error('Requested Adapter in GameForge Context. Use DataService instead.');
    }

    if (this.activeAdapter) {
      return this.activeAdapter;
    }

    const config = databaseConfigService.getActiveConfig();
    if (!config) {
      throw new Error('No active database configuration found.');
    }

    // Factory Logic
    if (DEBUG()) console.log('[DatabaseContextManager] Creating adapter for:', config.type);

    switch (config.type) {
      case 'appwrite':
        this.activeAdapter = new AppwriteAdapter(config);
        break;
      // Future:
      // case 'firebase': this.activeAdapter = new FirebaseAdapter(config); break;
      default:
        throw new Error(`Unsupported database type: ${config.type}`);
    }

    // Connect
    if (!this.activeAdapter.isConnected()) {
      await this.activeAdapter.connect();
    }

    return this.activeAdapter;
  }

  /**
   * Temporary switch to GameForge context (e.g. to load a Template to instantiate it)
   * Usage:
   *   context.runInGameForgeContext(async () => {
   *      await loadTemplate();
   *   });
   */
  public async runInGameForgeContext<T>(callback: () => Promise<T>): Promise<T> {
    const wasForced = this.forceGameforgeContext;
    this.forceGameforgeContext = true;

    try {
      return await callback();
    } finally {
      this.forceGameforgeContext = wasForced;
    }
  }

  public async disconnect(): Promise<void> {
    if (this.activeAdapter) {
      await this.activeAdapter.disconnect();
      this.activeAdapter = null;
    }
  }
}

export const databaseContextManager = DatabaseContextManager.getInstance();

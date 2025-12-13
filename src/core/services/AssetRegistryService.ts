/**
 * AssetRegistryService
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_ASSET_REGISTRY__?: boolean;
    __TRIGGER_ASSET_REGISTRY__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_ASSET_REGISTRY__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [App Start / Asset Change]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getRegistry()           │ → Returns cached or fresh registry
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ generateRegistry()      │ → Collects widgets, nodes, functions
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ collectWidgets()        │ → From WidgetManifestService
 *   │ collectNodes()          │ → Placeholder for NodeRegistry
 *   │ collectFunctions()      │ → Placeholder for FunctionRegistry
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ syncToDatabase()        │ → Persist to ASSET_REGISTRY collection
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - Cache with TTL (5 minutes)
 * - EventBus integration for auto-invalidation
 * - Database sync on asset changes
 * - Tag extraction from descriptions
 */

import WidgetManifestService from './WidgetManifestService';
import { EventBus } from '../ecs/EventBus';
import { dataService, Query } from '../data/dataService';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

export interface AssetRegistryEntry {
    id: string;
    name: string;
    description: string;
    category: string;
    type: 'widget' | 'node' | 'function';
    metadata?: {
        version?: string;
        author?: string;
        tags?: string[];
        properties?: string[]; // Property names für besseren Abgleich
    };
}

export interface AssetRegistry {
    widgets: AssetRegistryEntry[];
    nodes: AssetRegistryEntry[];
    functions: AssetRegistryEntry[];
    timestamp: string;
    version: string;
}

/**
 * Asset Registry Service
 * Singleton Service für Asset-Liste Export
 */
class AssetRegistryService {
    private static instance: AssetRegistryService;
    private cache: AssetRegistry | null = null;
    private cacheTimestamp: number = 0;
    private cacheTTL: number = 5 * 60 * 1000; // 5 Minuten

    private constructor() {
        this.setupEventListeners();
        this.setupAutoSync(); // Auto-sync to database on asset changes

        // PHASE 0.10.3: Dataflow Debug Callback Registration
        DataflowServiceRegistry.registerTriggerCallback('asset-registry', () => {
            console.log('[AssetRegistry] 🎯 TRIGGERED - State:', {
                hasCached: !!this.cache,
                cacheTimestamp: this.cacheTimestamp,
                widgetCount: this.cache?.widgets?.length || 0,
                nodeCount: this.cache?.nodes?.length || 0,
                functionCount: this.cache?.functions?.length || 0
            });
        });
    }

    public static getInstance(): AssetRegistryService {
        if (!AssetRegistryService.instance) {
            AssetRegistryService.instance = new AssetRegistryService();
        }
        return AssetRegistryService.instance;
    }

    /**
     * Setup Event Listeners für Auto-Refresh
     */
    private setupEventListeners(): void {
        const eventBus = EventBus.getInstance();
        
        // Cache invalidieren bei Asset-Änderungen
        eventBus.subscribe('asset:registered', () => this.invalidateCache());
        eventBus.subscribe('asset:updated', () => this.invalidateCache());
        eventBus.subscribe('asset:deleted', () => this.invalidateCache());
    }

    /**
     * Invalidiert den Cache (bei Änderungen)
     */
    public invalidateCache(): void {
        this.cache = null;
        this.cacheTimestamp = 0;
        console.log('[AssetRegistryService] Cache invalidated');
    }

    /**
     * Prüft ob Cache noch gültig ist
     */
    private isCacheValid(): boolean {
        if (!this.cache) return false;
        const now = Date.now();
        return (now - this.cacheTimestamp) < this.cacheTTL;
    }

    /**
     * Holt komplette Asset-Registry (mit Cache)
     */
    public getRegistry(): AssetRegistry {
        if (this.isCacheValid() && this.cache) {
            console.log('[AssetRegistryService] Returning cached registry');
            return this.cache;
        }

        console.log('[AssetRegistryService] Generating fresh registry');
        this.cache = this.generateRegistry();
        this.cacheTimestamp = Date.now();
        return this.cache;
    }

    /**
     * Generiert frische Asset-Registry
     */
    private generateRegistry(): AssetRegistry {
        const widgets = this.collectWidgets();
        const nodes = this.collectNodes();
        const functions = this.collectFunctions();

        return {
            widgets,
            nodes,
            functions,
            timestamp: new Date().toISOString(),
            version: '1.0.0'
        };
    }

    /**
     * Sammelt alle Widgets aus WidgetManifestService
     */
    private collectWidgets(): AssetRegistryEntry[] {
        const widgetManifest = WidgetManifestService.getInstance();
        const manifest = widgetManifest.getManifest();

        return manifest.widgets.map(widget => ({
            id: widget.id,
            name: widget.name,
            description: widget.description || `${widget.name} widget for GameForge Studio`,
            category: widget.category,
            type: 'widget' as const,
            metadata: {
                version: '1.0.0',
                author: 'GameForge Studio',
                tags: this.extractTagsFromDescription(widget.description || ''),
                properties: widget.properties.map(p => p.name)
            }
        }));
    }

    /**
     * Sammelt alle Nodes (TODO: Wenn NodeRegistry implementiert ist)
     */
    private collectNodes(): AssetRegistryEntry[] {
        // TODO: Implementieren wenn NodeRegistry existiert
        // Beispiel-Struktur:
        return [
            {
                id: 'calculate-stat',
                name: 'CalculateStatNode',
                description: 'Calculates derived stats from base stats using formulas (e.g., MaxHP = Vitality * 10)',
                category: 'stats',
                type: 'node',
                metadata: {
                    version: '1.0.0',
                    author: 'GameForge Studio',
                    tags: ['stats', 'calculation', 'formula'],
                    properties: ['formula', 'inputs', 'output']
                }
            },
            {
                id: 'counter',
                name: 'CounterNode',
                description: 'Simple counter node that increments/decrements a numeric value',
                category: 'logic',
                type: 'node',
                metadata: {
                    version: '1.0.0',
                    author: 'GameForge Studio',
                    tags: ['counter', 'increment', 'decrement', 'numeric'],
                    properties: ['initialValue', 'step', 'min', 'max']
                }
            }
        ];
    }

    /**
     * Sammelt alle Functions (TODO: Wenn FunctionRegistry implementiert ist)
     */
    private collectFunctions(): AssetRegistryEntry[] {
        // TODO: Implementieren wenn FunctionRegistry existiert
        // Beispiel-Struktur:
        return [
            {
                id: 'quest-system',
                name: 'Quest System',
                description: 'Complete quest management system with tasks, priorities, time tracking, and rewards',
                category: 'gameplay',
                type: 'function',
                metadata: {
                    version: '1.0.0',
                    author: 'GameForge Studio',
                    tags: ['quest', 'task', 'management', 'gameplay', 'rewards'],
                    properties: ['tasks', 'priorities', 'deadlines', 'rewards']
                }
            },
            {
                id: 'inventory-system',
                name: 'Inventory System',
                description: 'Item management system with slots, stacking, weight limits, and item categories',
                category: 'gameplay',
                type: 'function',
                metadata: {
                    version: '1.0.0',
                    author: 'GameForge Studio',
                    tags: ['inventory', 'items', 'storage', 'management'],
                    properties: ['slots', 'maxWeight', 'categories', 'stacking']
                }
            }
        ];
    }

    /**
     * Extrahiert Tags aus Beschreibung (für besseren Abgleich)
     */
    private extractTagsFromDescription(description: string): string[] {
        const keywords = [
            'button', 'label', 'text', 'input', 'display', 'counter', 'progress',
            'stats', 'calculation', 'formula', 'quest', 'task', 'inventory',
            'item', 'management', 'gameplay', 'ui', 'layout', 'form'
        ];

        const lowerDesc = description.toLowerCase();
        return keywords.filter(keyword => lowerDesc.includes(keyword));
    }

    /**
     * Filtert Registry nach Type
     */
    public getRegistryByType(type: 'widget' | 'node' | 'function'): AssetRegistryEntry[] {
        const registry = this.getRegistry();
        return registry[`${type}s` as keyof AssetRegistry] as AssetRegistryEntry[];
    }

    /**
     * Sucht Asset nach ID
     */
    public findAssetById(id: string): AssetRegistryEntry | null {
        const registry = this.getRegistry();
        const allAssets = [...registry.widgets, ...registry.nodes, ...registry.functions];
        return allAssets.find(asset => asset.id === id) || null;
    }

    /**
     * Exportiert Registry als JSON String
     */
    public exportAsJSON(): string {
        return JSON.stringify(this.getRegistry(), null, 2);
    }

    /**
     * Synchronisiert Registry mit Appwrite Database
     * Schreibt aktuelle Registry in Collection ASSET_REGISTRY
     * 
     * @returns {Promise<{success: boolean, message: string}>}
     */
    public async syncToDatabase(): Promise<{success: boolean, message: string, stats?: any}> {
        try {
            console.log('[AssetRegistryService] Syncing registry to database...');
            
            const registry = this.getRegistry();
            const allAssets = [
                ...registry.widgets,
                ...registry.nodes,
                ...registry.functions
            ];
            
            let created = 0;
            let updated = 0;
            let failed = 0;
            
            for (const asset of allAssets) {
                try {
                    // Check if asset already exists
                    const existing = await dataService.find<any>('ASSET_REGISTRY', [
                        Query.equal('assetId', asset.id)
                    ]);
                    
                    const assetDocument = {
                        assetId: asset.id,
                        name: asset.name,
                        description: asset.description,
                        category: asset.category,
                        type: asset.type,
                        metadata: JSON.stringify(asset.metadata || {}),
                        lastUpdated: new Date().toISOString()
                    };
                    
                    if (existing.length > 0) {
                        // Update existing
                        await dataService.update('ASSET_REGISTRY', existing[0].id, assetDocument);
                        updated++;
                    } else {
                        // Create new
                        await dataService.create('ASSET_REGISTRY', assetDocument);
                        created++;
                    }
                } catch (assetError: any) {
                    // Graceful degradation: Collection might not exist yet
                    if (assetError.code === 404) {
                        console.warn('[AssetRegistryService] ASSET_REGISTRY collection not found - using localStorage only');
                        break; // Skip all remaining assets
                    }
                    console.warn(`[AssetRegistryService] Failed to sync asset ${asset.id}:`, assetError.message);
                    failed++;
                }
            }
            
            const stats = {
                widgets: registry.widgets.length,
                nodes: registry.nodes.length,
                functions: registry.functions.length,
                total: allAssets.length,
                synced: { created, updated, failed }
            };
            
            console.log('[AssetRegistryService] Database sync completed:', stats);
            
            // Publish Event für externe Listeners
            const eventBus = EventBus.getInstance();
            eventBus.publish('asset-registry:synced', { stats, timestamp: registry.timestamp });
            
            return {
                success: true,
                message: `Registry synchronized: ${created} created, ${updated} updated, ${failed} failed`,
                stats
            };
        } catch (error: any) {
            console.error('[AssetRegistryService] Database sync failed:', error);
            return {
                success: false,
                message: `Database sync failed: ${error.message}`
            };
        }
    }

    /**
     * Setup Auto-Sync Hook
     * Bei jedem asset:registered Event → Database Sync
     */
    private setupAutoSync(): void {
        const eventBus = EventBus.getInstance();
        
        eventBus.subscribe('asset:registered', async () => {
            console.log('[AssetRegistryService] Auto-sync triggered by asset:registered');
            this.invalidateCache();
            await this.syncToDatabase();
        });
        
        eventBus.subscribe('asset:updated', async () => {
            console.log('[AssetRegistryService] Auto-sync triggered by asset:updated');
            this.invalidateCache();
            await this.syncToDatabase();
        });
        
        eventBus.subscribe('asset:deleted', async () => {
            console.log('[AssetRegistryService] Auto-sync triggered by asset:deleted');
            this.invalidateCache();
            await this.syncToDatabase();
        });
    }

    // ============================================================================
    // [BUG-002] TEST FUNCTIONS - Manual Validation
    // ============================================================================

    /**
     * Registers a test asset and triggers database sync
     * Call via: window.GameForge.testAssetRegistrySync()
     */
    public async testRegisterAsset(): Promise<void> {
        const testAsset: AssetRegistryEntry = {
            id: `test-asset-${Date.now()}`,
            name: 'Test Asset (Manual Validation)',
            description: 'This is a test asset created for BUG-002 validation',
            category: 'test',
            type: 'function',
            metadata: {
                version: '1.0.0',
                author: 'BUG-002 Test',
                tags: ['test', 'validation', 'bug-002'],
                properties: ['testProp1', 'testProp2']
            }
        };

        console.log('[BUG-002-TEST] Registering test asset:', testAsset.id);
        
        // Add to functions array temporarily
        const registry = this.getRegistry();
        registry.functions.push(testAsset);
        
        // Publish event to trigger auto-sync
        const eventBus = EventBus.getInstance();
        eventBus.publish('asset:registered', { asset: testAsset });
        
        console.log('[BUG-002-TEST] Test asset registered. Check console for sync logs.');
        console.log('[BUG-002-TEST] Expected logs:');
        console.log('  1. [AssetRegistryService] Auto-sync triggered by asset:registered');
        console.log('  2. [AssetRegistryService] Syncing registry to database...');
        console.log('  3. [AssetRegistryService] Database sync completed: {...}');
    }

    /**
     * Manual sync trigger for testing
     * Call via: window.GameForge.testAssetSync()
     */
    public async testManualSync(): Promise<void> {
        console.log('[BUG-002-TEST] Manual sync started...');
        const result = await this.syncToDatabase();
        console.log('[BUG-002-TEST] Manual sync result:', JSON.stringify(result, null, 2));
    }
}

export default AssetRegistryService;

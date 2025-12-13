/**
 * Asset Registry API
 * REST API für externe Duplicate Detection Systeme
 * 
 * Liefert aktuelle Liste aller registrierten Widgets, Nodes und Functions
 * Externes System kann diese Liste für Abgleich verwenden
 * 
 * @author GameForge Studio
 * @version 1.0
 */

import AssetRegistryService from '../core/services/AssetRegistryService';

/**
 * Asset Registry API Routes
 * Simuliert REST API (später mit Express.js/Fastify ersetzen)
 */
class AssetRegistryAPI {
    private registryService: AssetRegistryService;

    constructor() {
        this.registryService = AssetRegistryService.getInstance();
    }

    /**
     * GET /api/asset-registry
     * Liefert komplette Asset-Registry
     * 
     * @returns {AssetRegistry} Complete registry with widgets, nodes, functions
     */
    public getAssetRegistry(): any {
        try {
            const registry = this.registryService.getRegistry();
            return {
                success: true,
                data: registry,
                timestamp: new Date().toISOString()
            };
        } catch (error: any) {
            return {
                success: false,
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }

    /**
     * GET /api/asset-registry?type=widgets
     * Liefert nur Widgets
     * 
     * @param {string} type - 'widget', 'node', or 'function'
     * @returns {AssetRegistryEntry[]} Filtered list
     */
    public getAssetRegistryByType(type: 'widget' | 'node' | 'function'): any {
        try {
            const assets = this.registryService.getRegistryByType(type);
            return {
                success: true,
                data: assets,
                count: assets.length,
                timestamp: new Date().toISOString()
            };
        } catch (error: any) {
            return {
                success: false,
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }

    /**
     * GET /api/asset-registry/:id
     * Liefert einzelnes Asset
     * 
     * @param {string} id - Asset ID
     * @returns {AssetRegistryEntry} Single asset or null
     */
    public getAssetById(id: string): any {
        try {
            const asset = this.registryService.findAssetById(id);
            if (!asset) {
                return {
                    success: false,
                    error: `Asset not found: ${id}`,
                    timestamp: new Date().toISOString()
                };
            }
            return {
                success: true,
                data: asset,
                timestamp: new Date().toISOString()
            };
        } catch (error: any) {
            return {
                success: false,
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }

    /**
     * POST /api/asset-registry/refresh
     * Invalidiert Cache und generiert neue Liste
     * 
     * @returns {success: boolean}
     */
    public refreshRegistry(): any {
        try {
            this.registryService.invalidateCache();
            const registry = this.registryService.getRegistry();
            return {
                success: true,
                message: 'Registry refreshed successfully',
                stats: {
                    widgets: registry.widgets.length,
                    nodes: registry.nodes.length,
                    functions: registry.functions.length
                },
                timestamp: new Date().toISOString()
            };
        } catch (error: any) {
            return {
                success: false,
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }

    /**
     * Simuliert REST API Call (für Entwicklung)
     * In Produktion: Express.js/Fastify Route
     */
    public handleRequest(method: string, path: string, query?: any): any {
        console.log(`[AssetRegistryAPI] ${method} ${path}`, query);

        if (method === 'GET' && path === '/api/asset-registry') {
            if (query?.type) {
                return this.getAssetRegistryByType(query.type);
            }
            return this.getAssetRegistry();
        }

        if (method === 'GET' && path.startsWith('/api/asset-registry/')) {
            const id = path.replace('/api/asset-registry/', '');
            return this.getAssetById(id);
        }

        if (method === 'POST' && path === '/api/asset-registry/refresh') {
            return this.refreshRegistry();
        }

        return {
            success: false,
            error: 'Route not found',
            timestamp: new Date().toISOString()
        };
    }
}

// Singleton Export
let apiInstance: AssetRegistryAPI | null = null;

export function getAssetRegistryAPI(): AssetRegistryAPI {
    if (!apiInstance) {
        apiInstance = new AssetRegistryAPI();
    }
    return apiInstance;
}

export default AssetRegistryAPI;

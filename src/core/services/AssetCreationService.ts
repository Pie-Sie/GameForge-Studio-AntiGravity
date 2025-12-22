// --- GRAVITY DEBUG HEADER ---
declare global {
    interface Window {
        __DEBUG_ASSET_CREATION__?: boolean;
        __TRIGGER_ASSET_CREATION__?: boolean;
    }
}
const DEBUG = () => window.__DEBUG_ASSET_CREATION__ ?? false;
const TRIGGER = () => window.__TRIGGER_ASSET_CREATION__ ?? false;

import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';
import DatabaseSchemaService from './DatabaseSchemaService';
import { layerLibraryService } from './logicgraph/LayerLibraryService';
import { CanvasSessionService } from './logicgraph/CanvasSessionService';
import { EventBus } from '../ecs/EventBus';

export type AssetType = 'date' | 'time' | 'variable'; // Add more as needed

export class AssetCreationService {
    private static instance: AssetCreationService;
    private readonly SERVICE_ID = 'asset-creation-service';
    private eventBus = EventBus.getInstance();

    private constructor() {
        // 1. LIVE MONITORING
        DataflowServiceRegistry.registerTriggerCallback(this.SERVICE_ID, () => {
            if (TRIGGER()) {
                console.log(`[${this.SERVICE_ID}] 🎯 TRIGGERED - Ready to create assets.`);
            }
        });

        // 2. MOCKUP / SMOKE TEST
        DataflowServiceRegistry.registerExampleCallback(this.SERVICE_ID, async () => {
            if (DEBUG()) console.log(`[${this.SERVICE_ID}] 🧪 Starting Mock Simulation...`);
            try {
                await this.createAsset('variable', undefined, 'mock-variable-' + Date.now());
                console.log(`[${this.SERVICE_ID}] ✅ Mock Asset created.`);
            } catch (error) {
                console.error(`[${this.SERVICE_ID}] ❌ Mock Simulation Failed:`, error);
            }
        });

        if (DEBUG()) console.log(`[${this.SERVICE_ID}] Initialized.`);
    }

    static getInstance(): AssetCreationService {
        if (!AssetCreationService.instance) {
            AssetCreationService.instance = new AssetCreationService();
        }
        return AssetCreationService.instance;
    }

    /**
     * Creates a new Asset (DB Entry + Graph Node).
     * 
     * Flow:
     * 1. DB: Create Document in 'ASSETS' collection (Simulated for Phase 1.5)
     * 2. Layer: Create LayerItem (Persistent)
     * 3. Canvas: Load Item (Runtime) - Optional, enabled by default
     */
    async createAsset(type: AssetType, targetGroupId?: string, customName?: string, x?: number, y?: number): Promise<string | null> {
        if (DEBUG()) console.log(`[${this.SERVICE_ID}] Creating asset of type: ${type} at (${x}, ${y})`);

        try {
            // 1. DB LAYER (Placeholder for Phase 1.5 - we assume success as we focus on Graph Layer first)
            // In a real scenario, we would call DatabaseSchemaService to create a specific document.
            // For now, the "Logic Graph Node" IS the representation of the Asset.

            const assetName = customName || `New ${type.charAt(0).toUpperCase() + type.slice(1)}`;

            // 2. LAYER LIBRARY (Persistence)
            const newItem = layerLibraryService.addItem({
                type: 'node',
                name: assetName,
                canvasStatus: 'loaded', // Load by default
                metadata: {
                    nodeType: this.mapAssetTypeToNodeType(type),
                    properties: {
                        assetType: type,
                        created: Date.now(),
                        x: x || 0,
                        y: y || 0
                    }
                }
            });

            if (!newItem) {
                throw new Error('Failed to create LayerItem.');
            }

            console.log(`[${this.SERVICE_ID}] Layer Item created: ${newItem.id}`);

            // 3. CANVAS SESSION (Runtime)
            // Since we set canvasStatus: 'loaded', the LayerLibraryService might have already triggered an event.
            // But CanvasSessionService usually listens to it or we call loadItem directly to be safe.
            // Based on 2-Layer Arch, we should explicitly load it if not handled by events yet, 
            // but usually the architecture implies specific handling. 
            // Let's ensure it's loaded:
            CanvasSessionService.getInstance().loadItem(newItem.id);

            // 4. GROUP ASSIGNMENT (If applicable)
            if (targetGroupId) {
                // LogicGraphGroupService logic would go here to add newItem.id to the group
                // For now, we just log it as the requirements prioritized creation first.
                if (DEBUG()) console.log(`[${this.SERVICE_ID}] TODO: Add node ${newItem.id} to group ${targetGroupId}`);
            }

            return newItem.id;

        } catch (error) {
            console.error(`[${this.SERVICE_ID}] Creation failed:`, error);
            return null;
        }
    }

    private mapAssetTypeToNodeType(type: AssetType): string {
        switch (type) {
            case 'date': return 'DateNode';
            case 'time': return 'TimeNode';
            case 'variable': return 'VariableNode';
            default: return 'GenericNode';
        }
    }
}

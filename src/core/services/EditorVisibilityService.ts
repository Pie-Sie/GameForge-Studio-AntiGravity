/**
 * EditorVisibilityService
 * DATAFLOW DEBUG: editor-visibility
 * 
 * DEBUG-PFLICHT-BLOCK
 * Kombiniert Editor-Sichtbarkeit aus zwei Quellen:
 * 1. Role-based: EDITOR_VISIBILITY_CONFIG (per User-Role)
 * 2. Asset-based: configSchema.editorVisibility (per loaded Asset)
 * 
 * BUG-A FIX: Stellt sicher, dass Asset-basierte Editor-Freigaben korrekt angewendet werden
 */
declare global {
    interface Window {
        __DEBUG_EDITOR_VISIBILITY__?: boolean;
        __TRIGGER_EDITOR_VISIBILITY__?: boolean;
    }
}
const DEBUG = () => window.__DEBUG_EDITOR_VISIBILITY__ ?? false;

import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';
import { dataService } from '../data/dataService';
import { AssetManagerService } from './AssetManagerService';
import { EventBus } from '../ecs/EventBus';

type EditorType = 'scene' | 'ui-editor' | 'logic-graph' | 'layers' | 'windows' | 'database';

interface EditorVisibilityState {
    roleVisibility: EditorType[];
    assetVisibility: EditorType[];
    combinedVisibility: EditorType[];
}

/**
 * EXECUTION FLOW:
 * 
 *   [User Login / Asset Load]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ EditorVisibilityService │ → calculateCombinedVisibility()
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ 1. Load Role Config     │ → EDITOR_VISIBILITY_CONFIG
 *   │ 2. Load Asset Config    │ → configSchema.editorVisibility
 *   │ 3. INTERSECTION         │ → Both must allow editor
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ EventBus:               │
 *   │ 'editor:visibility:changed' │
 *   └─────────────────────────┘
 */

export class EditorVisibilityService {
    private static instance: EditorVisibilityService;
    
    private roleVisibility: EditorType[] = ['scene', 'ui-editor', 'logic-graph', 'layers', 'windows', 'database'];
    private assetVisibility: EditorType[] = ['scene', 'ui-editor', 'logic-graph', 'layers', 'windows', 'database'];
    private combinedVisibility: EditorType[] = ['scene', 'ui-editor', 'logic-graph', 'layers', 'windows', 'database'];

    private constructor() {
        // Dataflow Debug Registration
        DataflowServiceRegistry.registerTriggerCallback('editor-visibility', () => {
            console.log('[EditorVisibility] 🎯 TRIGGERED - State:', this.getState());
        });

        // Listen for asset events to recalculate visibility
        const eventBus = EventBus.getInstance();
        eventBus.subscribe('asset:loaded', () => this.recalculateAssetVisibility());
        eventBus.subscribe('asset:unloaded', () => this.recalculateAssetVisibility());

        if (DEBUG()) {
            console.log('[EditorVisibility] Initialized');
        }
    }

    public static getInstance(): EditorVisibilityService {
        if (!EditorVisibilityService.instance) {
            EditorVisibilityService.instance = new EditorVisibilityService();
        }
        return EditorVisibilityService.instance;
    }

    // ============================================
    // PUBLIC API
    // ============================================

    /**
     * Lädt die Role-basierte Sichtbarkeit aus der Datenbank
     */
    public async loadRoleVisibility(userRole: string): Promise<EditorType[]> {
        console.log('[EditorVisibility] 🔍 loadRoleVisibility START [v4.2.1]', { userRole, timestamp: Date.now() });
        try {
            const configs = await dataService.getAll<any>('EDITOR_VISIBILITY_CONFIG');
            console.log('[EditorVisibility] 🔍 DB Response:', {
                totalConfigs: configs.length,
                roles: configs.map((c: any) => c.roleName)
            });
            console.log('[EditorVisibility] 🔍 DB Response:', {
                totalConfigs: configs.length,
                roles: configs.map((c: any) => c.roleName)
            });
            const roleConfig = configs.find((c: any) => c.roleName === userRole);
            console.log('[EditorVisibility] 🔍 Found Config for', userRole, ':', roleConfig);
            
            if (roleConfig?.visibleEditors) {
                this.roleVisibility = roleConfig.visibleEditors as EditorType[];
            } else {
                // Default: all editors if no config found
                this.roleVisibility = ['scene', 'ui-editor', 'logic-graph', 'layers', 'windows', 'database'];
            }
            
            if (DEBUG()) {
                console.log('[EditorVisibility] Role visibility loaded:', this.roleVisibility);
            }
            
            this.recalculateCombined();
            return this.roleVisibility;
        } catch (error) {
            console.error('[EditorVisibility] Error loading role visibility:', error);
            return ['scene', 'ui-editor', 'logic-graph', 'layers', 'windows', 'database'];
        }
    }

    /**
     * Berechnet die Asset-basierte Sichtbarkeit aus geladenen Assets
     * BUG-A FIX: Diese Methode wird bei asset:loaded/unloaded aufgerufen
     */
    public recalculateAssetVisibility(): void {
        const assetManager = AssetManagerService.getInstance();
        const loadedAssets = assetManager.getLoadedAssets();
        
        if (loadedAssets.length === 0) {
            // No assets loaded = all editors available (from asset perspective)
            this.assetVisibility = ['scene', 'ui-editor', 'logic-graph', 'layers', 'windows', 'database'];
        } else {
            // UNION of all loaded assets' editor visibility
            // If ANY loaded asset allows an editor, it's visible
            const visibleSet = new Set<EditorType>();
            
            for (const asset of loadedAssets) {
                // Try to get editorVisibility from asset's configSchema
                let assetEditorVisibility: Record<string, boolean> | null = null;
                
                // Check if the asset has configSchema (it might be stored differently)
                const manifest = asset as any;
                if (manifest.editorVisibility) {
                    assetEditorVisibility = manifest.editorVisibility;
                } else if (manifest.configSchema?.editorVisibility) {
                    assetEditorVisibility = manifest.configSchema.editorVisibility;
                }
                
                if (assetEditorVisibility) {
                    // Add visible editors from this asset
                    const editors: EditorType[] = ['scene', 'ui-editor', 'logic-graph', 'windows', 'database'];
                    for (const editor of editors) {
                        if (assetEditorVisibility[editor] === true) {
                            visibleSet.add(editor);
                        }
                    }
                } else {
                    // Asset has no visibility config = all editors allowed
                    ['scene', 'ui-editor', 'logic-graph', 'layers', 'windows', 'database'].forEach(e => visibleSet.add(e as EditorType));
                }
            }
            
            this.assetVisibility = Array.from(visibleSet);
        }
        
        if (DEBUG()) {
            console.log('[EditorVisibility] Asset visibility recalculated:', this.assetVisibility);
        }
        
        this.recalculateCombined();
    }

    /**
     * Gibt die kombinierte Sichtbarkeit zurück (INTERSECTION von Role + Asset)
     */
    public getCombinedVisibility(): EditorType[] {
        return [...this.combinedVisibility];
    }

    /**
     * Gibt den aktuellen State zurück (für Debug)
     */
    public getState(): EditorVisibilityState {
        return {
            roleVisibility: [...this.roleVisibility],
            assetVisibility: [...this.assetVisibility],
            combinedVisibility: [...this.combinedVisibility]
        };
    }

    /**
     * Prüft ob ein Editor sichtbar ist
     */
    public isEditorVisible(editor: EditorType): boolean {
        return this.combinedVisibility.includes(editor);
    }

    // ============================================
    // PRIVATE HELPERS
    // ============================================

    /**
     * Berechnet die kombinierte Sichtbarkeit (INTERSECTION)
     * Ein Editor ist nur sichtbar wenn BEIDE erlauben:
     * - Role-Config erlaubt es
     * - Asset-Config erlaubt es (oder kein Asset geladen)
     */
    private recalculateCombined(): void {
        // INTERSECTION: Editor muss in BEIDEN Listen sein
        this.combinedVisibility = this.roleVisibility.filter(
            editor => this.assetVisibility.includes(editor)
        );
        
        if (DEBUG()) {
            console.log('[EditorVisibility] Combined visibility:', this.combinedVisibility);
        }
        
        // Publish event for UI to update
        EventBus.getInstance().publish('editor:visibility:changed', {
            visibleEditors: this.combinedVisibility
        });
    }
}

// Singleton export
export const editorVisibilityService = EditorVisibilityService.getInstance();

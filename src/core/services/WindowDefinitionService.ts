import { WindowDesign } from "../project/IProject";
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

/**
 * WindowDefinitionService
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_WINDOW_DEFINITION__?: boolean;
    __TRIGGER_WINDOW_DEFINITION__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_WINDOW_DEFINITION__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [Windows Editor / Library Panel]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ list() / listFull()     │ → Get all window definitions for project
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ get()                   │ → Get single window by ID
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ save()                  │ → Save window definition to localStorage
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ delete()                │ → Remove window definition
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - In-memory/localStorage persistence per project
 * - No external backend dependency
 * - Singleton pattern
 * - Supports Window, Popup, Hover display modes
 */

export interface WindowDesignSummary {
    id: string;
    name: string;
}

/**
 * WindowDefinitionService (Singleton)
 * Leichtgewichtige In‑Memory/LocalStorage Persistenz für Fenster/Popup‑Designs pro Projekt.
 * Kein externer Backend‑Write; dient als API‑Schicht für UI‑Kontrollen im Windows Editor.
 */
export class WindowDefinitionService {
    private static instance: WindowDefinitionService;

    public static getInstance(): WindowDefinitionService {
        if (!WindowDefinitionService.instance) {
            WindowDefinitionService.instance = new WindowDefinitionService();
            
            // Register trigger callback (use service ID from DataflowServiceRegistry)
            DataflowServiceRegistry.registerTriggerCallback('window-definition', () => {
              console.log('[WindowDefinitionService] 🎯 TRIGGERED - State:', {
                timestamp: new Date().toISOString(),
                note: 'Service uses localStorage per project, no global state',
              });
            });
            
            // Initialize trigger flag
            if (typeof window !== 'undefined') {
              (window as any).__TRIGGER_WINDOW_DEFINITION__ = false;
            }
        }
        return WindowDefinitionService.instance;
    }

    private storageKey(projectId: string): string {
        return `gfs-window-definitions:${projectId}`;
    }

    private read(projectId: string): Record<string, WindowDesign> {
        try {
            const raw = localStorage.getItem(this.storageKey(projectId));
            if (!raw) return {};
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === 'object') return parsed;
            return {};
        } catch {
            return {};
        }
    }

    private write(projectId: string, data: Record<string, WindowDesign>): void {
        try {
            localStorage.setItem(this.storageKey(projectId), JSON.stringify(data));
        } catch (e) {
            console.error('[WindowDefinitionService] Persist failed:', e);
        }
    }

    public async list(projectId: string): Promise<WindowDesignSummary[]> {
        const map = this.read(projectId);
        const result = Object.values(map).map(d => ({ id: d.id, name: d.name }));
        if (DEBUG()) console.log(`[WindowDefinitionService] list(${projectId}):`, { count: result.length, windows: result });
        return result;
    }

    /** Get all window designs with full data (for LibraryPanel categorization) */
    public async listFull(projectId: string): Promise<WindowDesign[]> {
        const map = this.read(projectId);
        return Object.values(map);
    }

    public async get(projectId: string, id: string): Promise<WindowDesign | null> {
        const map = this.read(projectId);
        return map[id] || null;
    }

    public async save(projectId: string, def: WindowDesign): Promise<void> {
        const map = this.read(projectId);
        map[def.id] = def;
        this.write(projectId, map);
    }

    public async delete(projectId: string, id: string): Promise<void> {
        const map = this.read(projectId);
        if (map[id]) {
            delete map[id];
            this.write(projectId, map);
        }
    }
}

export default WindowDefinitionService;

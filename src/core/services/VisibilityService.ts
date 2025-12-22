// --- GRAVITY DEBUG HEADER ---
declare global {
    interface Window {
        __DEBUG_VISIBILITY_SERVICE__?: boolean;
        __TRIGGER_VISIBILITY_SERVICE__?: boolean;
    }
}
const DEBUG = () => window.__DEBUG_VISIBILITY_SERVICE__ ?? false;
const TRIGGER = () => window.__TRIGGER_VISIBILITY_SERVICE__ ?? false;

import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';
import { VisibilityContext, UserRole } from '../types/VisibilityContext';

export class VisibilityService {
    private readonly SERVICE_ID = 'visibility-service';
    private static instance: VisibilityService;

    // Default context (Restrictive default)
    private context: VisibilityContext = {
        role: 'user',
        allowedNodes: [],
        allowedWidgets: []
    };

    private constructor() {
        DataflowServiceRegistry.registerTriggerCallback(this.SERVICE_ID, () => {
            if (TRIGGER()) {
                console.log(`[${this.SERVICE_ID}] 🎯 TRIGGERED - State:`, {
                    context: this.context
                });
            }
        });

        // Example/Smoke Test
        DataflowServiceRegistry.registerExampleCallback(this.SERVICE_ID, async () => {
            if (DEBUG()) console.log(`[${this.SERVICE_ID}] 🧪 Starting Mock Simulation...`);
            this.setContext({
                role: 'template_admin',
                allowedNodes: ['CalculateStatNode'],
                allowedWidgets: ['button']
            });
            console.log(`[${this.SERVICE_ID}] Node 'CalculateStatNode' visible?`, this.isNodeVisible('CalculateStatNode')); // Expected: true
            console.log(`[${this.SERVICE_ID}] Node 'ForbiddenNode' visible?`, this.isNodeVisible('ForbiddenNode')); // Expected: false
        });
    }

    public static getInstance(): VisibilityService {
        if (!VisibilityService.instance) {
            VisibilityService.instance = new VisibilityService();
        }
        return VisibilityService.instance;
    }

    /**
     * Updates the current visibility context.
     * Typically called by AuthContext or AssetManager when state changes.
     */
    public setContext(newContext: Partial<VisibilityContext>) {
        this.context = { ...this.context, ...newContext };
        if (DEBUG()) console.log(`[${this.SERVICE_ID}] Context Updated:`, this.context);
    }

    public getContext(): VisibilityContext {
        return { ...this.context };
    }

    /**
     * Determines if a Node Type is visible/usable in the current context.
     */
    public isNodeVisible(nodeType: string): boolean {
        // 1. SuperAdmin/Admin sees everything
        if (this.context.role === 'superadmin' || this.context.role === 'admin') {
            return true;
        }

        // 2. Template Admin: Only allow whitelisted nodes
        if (this.context.role === 'template_admin') {
            if (!this.context.allowedNodes) return false;
            return this.context.allowedNodes.includes(nodeType);
        }

        // 3. User: Minimal access (TODO: Define User logic)
        return false;
    }

    /**
     * Determines if a Widget (by ID/Type) is visible/usable.
     */
    public isWidgetVisible(widgetId: string): boolean {
        // 1. SuperAdmin/Admin sees everything
        if (this.context.role === 'superadmin' || this.context.role === 'admin') {
            return true;
        }

        // 2. Template Admin: Only allow whitelisted widgets
        if (this.context.role === 'template_admin') {
            if (!this.context.allowedWidgets) return false;
            return this.context.allowedWidgets.includes(widgetId);
        }

        return false;
    }
}

export const visibilityService = VisibilityService.getInstance();
export const VisibilityServiceInstance = VisibilityService.getInstance(); // Legacy alias support

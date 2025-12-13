/**
 * widgetStyleService
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_WIDGET_STYLE__?: boolean;
    __TRIGGER_WIDGET_STYLE__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_WIDGET_STYLE__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [Widget Render / Style Request]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getStyles()             │ → Get widget styles for project
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ saveStyles()            │ → Save widget styles (type or instance)
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getProjectStyles()      │ → Get all styles for a project
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ clearProjectStyles()    │ → Remove all styles on project delete
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - Per-project (mod-specific) styling
 * - Instance vs type-level styles
 * - In-memory storage (Phase 1)
 * - Export/import for persistence
 */

import { WidgetStyleOverride } from '../data/types';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

class WidgetStyleService {
    private styleOverrides: Map<string, WidgetStyleOverride> = new Map();

    constructor() {
        // Dataflow Debug Trigger Callback
        DataflowServiceRegistry.registerTriggerCallback('widget-style', () => {
            console.log('[WidgetStyleService] 🎯 TRIGGERED - Status:', {
                styleOverridesCount: this.styleOverrides.size,
                keys: Array.from(this.styleOverrides.keys())
            });
        });
    }

    /**
     * Generate composite key for style lookup
     * Format: projectId:widgetType[:widgetId]
     */
    private getKey(projectId: string, widgetType: string, widgetId?: string): string {
        return widgetId 
            ? `${projectId}:${widgetType}:${widgetId}`
            : `${projectId}:${widgetType}`;
    }

    /**
     * Get widget styles for a specific project
     * @param projectId - The mod/project ID
     * @param widgetType - Widget type (e.g., 'task-list')
     * @param widgetId - Optional widget instance ID
     * @returns Style overrides or undefined if not found
     */
    getStyles(projectId: string, widgetType: string, widgetId?: string): Record<string, any> | undefined {
        // Try instance-specific styles first
        if (widgetId) {
            const instanceKey = this.getKey(projectId, widgetType, widgetId);
            const instanceOverride = this.styleOverrides.get(instanceKey);
            if (instanceOverride) {
                return instanceOverride.styles;
            }
        }

        // Fall back to type-level styles
        const typeKey = this.getKey(projectId, widgetType);
        const typeOverride = this.styleOverrides.get(typeKey);
        return typeOverride?.styles;
    }

    /**
     * Save widget styles for a specific project
     * @param projectId - The mod/project ID
     * @param widgetType - Widget type (e.g., 'task-list')
     * @param styles - Style properties to save
     * @param widgetId - Optional widget instance ID
     */
    saveStyles(
        projectId: string, 
        widgetType: string, 
        styles: Record<string, any>,
        widgetId?: string
    ): void {
        const key = this.getKey(projectId, widgetType, widgetId);
        const now = new Date().toISOString();

        const existing = this.styleOverrides.get(key);
        const override: WidgetStyleOverride = {
            id: existing?.id || this.generateId(),
            projectId,
            widgetType,
            widgetId,
            styles,
            createdAt: existing?.createdAt || now,
            updatedAt: now
        };

        this.styleOverrides.set(key, override);
        console.log(`[WidgetStyleService] Saved styles for ${key}`, styles);
    }

    /**
     * Delete widget styles
     * @param projectId - The mod/project ID
     * @param widgetType - Widget type
     * @param widgetId - Optional widget instance ID
     */
    deleteStyles(projectId: string, widgetType: string, widgetId?: string): boolean {
        const key = this.getKey(projectId, widgetType, widgetId);
        const deleted = this.styleOverrides.delete(key);
        if (deleted) {
            console.log(`[WidgetStyleService] Deleted styles for ${key}`);
        }
        return deleted;
    }

    /**
     * Get all style overrides for a project
     * @param projectId - The mod/project ID
     * @returns Array of all widget style overrides for the project
     */
    getProjectStyles(projectId: string): WidgetStyleOverride[] {
        const projectStyles: WidgetStyleOverride[] = [];
        this.styleOverrides.forEach((override) => {
            if (override.projectId === projectId) {
                projectStyles.push(override);
            }
        });
        return projectStyles;
    }

    /**
     * Clear all styles for a project (e.g., on project deletion)
     * @param projectId - The mod/project ID
     */
    clearProjectStyles(projectId: string): number {
        let count = 0;
        const keysToDelete: string[] = [];
        
        this.styleOverrides.forEach((override, key) => {
            if (override.projectId === projectId) {
                keysToDelete.push(key);
            }
        });

        keysToDelete.forEach(key => {
            this.styleOverrides.delete(key);
            count++;
        });

        console.log(`[WidgetStyleService] Cleared ${count} style overrides for project ${projectId}`);
        return count;
    }

    /**
     * Reset all styles (mainly for testing)
     */
    reset(): void {
        this.styleOverrides.clear();
        console.log('[WidgetStyleService] All styles reset');
    }

    /**
     * Generate unique ID (simple implementation)
     * In Phase 2, this will be replaced by Appwrite document ID
     */
    private generateId(): string {
        return `style_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    /**
     * Export all styles (for debugging or persistence)
     */
    exportStyles(): WidgetStyleOverride[] {
        return Array.from(this.styleOverrides.values());
    }

    /**
     * Import styles (for loading from storage)
     * @param overrides - Array of style overrides to import
     */
    importStyles(overrides: WidgetStyleOverride[]): void {
        overrides.forEach(override => {
            const key = this.getKey(override.projectId, override.widgetType, override.widgetId);
            this.styleOverrides.set(key, override);
        });
        console.log(`[WidgetStyleService] Imported ${overrides.length} style overrides`);
    }
}

// Singleton instance
export const widgetStyleService = new WidgetStyleService();

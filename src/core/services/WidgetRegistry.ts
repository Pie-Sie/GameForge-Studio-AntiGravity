/**
 * WidgetRegistry
 * 
 * DEBUG-PFLICHT-BLOCK
 */
import { WidgetManifest, WidgetRegistryEntry } from '../types/SelfManifest';
import React from 'react';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

declare global {
  interface Window {
    __DEBUG_WIDGET_REGISTRY__?: boolean;
    __TRIGGER_WIDGET_REGISTRY__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_WIDGET_REGISTRY__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [Widget Component Import / App Start]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ register()              │ → Registers widget manifest + component
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ get() / getManifest()   │ → Retrieve component or manifest by ID
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getAll() / getByCategory│ → List/filter registered widgets
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ updateComponent()       │ → Hot-reload support
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - Self-registration pattern (widgets register on import)
 * - React component + manifest storage
 * - Category-based filtering
 * - Hot-reload support (updateComponent)
 */

class WidgetRegistryClass {
    private registry: Map<string, WidgetRegistryEntry> = new Map();

    /**
     * Registriert ein Widget mit seinem Manifest
     * Wird automatisch beim Import der Widget-Datei aufgerufen
     */
    register(manifest: WidgetManifest, component: React.ComponentType<any>): void {
        if (this.registry.has(manifest.id)) {
            console.warn(`⚠️ Widget '${manifest.id}' bereits registriert - wird überschrieben`);
        }

        if (DEBUG()) console.log(`[WidgetRegistry] Registering widget:`, { id: manifest.id, name: manifest.name, category: manifest.category });
        this.registry.set(manifest.id, { manifest, component });
    }

    /**
     * Holt ein Widget-Component aus der Registry
     */
    get(widgetId: string): React.ComponentType<any> | undefined {
        const entry = this.registry.get(widgetId);
        return entry?.component;
    }

    /**
     * Holt das Manifest eines Widgets
     */
    getManifest(widgetId: string): WidgetManifest | undefined {
        const entry = this.registry.get(widgetId);
        return entry?.manifest;
    }

    /**
     * Holt alle registrierten Widgets
     */
    getAll(): WidgetRegistryEntry[] {
        return Array.from(this.registry.values());
    }

    /**
     * Holt alle Widget-Manifests (für DB Seed)
     */
    getAllManifests(): WidgetManifest[] {
        return Array.from(this.registry.values()).map(entry => entry.manifest);
    }

    /**
     * Holt Widgets nach Kategorie
     */
    getByCategory(category: string): WidgetRegistryEntry[] {
        return this.getAll().filter(entry => entry.manifest.category === category);
    }

    /**
     * Prüft ob ein Widget existiert
     */
    has(widgetId: string): boolean {
        return this.registry.has(widgetId);
    }

    /**
     * Entfernt ein Widget aus der Registry (für Hot-Reload)
     */
    unregister(widgetId: string): void {
        this.registry.delete(widgetId);
        console.log(`🗑️ Widget entfernt: ${widgetId}`);
    }

    /**
     * Leert die Registry komplett (für Tests)
     */
    clear(): void {
        this.registry.clear();
        console.log('🗑️ Widget Registry geleert');
    }

    /**
     * Hot-Reload: Aktualisiert ein Widget-Component
     */
    updateComponent(widgetId: string, component: React.ComponentType<any>): void {
        const entry = this.registry.get(widgetId);
        if (entry) {
            entry.component = component;
            console.log(`🔥 Widget Component aktualisiert: ${widgetId}`);
        } else {
            console.warn(`⚠️ Widget '${widgetId}' nicht gefunden - kann nicht aktualisiert werden`);
        }
    }
}

// Singleton Export
export const WidgetRegistry = new WidgetRegistryClass();

// Register trigger callback for Dataflow Debug (use service ID from DataflowServiceRegistry)
DataflowServiceRegistry.registerTriggerCallback('widget-registry', () => {
  const allWidgets = WidgetRegistry.getAllManifests();
  console.log('[WidgetRegistry] 🎯 TRIGGERED - State:', {
    timestamp: new Date().toISOString(),
    totalWidgets: allWidgets.length,
    widgetIds: allWidgets.map(w => w.id),
    categories: Array.from(new Set(allWidgets.map(w => w.category))),
  });
});

// Trigger callback wird bei App-Start über registerTriggerCallback() aktiviert
if (typeof window !== 'undefined') {
  (window as any).__TRIGGER_WIDGET_REGISTRY__ = false;
}

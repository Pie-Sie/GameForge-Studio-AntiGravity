/**
 * LayerLibraryService
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_LAYER_LIBRARY__?: boolean;
    __TRIGGER_LAYER_LIBRARY__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_LAYER_LIBRARY__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [Project Load / Node Create]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ initialize(projectId)   │ → Sets currentProjectId
 *   └──────────┬──────────────┘        → Calls load()
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ load()                  │ → LocalStorage: layerLibrary_{projectId}
 *   └──────────┬──────────────┘        → Parses JSON, validates items
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ addItem(item)           │ → Validates via LayerItemValidator
 *   └──────────┬──────────────┘        → Adds to library.items[]
 *          │                            → Saves to localStorage
 *          ▼
 *   ┌─────────────────────────┐
 *   │ EventBus publish        │ → 'layer:item-added'
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - PERSISTENT storage (survives F5)
 * - LocalStorage per project
 * - Validation via LayerItemValidator
 * - EventBus integration
 */

import type {
  LayerItem,
  LayerLibrary,
  LayerItemType,
  CanvasStatus,
  NodeMetadata,
  GroupMetadata,
} from './types/LayerLibrary.types';
import { LayerItemValidator } from './validation/LayerItemValidator';
import { EventBus } from '../../ecs/EventBus';
import { DataflowServiceRegistry } from '../../ui/admin/dataflow-debugging/DataflowServiceRegistry';

/**
 * LayerLibraryService - Singleton Service
 */
export class LayerLibraryService {
  private static instance: LayerLibraryService;
  private library: LayerLibrary | null = null;
  private currentProjectId: string | null = null;
  private validator: LayerItemValidator;
  private eventBus: EventBus;

  private constructor() {
    this.validator = LayerItemValidator.getInstance();
    this.eventBus = EventBus.getInstance();

    // PHASE 0.10.4: Dataflow Debug Callback Registration
    DataflowServiceRegistry.registerTriggerCallback('lg-layer-library', () => {
      if (DEBUG()) console.log('[LayerLibrary] 🎯 TRIGGERED - State:', {
        currentProjectId: this.currentProjectId,
        hasLibrary: !!this.library,
        itemCount: this.library?.items?.length || 0
      });
    });
  }

  /**
   * Singleton Instance
   */
  public static getInstance(): LayerLibraryService {
    if (!LayerLibraryService.instance) {
      LayerLibraryService.instance = new LayerLibraryService();
    }
    return LayerLibraryService.instance;
  }

  // ==================== INITIALIZATION ====================

  /**
   * Initialisiert Service für Projekt
   * 
   * @param projectId - Project ID
   */
  public async initialize(projectId: string): Promise<void> {
    this.currentProjectId = projectId;
    await this.load();
  }

  /**
   * Gibt aktuelles Projekt zurück
   */
  public getCurrentProjectId(): string | null {
    return this.currentProjectId;
  }

  // ==================== CRUD OPERATIONS ====================

  /**
   * Fügt Layer Item hinzu
   * 
   * @param item - Item ohne ID + createdAt (werden generiert)
   * @returns Created Layer Item
   */
  public addItem(
    item: Omit<LayerItem, 'id' | 'createdAt'>
  ): LayerItem {
    this.ensureInitialized();

    const newItem: LayerItem = {
      ...item,
      id: this.validator.generateId(item.type),
      createdAt: Date.now(),
    };

    // Validate
    const validation = this.validator.validate(newItem);
    if (!validation.valid) {
      throw new Error(`Invalid LayerItem: ${validation.errors.join(', ')}`);
    }

    // Add to Library
    this.library!.items.push(newItem);
    this.library!.lastModified = Date.now();

    // Persist
    this.save();

    // EventBus Notification
    this.notifyItemAdded(newItem);

    return newItem;
  }

  /**
   * Entfernt Layer Item
   * 
   * @param itemId - Item ID
   * @returns true wenn erfolgreich, false wenn nicht gefunden
   */
  public removeItem(itemId: string): boolean {
    this.ensureInitialized();

    if (DEBUG()) console.log('[LayerLibrary] removeItem called:', { itemId, currentItems: this.library!.items.length });

    const index = this.library!.items.findIndex((i) => i.id === itemId);
    if (index === -1) {
      if (DEBUG()) console.warn('[LayerLibrary] removeItem: Item NOT FOUND:', itemId);
      return false;
    }

    this.library!.items.splice(index, 1);
    this.library!.lastModified = Date.now();

    if (DEBUG()) console.log('[LayerLibrary] removeItem: Item removed. New count:', this.library!.items.length);

    // Persist
    this.save();

    if (DEBUG()) console.log('[LayerLibrary] removeItem: Saved to localStorage');

    // EventBus Notification
    this.notifyItemRemoved(itemId);

    return true;
  }

  /**
   * Aktualisiert Layer Item
   * 
   * @param itemId - Item ID
   * @param updates - Partial Updates
   * @returns Updated Item oder null wenn nicht gefunden
   */
  public updateItem(
    itemId: string,
    updates: Partial<Omit<LayerItem, 'id' | 'createdAt'>>
  ): LayerItem | null {
    this.ensureInitialized();

    const item = this.library!.items.find((i) => i.id === itemId);
    if (!item) {
      return null;
    }

    // Apply Updates
    Object.assign(item, updates);
    item.lastModified = Date.now(); // Update timestamp
    this.library!.lastModified = Date.now();

    // Validate (skip validation if only metadata updated, as name is still intact)
    // PHASE 5 FIX: Only validate if critical fields (name, type) are updated
    const criticalFieldsUpdated = updates.name !== undefined || updates.type !== undefined;
    if (criticalFieldsUpdated) {
      const validation = this.validator.validate(item);
      if (!validation.valid) {
        throw new Error(`Invalid LayerItem after update: ${validation.errors.join(', ')}`);
      }
    }

    // Persist
    this.save();

    // EventBus Notification
    this.notifyItemUpdated(item);

    return item;
  }

  /**
   * Holt Layer Item
   */
  public getItem(itemId: string): LayerItem | null {
    this.ensureInitialized();
    return this.library!.items.find((i) => i.id === itemId) || null;
  }

  /**
   * Holt alle Layer Items
   */
  public getAllItems(): LayerItem[] {
    this.ensureInitialized();
    return [...this.library!.items];
  }

  // ==================== FILTERING ====================

  /**
   * Holt nur Node Items
   */
  public getNodeItems(): LayerItem[] {
    return this.getAllItems().filter((i) => i.type === 'node');
  }

  /**
   * Holt nur Group Items
   */
  public getGroupItems(): LayerItem[] {
    return this.getAllItems().filter((i) => i.type === 'group');
  }

  /**
   * Holt geladene Items (im Canvas)
   */
  public getLoadedItems(): LayerItem[] {
    return this.getAllItems().filter((i) => i.canvasStatus === 'loaded');
  }

  /**
   * Holt ungeladene Items (nur in Library)
   */
  public getUnloadedItems(): LayerItem[] {
    return this.getAllItems().filter((i) => i.canvasStatus === 'unloaded');
  }

  // ==================== CANVAS STATUS MANAGEMENT ====================

  /**
   * Markiert Item als geladen (im Canvas)
   */
  public markAsLoaded(itemId: string): void {
    this.updateCanvasStatus(itemId, 'loaded');
  }

  /**
   * Markiert Item als ungeladen (nicht im Canvas)
   */
  public markAsUnloaded(itemId: string): void {
    this.updateCanvasStatus(itemId, 'unloaded');
  }

  /**
   * Aktualisiert Canvas Status
   */
  private updateCanvasStatus(itemId: string, status: CanvasStatus): void {
    const item = this.updateItem(itemId, { canvasStatus: status });
    if (item) {
    }
  }

  // ==================== PERSISTENCE ====================

  /**
   * Speichert Library in LocalStorage
   */
  public save(): void {
    this.ensureInitialized();

    const key = this.getStorageKey();
    try {
      localStorage.setItem(key, JSON.stringify(this.library));
    } catch (error) {
      throw new Error('Failed to save Layer Library to LocalStorage');
    }
  }

  /**
   * Lädt Library aus LocalStorage
   */
  public async load(): Promise<LayerLibrary> {
    if (!this.currentProjectId) {
      throw new Error('Cannot load: No project initialized');
    }

    const key = this.getStorageKey();
    try {
      const data = localStorage.getItem(key);

      if (data) {
        this.library = JSON.parse(data);

        // BUGFIX: Do NOT reset canvasStatus to 'unloaded'!
        // The status is already correctly set when nodes are created/loaded
        // Resetting breaks the persistence logic in restoreCanvas()

        // REMOVED: Duplicate deletion logic
        // Multiple nodes with the same name are VALID (e.g. multiple "Add" nodes)
        // Nodes are identified by their unique ID, not by name

      } else {
        // Initialize empty Library
        this.library = {
          projectId: this.currentProjectId,
          version: '1.0.0',
          items: [],
          lastModified: Date.now(),
        };
      }

      return this.library;
    } catch (error) {
      throw new Error('Failed to load Layer Library from LocalStorage');
    }
  }

  /**
   * Löscht Library (für Tests/Reset)
   */
  public clear(): void {
    this.ensureInitialized();

    this.library!.items = [];
    this.library!.lastModified = Date.now();
    this.save();

  }

  /**
   * LocalStorage Key
   */
  private getStorageKey(): string {
    return `layerLibrary_${this.currentProjectId}`;
  }

  // ==================== EVENTBUS ====================

  /**
   * Notifiziert über neues Item
   */
  private notifyItemAdded(item: LayerItem): void {
    this.eventBus.publish('layer:item-added', { item });
  }

  /**
   * Notifiziert über entferntes Item
   */
  private notifyItemRemoved(itemId: string): void {
    this.eventBus.publish('layer:item-removed', { itemId });
  }

  /**
   * Notifiziert über aktualisiertes Item
   */
  private notifyItemUpdated(item: LayerItem): void {
    this.eventBus.publish('layer:item-updated', { item });
  }

  // ==================== CONNECTION PERSISTENCE (BUG-002 FIX) ====================

  /**
   * Speichert alle Connections global (für F5 Persistenz)
   * @param connections - Array von Connection-Objekten
   */
  public saveConnections(connections: Array<{
    id: string;
    fromNodeId: string;
    fromPortId: string;
    toNodeId: string;
    toPortId: string;
    fromLayerItemId?: string;
    toLayerItemId?: string;
  }>): void {
    this.ensureInitialized();
    this.library!.connections = connections;
    this.library!.lastModified = Date.now();
    this.save();
    if (DEBUG()) console.log('[LayerLibraryService] 🔗 Saved connections:', connections.length);
  }

  /**
   * Holt alle gespeicherten Connections
   */
  public getConnections(): Array<{
    id: string;
    fromNodeId: string;
    fromPortId: string;
    toNodeId: string;
    toPortId: string;
    fromLayerItemId?: string;
    toLayerItemId?: string;
  }> {
    this.ensureInitialized();
    return this.library!.connections || [];
  }

  // ==================== HELPERS ====================

  /**
   * Stellt sicher dass Service initialisiert ist
   */
  private ensureInitialized(): void {
    if (!this.library || !this.currentProjectId) {
      throw new Error('LayerLibraryService not initialized. Call initialize(projectId) first.');
    }
  }
}

/**
 * Singleton Export
 */
export const layerLibraryService = LayerLibraryService.getInstance();

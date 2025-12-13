/**
 * LayerLibrary Types
 * 
 * Type definitions for the 2-Layer Logic Graph Architecture.
 * 
 * ARCHITECTURE:
 * - EBENE 1: LayersPanel (PERSISTENT) - Überlebt F5/Reload
 * - EBENE 2: Canvas (NON-PERSISTENT) - Runtime-Only
 * 
 * @module LayerLibrary.types
 */

/**
 * Canvas Status für Layer Items
 */
export type CanvasStatus = 'loaded' | 'unloaded';

/**
 * Layer Item Type
 */
export type LayerItemType = 'node' | 'group';

/**
 * Metadata für Node Layer Items
 */
export interface NodeMetadata {
  nodeType: string;
  properties: Record<string, any>;
}

/**
 * Metadata für Group Layer Items
 */
export interface GroupMetadata {
  groupData: {
    x: number;
    y: number;
    nodeIds: string[];
    width: number;
    height: number;
    note?: string;
    hidden?: boolean;
    locked?: boolean;
    collapsed?: boolean;
    originalWidth?: number; // BUGFIX PHASE 5: Store expanded width before collapse
    originalHeight?: number; // BUGFIX PHASE 5: Store expanded height before collapse
    originalY?: number; // BUGFIX PHASE 5: Store expanded Y before collapse
    color?: string;
    parentId?: string;
  };
}

/**
 * Layer Item - Einzelnes Element in der Layer Library
 * 
 * Repräsentiert eine persistente Node- oder Group-Definition.
 * Kann in Canvas geladen/entladen werden ohne die Library-Definition zu verlieren.
 */
export interface LayerItem {
  /** Unique ID (layer-node-xxx oder layer-group-xxx) */
  id: string;

  /** Item Type */
  type: LayerItemType;

  /** Display Name */
  name: string;

  /** Creation Timestamp */
  createdAt: number;

  /** Type-specific Metadata */
  metadata: NodeMetadata | GroupMetadata;

  /** Aktueller Canvas-Status */
  canvasStatus: CanvasStatus;
}

/**
 * Layer Library - Complete Library für ein Projekt
 * 
 * Persistiert in LocalStorage: layerLibrary_{projectId}
 */
export interface LayerLibrary {
  /** Project ID */
  projectId: string;

  /** Schema Version (für zukünftige Migrations) */
  version: string;

  /** Alle Layer Items */
  items: LayerItem[];

  /** BUGFIX BUG-002: Global connections (persisted across F5) */
  connections?: Array<{
    id: string;
    fromNodeId: string;
    fromPortId: string;
    toNodeId: string;
    toPortId: string;
    fromLayerItemId?: string; // Optional: Layer ID for mapping
    toLayerItemId?: string;
  }>;

  /** Last Modification Timestamp */
  lastModified: number;
}

/**
 * EventBus Event Payloads
 */
export interface LayerItemAddedEvent {
  item: LayerItem;
}

export interface LayerItemRemovedEvent {
  itemId: string;
}

export interface LayerItemUpdatedEvent {
  item: LayerItem;
}

/**
 * Type Guards
 */
export function isNodeMetadata(metadata: any): metadata is NodeMetadata {
  return metadata && typeof metadata.nodeType === 'string';
}

export function isGroupMetadata(metadata: any): metadata is GroupMetadata {
  return metadata && metadata.groupData && Array.isArray(metadata.groupData.nodeIds);
}

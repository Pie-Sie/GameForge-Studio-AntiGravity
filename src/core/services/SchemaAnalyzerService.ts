/**
 * SchemaAnalyzerService.ts
 * 
 * Analysiert Node-Referenzen zu Datenbankfeldern und Collections.
 * Scannt Logic Graph und mapped DB-Operationen zu Nodes.
 * 
 * DEBUG FLAGS:
 * - window.__DEBUG_SCHEMA_ANALYZER__ (boolean) - Aktiviert detaillierte Logs
 * - window.__TRIGGER_SCHEMA_ANALYZER__ (function) - Manueller Trigger für Analyse
 */

import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

// ============================================================================
// INTERFACES
// ============================================================================

export interface NodeRef {
  nodeId: string;
  nodeType: string;
  nodeName: string;
  portId?: string; // Welcher Port nutzt den Wert
}

export interface FieldUsage {
  collection: string;
  field: string;
  creates: NodeRef[]; // Nodes die diesen Wert erstellen
  reads: NodeRef[]; // Nodes die diesen Wert lesen
  updates: NodeRef[]; // Nodes die diesen Wert ändern
  deletes: NodeRef[]; // Nodes die diesen Wert löschen
}

export interface CollectionUsage {
  collection: string;
  fields: Map<string, FieldUsage>;
  totalNodes: number;
}

interface SerializedNode {
  id: string;
  type: string;
  name?: string;
  data?: any;
  inputs?: Record<string, any>;
  outputs?: Record<string, any>;
}

interface SerializedGraph {
  nodes: SerializedNode[];
  connections: any[];
}

// ============================================================================
// DEBUG SYSTEM
// ============================================================================

declare global {
  interface Window {
    __DEBUG_SCHEMA_ANALYZER__?: boolean;
    __TRIGGER_SCHEMA_ANALYZER__?: () => void;
  }
}

const DEBUG = () => window.__DEBUG_SCHEMA_ANALYZER__ ?? false;

// ============================================================================
// SCHEMA ANALYZER SERVICE (SINGLETON)
// ============================================================================

class SchemaAnalyzerService {
  private static instance: SchemaAnalyzerService;
  private collectionUsage: Map<string, CollectionUsage> = new Map();
  private nodeReferences: Map<string, NodeRef> = new Map();
  private lastAnalysisTimestamp: string | null = null;

  private constructor() {
    if (DEBUG()) console.log('[SchemaAnalyzer] Initialized');
    this.registerDebugTrigger();
  }

  public static getInstance(): SchemaAnalyzerService {
    if (!SchemaAnalyzerService.instance) {
      SchemaAnalyzerService.instance = new SchemaAnalyzerService();
    }
    return SchemaAnalyzerService.instance;
  }

  // ==========================================================================
  // DEBUG TRIGGER REGISTRATION
  // ==========================================================================

  private registerDebugTrigger(): void {
    window.__TRIGGER_SCHEMA_ANALYZER__ = () => {
      console.log('[SchemaAnalyzer] 🎯 MANUAL TRIGGER');
      console.log('[SchemaAnalyzer] State:', {
        timestamp: new Date().toISOString(),
        collections: this.collectionUsage.size,
        nodeReferences: this.nodeReferences.size,
        lastAnalysis: this.lastAnalysisTimestamp,
      });
    };

    DataflowServiceRegistry.registerTriggerCallback('schema-analyzer', () => {
      console.log('[SchemaAnalyzer] 🎯 DATAFLOW TRIGGER');
      this.logCurrentState();
    });

    if (DEBUG())
      console.log('[SchemaAnalyzer] Debug trigger registered: window.__TRIGGER_SCHEMA_ANALYZER__()');
  }

  // ==========================================================================
  // PUBLIC API
  // ==========================================================================

  /**
   * Analysiert alle Nodes im Logic Graph und erkennt DB-Operationen
   */
  public async analyzeNodeReferences(graph: SerializedGraph): Promise<void> {
    if (DEBUG()) console.log('[SchemaAnalyzer] Starting analysis...', { nodeCount: graph.nodes.length });

    this.collectionUsage.clear();
    this.nodeReferences.clear();

    for (const node of graph.nodes) {
      await this.analyzeNode(node);
    }

    this.lastAnalysisTimestamp = new Date().toISOString();

    if (DEBUG()) {
      console.log('[SchemaAnalyzer] ✅ Analysis complete:', {
        collections: this.collectionUsage.size,
        nodeReferences: this.nodeReferences.size,
        timestamp: this.lastAnalysisTimestamp,
      });
    }
  }

  /**
   * Gibt Liste von Nodes zurück die dieses Feld nutzen
   */
  public getFieldUsage(collection: string, field: string): FieldUsage | null {
    const collectionUsage = this.collectionUsage.get(collection);
    if (!collectionUsage) {
      if (DEBUG()) console.warn('[SchemaAnalyzer] Collection not found:', collection);
      return null;
    }

    const fieldUsage = collectionUsage.fields.get(field);
    if (!fieldUsage) {
      if (DEBUG()) console.warn('[SchemaAnalyzer] Field not found:', { collection, field });
      return null;
    }

    return fieldUsage;
  }

  /**
   * Gibt alle Collections zurück die im Graph referenziert werden
   */
  public getCollections(): string[] {
    return Array.from(this.collectionUsage.keys());
  }

  /**
   * Gibt alle Felder einer Collection zurück
   */
  public getCollectionFields(collection: string): string[] {
    const collectionUsage = this.collectionUsage.get(collection);
    if (!collectionUsage) return [];

    return Array.from(collectionUsage.fields.keys());
  }

  /**
   * Gibt CollectionUsage-Objekt zurück
   */
  public getCollectionUsage(collection: string): CollectionUsage | null {
    return this.collectionUsage.get(collection) || null;
  }

  /**
   * Gibt alle Node-Referenzen zurück
   */
  public getAllNodeReferences(): NodeRef[] {
    return Array.from(this.nodeReferences.values());
  }

  // ==========================================================================
  // PRIVATE METHODS
  // ==========================================================================

  private async analyzeNode(node: SerializedNode): Promise<void> {
    const nodeRef: NodeRef = {
      nodeId: node.id,
      nodeType: node.type,
      nodeName: node.name || node.type,
    };

    this.nodeReferences.set(node.id, nodeRef);

    // Erkenne DB-Operationen anhand des Node-Typs
    const operationType = this.detectOperationType(node.type);
    if (!operationType) {
      if (DEBUG()) console.log('[SchemaAnalyzer] No DB operation detected:', node.type);
      return;
    }

    // Extrahiere Collection und Felder aus Node-Daten
    const collection = this.extractCollection(node);
    if (!collection) {
      if (DEBUG()) console.warn('[SchemaAnalyzer] Could not extract collection from node:', node.id);
      return;
    }

    const fields = this.extractFields(node);

    if (DEBUG()) {
      console.log('[SchemaAnalyzer] Analyzing node:', {
        nodeId: node.id,
        nodeType: node.type,
        operation: operationType,
        collection,
        fields,
      });
    }

    // Registriere Nutzung
    for (const field of fields) {
      this.registerFieldUsage(collection, field, nodeRef, operationType);
    }
  }

  private detectOperationType(
    nodeType: string
  ): 'creates' | 'reads' | 'updates' | 'deletes' | null {
    const lowerType = nodeType.toLowerCase();

    if (lowerType.includes('create') || lowerType.includes('insert')) return 'creates';
    if (lowerType.includes('read') || lowerType.includes('get') || lowerType.includes('query'))
      return 'reads';
    if (lowerType.includes('update') || lowerType.includes('set')) return 'updates';
    if (lowerType.includes('delete') || lowerType.includes('remove')) return 'deletes';

    return null;
  }

  private extractCollection(node: SerializedNode): string | null {
    // Versuche aus node.data zu extrahieren
    if (node.data) {
      if (typeof node.data === 'object') {
        if ('collection' in node.data && typeof node.data.collection === 'string') {
          return node.data.collection;
        }
        if ('collectionId' in node.data && typeof node.data.collectionId === 'string') {
          return node.data.collectionId;
        }
        if ('tableName' in node.data && typeof node.data.tableName === 'string') {
          return node.data.tableName;
        }
      }
    }

    // Versuche aus Node-Name zu extrahieren (z.B. "TaskCreateNode" → "tasks")
    const match = node.type.match(/^([A-Z][a-z]+)/);
    if (match) {
      const entityName = match[1].toLowerCase();
      return entityName + 's'; // Plural (z.B. "task" → "tasks")
    }

    return null;
  }

  private extractFields(node: SerializedNode): string[] {
    const fields: string[] = [];

    // Versuche aus node.data zu extrahieren
    if (node.data && typeof node.data === 'object') {
      if ('fields' in node.data && Array.isArray(node.data.fields)) {
        fields.push(...node.data.fields.filter((f) => typeof f === 'string'));
      }

      // Fallback: Alle Keys als Felder interpretieren
      const dataKeys = Object.keys(node.data).filter(
        (key) => !['collection', 'collectionId', 'tableName', 'nodeId', 'type'].includes(key)
      );
      fields.push(...dataKeys);
    }

    // Versuche aus inputs zu extrahieren
    if (node.inputs) {
      const inputKeys = Object.keys(node.inputs);
      fields.push(...inputKeys);
    }

    // Versuche aus outputs zu extrahieren
    if (node.outputs) {
      const outputKeys = Object.keys(node.outputs);
      fields.push(...outputKeys);
    }

    // Dedupliziere
    return Array.from(new Set(fields));
  }

  private registerFieldUsage(
    collection: string,
    field: string,
    nodeRef: NodeRef,
    operation: 'creates' | 'reads' | 'updates' | 'deletes'
  ): void {
    // Hole oder erstelle CollectionUsage
    let collectionUsage = this.collectionUsage.get(collection);
    if (!collectionUsage) {
      collectionUsage = {
        collection,
        fields: new Map(),
        totalNodes: 0,
      };
      this.collectionUsage.set(collection, collectionUsage);
    }

    // Hole oder erstelle FieldUsage
    let fieldUsage = collectionUsage.fields.get(field);
    if (!fieldUsage) {
      fieldUsage = {
        collection,
        field,
        creates: [],
        reads: [],
        updates: [],
        deletes: [],
      };
      collectionUsage.fields.set(field, fieldUsage);
    }

    // Füge NodeRef zur entsprechenden Liste hinzu
    if (!fieldUsage[operation].some((ref) => ref.nodeId === nodeRef.nodeId)) {
      fieldUsage[operation].push(nodeRef);
    }

    collectionUsage.totalNodes++;

    if (DEBUG()) {
      console.log('[SchemaAnalyzer] Registered field usage:', {
        collection,
        field,
        operation,
        nodeId: nodeRef.nodeId,
      });
    }
  }

  private logCurrentState(): void {
    console.log('[SchemaAnalyzer] 📊 CURRENT STATE:', {
      timestamp: new Date().toISOString(),
      collections: Array.from(this.collectionUsage.keys()),
      collectionsDetail: Array.from(this.collectionUsage.entries()).map(([coll, usage]) => ({
        collection: coll,
        fields: Array.from(usage.fields.keys()),
        totalNodes: usage.totalNodes,
      })),
      nodeReferences: this.nodeReferences.size,
      lastAnalysis: this.lastAnalysisTimestamp,
    });
  }
}

// ============================================================================
// EXPORT SINGLETON INSTANCE
// ============================================================================

export default SchemaAnalyzerService.getInstance();

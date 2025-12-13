/**
 * LocalStorageCleanupService
 * 
 * Werkzeug zum Analysieren und Bereinigen von korrupten LayerLibrary-Daten.
 * 
 * VERWENDUNG:
 * - Im Debug Panel als "Cleanup Corrupted Nodes" Button
 * - Findet Nodes mit ungültigen nodeTypes (UUID-Prefix)
 * - Entfernt nur korrupte Nodes, behält valide Nodes
 * 
 * INTEGRATION:
 * - LogicGraphDebugService.getActions() → neue Cleanup-Action
 * 
 * @module LocalStorageCleanupService
 */

import type { LayerLibrary, LayerItem, NodeMetadata } from '../logicgraph/types/LayerLibrary.types';
import { DataflowServiceRegistry } from '../../ui/admin/dataflow-debugging/DataflowServiceRegistry';

/**
 * Analyse-Ergebnis
 */
export interface CleanupAnalysis {
  /** Gesamt-Anzahl Nodes */
  totalNodes: number;
  /** Anzahl korrupter Nodes */
  corruptedNodes: number;
  /** IDs der korrupten Nodes */
  corruptedNodeIds: string[];
  /** Anzahl valider Nodes */
  validNodes: number;
}

/**
 * LocalStorageCleanupService - Singleton
 */
export class LocalStorageCleanupService {
  private static instance: LocalStorageCleanupService;

  private constructor() {
    // PHASE 0.10.6: Dataflow Debug Callback Registration
    DataflowServiceRegistry.registerTriggerCallback('local-storage-cleanup', () => {
      console.log('[LocalStorageCleanup] 🎯 TRIGGERED - State:', {
        instanceExists: !!LocalStorageCleanupService.instance
      });
    });
  }

  /**
   * Singleton Instance
   */
  public static getInstance(): LocalStorageCleanupService {
    if (!LocalStorageCleanupService.instance) {
      LocalStorageCleanupService.instance = new LocalStorageCleanupService();
    }
    return LocalStorageCleanupService.instance;
  }

  /**
   * Analysiert LayerLibrary und findet korrupte Nodes
   * 
   * KRITERIUM: nodeType ist UUID-Fragment (8 Hex-Zeichen)
   * 
   * @param projectId - Projekt-ID
   * @returns CleanupAnalysis
   */
  public analyzeCorruptedData(projectId: string): CleanupAnalysis {
    const key = `layerLibrary_${projectId}`;
    const data = localStorage.getItem(key);

    if (!data) {
      return { totalNodes: 0, corruptedNodes: 0, corruptedNodeIds: [], validNodes: 0 };
    }

    try {
      const library: LayerLibrary = JSON.parse(data);
      const nodes = library.items.filter((i: LayerItem) => i.type === 'node');

      const corruptedNodeIds: string[] = [];
      nodes.forEach((node: LayerItem) => {
        const nodeType = (node.metadata as NodeMetadata)?.nodeType;

        // Prüfen: UUID-Pattern (8 Hex-Zeichen) oder leer
        if (!nodeType || nodeType.match(/^[0-9a-f]{8}$/i)) {
          corruptedNodeIds.push(node.id);
        }
      });

      return {
        totalNodes: nodes.length,
        corruptedNodes: corruptedNodeIds.length,
        corruptedNodeIds,
        validNodes: nodes.length - corruptedNodeIds.length
      };
    } catch (error) {
      console.error('[LocalStorageCleanup] Failed to analyze data:', error);
      return { totalNodes: 0, corruptedNodes: 0, corruptedNodeIds: [], validNodes: 0 };
    }
  }

  /**
   * Entfernt korrupte Nodes aus LayerLibrary
   * 
   * @param projectId - Projekt-ID
   * @returns Anzahl gelöschter Nodes
   */
  public removeCorruptedNodes(projectId: string): number {
    const analysis = this.analyzeCorruptedData(projectId);

    if (analysis.corruptedNodes === 0) {
      console.log('[LocalStorageCleanup] No corrupted nodes found');
      return 0;
    }

    const key = `layerLibrary_${projectId}`;
    const data = localStorage.getItem(key);
    if (!data) return 0;

    try {
      const library: LayerLibrary = JSON.parse(data);

      // Filtern: Nur valide Nodes behalten
      library.items = library.items.filter((item: LayerItem) => {
        return !analysis.corruptedNodeIds.includes(item.id);
      });

      localStorage.setItem(key, JSON.stringify(library));
      console.log(`[LocalStorageCleanup] ✓ Removed ${analysis.corruptedNodes} corrupted nodes`);

      return analysis.corruptedNodes;
    } catch (error) {
      console.error('[LocalStorageCleanup] Failed to remove corrupted nodes:', error);
      return 0;
    }
  }

  /**
   * UI-Action für Debug Panel
   * 
   * Zeigt Confirmation-Dialog und entfernt korrupte Nodes
   * 
   * @param projectId - Projekt-ID
   */
  public cleanupUI(projectId: string): void {
    const analysis = this.analyzeCorruptedData(projectId);

    if (analysis.corruptedNodes === 0) {
      alert('✓ No corrupted nodes found. LayerLibrary is clean.');
      return;
    }

    const confirmed = confirm(
      `Found ${analysis.corruptedNodes} corrupted nodes (${analysis.validNodes} valid, ${analysis.totalNodes} total).\n\n` +
      `These nodes have invalid nodeTypes (UUIDs) and cannot be loaded.\n\n` +
      `Remove them from LayerLibrary?`
    );

    if (confirmed) {
      const removed = this.removeCorruptedNodes(projectId);
      alert(`✓ Removed ${removed} corrupted nodes.\n\nPlease reload (F5) to apply changes.`);
    }
  }

  /**
   * Debug: Zeigt Details aller korrupten Nodes
   * 
   * @param projectId - Projekt-ID
   */
  public debugCorruptedNodes(projectId: string): void {
    const key = `layerLibrary_${projectId}`;
    const data = localStorage.getItem(key);

    if (!data) {
      console.log('[LocalStorageCleanup] No LayerLibrary data found');
      return;
    }

    try {
      const library: LayerLibrary = JSON.parse(data);
      const nodes = library.items.filter((i: LayerItem) => i.type === 'node');

      console.group('[LocalStorageCleanup] Corrupted Nodes Debug');
      nodes.forEach((node: LayerItem) => {
        const nodeType = (node.metadata as NodeMetadata)?.nodeType;
        
        if (!nodeType || nodeType.match(/^[0-9a-f]{8}$/i)) {
          console.log(`❌ ${node.id} | Name: ${node.name} | Type: ${nodeType || 'MISSING'}`);
        }
      });
      console.groupEnd();
    } catch (error) {
      console.error('[LocalStorageCleanup] Debug failed:', error);
    }
  }
}

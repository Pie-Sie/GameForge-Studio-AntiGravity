/**
 * LayerItemValidator
 * 
 * JSON Schema Validation für Layer Items.
 * Validiert Layer Item Struktur vor Persistierung.
 * 
 * @module LayerItemValidator
 */

import type { LayerItem, LayerItemType, CanvasStatus } from '../types/LayerLibrary.types';
import { DataflowServiceRegistry } from '../../../ui/admin/dataflow-debugging/DataflowServiceRegistry';

/**
 * Validation Result
 */
export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

/**
 * LayerItemValidator - Singleton Service für Layer Item Validation
 */
export class LayerItemValidator {
  private static instance: LayerItemValidator;

  private constructor() {
    // Dataflow Debug Callback
    DataflowServiceRegistry.registerTriggerCallback('layer-item-validator', () => {
      console.log('[LayerItemValidator] 🎯 TRIGGERED - Validation service ready');
    });
  }

  /**
   * Singleton Instance
   */
  public static getInstance(): LayerItemValidator {
    if (!LayerItemValidator.instance) {
      LayerItemValidator.instance = new LayerItemValidator();
    }
    return LayerItemValidator.instance;
  }

  /**
   * Validiert ein Layer Item
   * 
   * @param item - Layer Item zu validieren
   * @returns Validation Result mit Fehler-Liste
   */
  public validate(item: Partial<LayerItem>): ValidationResult {
    const errors: string[] = [];

    // Required Fields
    if (!item.id || typeof item.id !== 'string') {
      errors.push('id is required and must be a string');
    }

    if (!item.type || !this.isValidType(item.type)) {
      errors.push('type is required and must be "node" or "group"');
    }

    if (!item.name || typeof item.name !== 'string') {
      errors.push('name is required and must be a string');
    }

    if (!item.createdAt || typeof item.createdAt !== 'number') {
      errors.push('createdAt is required and must be a number');
    }

    if (!item.metadata) {
      errors.push('metadata is required');
    } else {
      // Type-specific Metadata Validation
      if (item.type === 'node') {
        const nodeErrors = this.validateNodeMetadata(item.metadata);
        errors.push(...nodeErrors);
      } else if (item.type === 'group') {
        const groupErrors = this.validateGroupMetadata(item.metadata);
        errors.push(...groupErrors);
      }
    }

    if (!item.canvasStatus || !this.isValidCanvasStatus(item.canvasStatus)) {
      errors.push('canvasStatus is required and must be "loaded" or "unloaded"');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validiert Node Metadata
   */
  private validateNodeMetadata(metadata: any): string[] {
    const errors: string[] = [];

    if (!metadata.nodeType || typeof metadata.nodeType !== 'string') {
      errors.push('metadata.nodeType is required for node items');
    }

    if (!metadata.properties || typeof metadata.properties !== 'object') {
      errors.push('metadata.properties is required for node items');
    }

    return errors;
  }

  /**
   * Validiert Group Metadata
   */
  private validateGroupMetadata(metadata: any): string[] {
    const errors: string[] = [];

    if (!metadata.groupData) {
      errors.push('metadata.groupData is required for group items');
      return errors;
    }

    const groupData = metadata.groupData;

    if (!Array.isArray(groupData.nodeIds)) {
      errors.push('metadata.groupData.nodeIds must be an array');
    }

    if (typeof groupData.width !== 'number') {
      errors.push('metadata.groupData.width must be a number');
    }

    if (typeof groupData.height !== 'number') {
      errors.push('metadata.groupData.height must be a number');
    }

    return errors;
  }

  /**
   * Type Guard für LayerItemType
   */
  private isValidType(type: any): type is LayerItemType {
    return type === 'node' || type === 'group';
  }

  /**
   * Type Guard für CanvasStatus
   */
  private isValidCanvasStatus(status: any): status is CanvasStatus {
    return status === 'loaded' || status === 'unloaded';
  }

  /**
   * Validiert Layer Item ID Format
   * 
   * Erwartetes Format: "layer-node-{uuid}" oder "layer-group-{uuid}"
   */
  public validateId(id: string, type: LayerItemType): boolean {
    const prefix = type === 'node' ? 'layer-node-' : 'layer-group-';
    return id.startsWith(prefix) && id.length > prefix.length;
  }

  /**
   * Generiert Layer Item ID
   */
  public generateId(type: LayerItemType): string {
    const prefix = type === 'node' ? 'layer-node-' : 'layer-group-';
    const uuid = this.generateUUID();
    return `${prefix}${uuid}`;
  }

  /**
   * Simple UUID Generator (v4)
   */
  private generateUUID(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }
}

/**
 * Singleton Export
 */
export const layerItemValidator = LayerItemValidator.getInstance();

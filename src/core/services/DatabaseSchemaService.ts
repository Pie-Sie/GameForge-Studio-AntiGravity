
/**
 * DatabaseSchemaService
 * DATAFLOW DEBUG: database-schema-service
 * 
 * Service für Schema-Operationen (Collections, Fields) auf der aktiven Datenbank.
 * Nutzt DatabaseConfigService für Credentials und REST API für echte Ausführung.
 * 
 * REAL IMPLEMENTATION (Appwrite REST API)
 * Bypasses Client SDK limitations by using raw fetch with API Key from Wizard.
 */

import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';
import { DatabaseConfigService, DatabaseConfig } from './DatabaseConfigService';

declare global {
  interface Window {
    __DEBUG_DATABASE_SCHEMA_SERVICE__?: boolean;
    __TRIGGER_DATABASE_SCHEMA_SERVICE__?: boolean;
  }
}

const DEBUG = () => window.__DEBUG_DATABASE_SCHEMA_SERVICE__ ?? false;

export interface SchemaOperationResult {
  success: boolean;
  message?: string;
  data?: any;
}

class DatabaseSchemaService {
  private static instance: DatabaseSchemaService;

  // Cache check result to avoid repeated log spam
  private lastConfigCheck: string = '';

  private constructor() {
    DataflowServiceRegistry.registerTriggerCallback('database-schema-service', () => {
      console.log('[DatabaseSchemaService] 🎯 TRIGGERED');
    });
  }

  static getInstance(): DatabaseSchemaService {
    if (!DatabaseSchemaService.instance) {
      DatabaseSchemaService.instance = new DatabaseSchemaService();
    }
    return DatabaseSchemaService.instance;
  }

  // =========================================================================
  // PUBLIC API: COLLECTIONS
  // =========================================================================

  /**
   * Lists all collections from the active database.
   */
  async listCollections(): Promise<SchemaOperationResult> {
    const config = this.validateConfig();
    if (!config) return { success: false, message: 'No active DB config' };

    try {
      const response = await this.fetchAppwrite(config, `/databases/${config.credentials.databaseId}/collections`, 'GET');

      if (response.collections) {
        const names = response.collections.map((c: any) => c.name);
        return { success: true, data: names };
      }
      return { success: false, message: 'Invalid response format' };
    } catch (e: any) {
      console.error('[DatabaseSchemaService] listCollections error:', e);
      return { success: false, message: e.message };
    }
  }

  /**
   * Creates a new Collection in the active database.
   * IMPORTANT: Creates with permissive settings for development.
   * In production, adjust permissions as needed.
   */
  async createCollection(name: string, customId?: string): Promise<SchemaOperationResult> {
    const config = this.validateConfig();
    if (!config) return { success: false, message: 'No active DB config' };

    try {
      // Create Collection
      // Use customId if provided, otherwise 'unique()'
      const collectionId = customId || 'unique()';

      console.log(`[DatabaseSchemaService] Creating collection: name='${name}', id='${collectionId}'`);

      const result = await this.fetchAppwrite(config, `/databases/${config.credentials.databaseId}/collections`, 'POST', {
        collectionId: collectionId,
        name: name,
        // PERMISSIONS: Allow any user to create/read/update/delete documents
        // This is permissive for development - tighten in production
        permissions: [
          'create("any")',
          'read("any")',
          'update("any")',
          'delete("any")'
        ],
        documentSecurity: false, // Collection-level security (not per-document)
        enabled: true
      });

      console.log(`[DatabaseSchemaService] ✅ Collection '${name}' created successfully`);
      return { success: true, data: result };
    } catch (e: any) {
      console.error('[DatabaseSchemaService] createCollection failed:', e);
      return { success: false, message: e.message };
    }
  }

  /**
   * Deletes a Collection by Name (searches ID first).
   */
  async deleteCollection(name: string): Promise<SchemaOperationResult> {
    const config = this.validateConfig();
    if (!config) return { success: false, message: 'No active DB config' };

    try {
      // 1. Find ID
      const list = await this.fetchAppwrite(config, `/databases/${config.credentials.databaseId}/collections`, 'GET');
      const col = list.collections.find((c: any) => c.name === name);

      if (!col) return { success: false, message: `Collection '${name}' not found` };

      // 2. Delete
      await this.fetchAppwrite(config, `/databases/${config.credentials.databaseId}/collections/${col.$id}`, 'DELETE');

      return { success: true };
    } catch (e: any) {
      return { success: false, message: e.message };
    }
  }

  /**
   * Retrieves the ID of a collection by its name.
   */
  async getCollectionId(name: string): Promise<string | null> {
    const config = this.validateConfig();
    if (!config) return null;
    return this.getCollectionIdByName(config, name);
  }

  // =========================================================================
  // PUBLIC API: DOCUMENTS (Data Preview)
  // =========================================================================

  /**
   * Lists documents from a collection for data preview.
   * @param collectionName The name of the collection
   * @param limit Maximum number of documents to return (default 25)
   */
  async listDocuments(collectionName: string, limit: number = 25): Promise<SchemaOperationResult> {
    const config = this.validateConfig();
    if (!config) return { success: false, message: 'No active DB config' };

    try {
      const colId = await this.getCollectionIdByName(config, collectionName);
      if (!colId) return { success: false, message: `Collection '${collectionName}' not found` };

      const response = await this.fetchAppwrite(
        config, 
        `/databases/${config.credentials.databaseId}/collections/${colId}/documents?queries[]=${encodeURIComponent(`limit(${limit})`)}`, 
        'GET'
      );

      if (response.documents) {
        return { success: true, data: response.documents };
      }
      return { success: false, message: 'Invalid response format', data: [] };
    } catch (e: any) {
      console.warn('[DatabaseSchemaService] listDocuments error:', e.message);
      return { success: false, message: e.message, data: [] };
    }
  }

  // =========================================================================
  // PUBLIC API: FIELDS (Schema)
  // =========================================================================

  /**
   * Lists all attributes (fields) for a given collection.
   */
  async listAttributes(collectionName: string): Promise<SchemaOperationResult> {
    const config = this.validateConfig();
    if (!config) return { success: false, message: 'No active DB config' };

    try {
      const colId = await this.getCollectionIdByName(config, collectionName);
      if (!colId) return { success: false, message: `Collection '${collectionName}' not found` };

      const response = await this.fetchAppwrite(config, `/databases/${config.credentials.databaseId}/collections/${colId}/attributes`, 'GET');

      if (response.attributes) {
        return { success: true, data: response.attributes };
      }
      return { success: false, message: 'Invalid response format' };
    } catch (e: any) {
      return { success: false, message: e.message };
    }
  }

  async createField(collectionName: string, fieldName: string, type: string, size?: number): Promise<SchemaOperationResult> {
    const config = this.validateConfig();
    if (!config) return { success: false, message: 'No active DB config' };

    try {
      const colId = await this.getCollectionIdByName(config, collectionName);
      if (!colId) return { success: false, message: `Collection '${collectionName}' not found` };

      // Map types to endpoints
      let endpointType = 'string';

      // Clean Body for Appwrite API (key, required are mandatory)
      const body: any = {
        key: fieldName,
        required: false
      };

      switch (type) {
        case 'string':
        case 'text':
          endpointType = 'string';
          body.size = size || 255;
          break;
        case 'string[]':
        case 'tags': // Alias
          endpointType = 'string';
          body.size = size || 255;
          body.array = true;
          break;
        case 'number':
        case 'integer':
        case 'float':
          endpointType = 'integer'; // Simplifying to integer for now, or use 'float' if needed
          // body.min, body.max are optional
          break;
        case 'boolean':
          endpointType = 'boolean';
          break;
        default:
          endpointType = 'string';
          body.size = 255;
      }

      // console.log(`[DatabaseSchemaService] Creating field '${fieldName}' (${endpointType}) in '${colId}'...`);
      await this.fetchAppwrite(config, `/databases/${config.credentials.databaseId}/collections/${colId}/attributes/${endpointType}`, 'POST', body);

      return { success: true };
    } catch (e: any) {
      // 409 = Attribute already exists (Success state for ensureSchema)
      if (e.message && e.message.includes('409') || (e.code === 409)) {
        return { success: true, message: 'Field already exists' };
      }

      // Improved Error Logging for Objects
      const errorDetails = e.response || e.message || e;
      // Also catch explicit "Attribute already exists" message even if code isn't 409 (edge case)
      if (typeof errorDetails === 'string' && errorDetails.includes('Attribute already exists')) {
        return { success: true, message: 'Field already exists' };
      }

      console.error(`[DatabaseSchemaService] createField failed for ${collectionName}.${fieldName}:`, JSON.stringify(errorDetails));
      return { success: false, message: e.message || JSON.stringify(e) };
    }
  }

  async deleteField(collectionName: string, fieldName: string): Promise<SchemaOperationResult> {
    const config = this.validateConfig();
    if (!config) return { success: false, message: 'No active DB config' };

    try {
      const colId = await this.getCollectionIdByName(config, collectionName);
      if (!colId) return { success: false, message: `Collection '${collectionName}' not found` };

      await this.fetchAppwrite(config, `/databases/${config.credentials.databaseId}/collections/${colId}/attributes/${fieldName}`, 'DELETE');

      return { success: true };
    } catch (e: any) {
      return { success: false, message: e.message };
    }
  }

  // =========================================================================
  // CLEANUP / RESET (DEV ONLY)
  // =========================================================================

  /**
   * Deletes all collections in the DB. Use with CAUTION.
   * Only for Dev/Test databases.
   */
  async resetDatabase(): Promise<SchemaOperationResult> {
    const config = this.validateConfig();
    if (!config) return { success: false, message: 'No active config' };

    console.warn('[DatabaseSchemaService] ⚠️ RESETTING DATABASE...');

    try {
      const list = await this.fetchAppwrite(config, `/databases/${config.credentials.databaseId}/collections`, 'GET');
      for (const col of list.collections) {
        console.log('[DatabaseSchemaService] Deleting collection:', col.name);
        await this.fetchAppwrite(config, `/databases/${config.credentials.databaseId}/collections/${col.$id}`, 'DELETE');
      }
      console.log('[DatabaseSchemaService] ✅ Database Reset Complete.');
      return { success: true };
    } catch (e: any) {
      console.error('[DatabaseSchemaService] Reset failed:', e);
      return { success: false, message: e.message };
    }
  }

  // =========================================================================
  // PRIVATE HELPERS
  // =========================================================================

  private validateConfig(): DatabaseConfig | null {
    const config = DatabaseConfigService.getInstance().getActiveConfig();
    if (!config || config.type !== 'appwrite') return null;
    if (!config.credentials.endpoint || !config.credentials.projectId || !config.credentials.apiKey) {
      if (this.lastConfigCheck !== 'fail') {
        console.warn('[DatabaseSchemaService] Missing API Key or Credentials for Real Schema Ops');
        this.lastConfigCheck = 'fail';
      }
      return null;
    }
    this.lastConfigCheck = 'ok';
    return config;
  }

  private async getCollectionIdByName(config: DatabaseConfig, name: string): Promise<string | null> {
    const list = await this.fetchAppwrite(config, `/databases/${config.credentials.databaseId}/collections`, 'GET');
    const col = list.collections.find((c: any) => c.name === name);
    return col ? col.$id : null;
  }

  /**
   * Low-level fetch wrapper for Appwrite REST API
   */
  private async fetchAppwrite(config: DatabaseConfig, path: string, method: string, body?: any): Promise<any> {
    const url = `${config.credentials.endpoint}${path}`;
    const headers = {
      'X-Appwrite-Project': config.credentials.projectId!,
      'X-Appwrite-Key': config.credentials.apiKey!, // CRITICAL: Uses API Key
      'Content-Type': 'application/json'
    };

    const options: RequestInit = {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined
    };

    const response = await fetch(url, options);

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Appwrite API Error (${response.status}): ${errorText}`);
    }

    // DELETE returns 204 No Content often
    if (response.status === 204) return {};

    return await response.json();
  }
}

export default DatabaseSchemaService;

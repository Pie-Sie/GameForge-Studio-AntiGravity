/**
 * AppwriteAdapter
 * Implementation of IDatabaseAdapter for Appwrite via REST API.
 * Uses RAW FETCH with API KEY to bypass Client SDK auth limitations.
 * This ensures "Private DB" connections assume the identity of the API Key (Admin).
 */

import { Query } from 'appwrite';
import { IDatabaseAdapter, DocumentData, QueryOption } from './IDatabaseAdapter';
import { DatabaseConfig } from '../../services/DatabaseConfigService';

export class AppwriteAdapter implements IDatabaseAdapter {
  public readonly type = 'appwrite';

  private config: DatabaseConfig;
  private _isConnected: boolean = false;

  // Collection Name -> ID mapping cache
  private collectionIdCache: Map<string, string> = new Map();
  private collectionCacheLoaded: boolean = false;

  constructor(config: DatabaseConfig) {
    this.config = config;
  }

  public async connect(): Promise<void> {
    const { endpoint, projectId, apiKey } = this.config.credentials;

    if (!endpoint || !projectId || !apiKey) {
      throw new Error('Missing Appwrite endpoint, projectId or apiKey in configuration.');
    }

    this._isConnected = true;

    // Validierung der Verbindung und Laden der Mappings
    await this.loadCollectionMapping();
  }

  public async disconnect(): Promise<void> {
    this._isConnected = false;
    this.collectionIdCache.clear();
    this.collectionCacheLoaded = false;
  }

  public isConnected(): boolean {
    return this._isConnected;
  }

  private getDatabaseId(): string {
    return this.config.credentials.databaseId || 'default';
  }

  /**
   * Central Fetch Helper for Appwrite REST API
   */
  private async fetchAppwrite(path: string, method: string, body?: any): Promise<any> {
    const { endpoint, projectId, apiKey } = this.config.credentials;
    const url = `${endpoint}${path}`;

    const headers: HeadersInit = {
      'X-Appwrite-Project': projectId!,
      'X-Appwrite-Key': apiKey!, // AUTHORIZATION via API Key
      'Content-Type': 'application/json'
    };

    const options: RequestInit = {
      method,
      headers
    };

    if (body) {
      options.body = JSON.stringify(body);
    }

    const response = await fetch(url, options);

    if (response.status === 204) {
      return null;
    }

    const json = await response.json();

    if (!response.ok) {
      console.warn('[AppwriteAdapter] REST Error:', json);
      throw {
        code: response.status,
        message: json.message,
        type: json.type,
        response: json
      };
    }

    return json;
  }

  /**
   * Load collection name -> ID mapping from Appwrite.
   */
  private async loadCollectionMapping(): Promise<void> {
    if (this.collectionCacheLoaded) return;

    try {
      const dbId = this.getDatabaseId();
      // List Collections Endpoint
      const data = await this.fetchAppwrite(`/databases/${dbId}/collections?limit=100`, 'GET');

      if (data.collections) {
        this.collectionIdCache.clear();
        data.collections.forEach((col: any) => {
          this.collectionIdCache.set(col.name.toLowerCase(), col.$id);
          this.collectionIdCache.set(col.name, col.$id);
          this.collectionIdCache.set(col.$id, col.$id);
        });
        console.log(`[AppwriteAdapter] Loaded ${data.collections.length} collection mappings`);
      }
      this.collectionCacheLoaded = true;
    } catch (error) {
      console.warn('[AppwriteAdapter] Error loading collection mapping:', error);
      // Don't throw here, allow operation to try and fail later if critical
    }
  }

  private async resolveCollectionId(collectionNameOrId: string): Promise<string> {
    if (!this.collectionCacheLoaded) {
      await this.loadCollectionMapping();
    }
    const cached = this.collectionIdCache.get(collectionNameOrId)
      || this.collectionIdCache.get(collectionNameOrId.toLowerCase());

    if (cached) return cached;

    console.warn(`[AppwriteAdapter] No mapping for collection '${collectionNameOrId}', using as-is`);
    return collectionNameOrId;
  }

  // ============================================
  // CRUD implementation (REST)
  // ============================================

  public async create(collectionId: string, data: DocumentData, documentId?: string): Promise<DocumentData> {
    this.checkConnection();
    const resolvedColId = await this.resolveCollectionId(collectionId);
    const dbId = this.getDatabaseId();

    const docId = documentId || 'unique()'; // 'unique()' is Appwrite's keyword for auto-ID
    const { id, ...cleanData } = data; // Remove 'id' if present

    // REST Payload for Create Document
    const payload = {
      documentId: docId,
      data: cleanData,
      permissions: [] // Utilize Collection Default Permissions
    };

    const response = await this.fetchAppwrite(
      `/databases/${dbId}/collections/${resolvedColId}/documents`,
      'POST',
      payload
    );

    return this.mapDocument(response);
  }

  public async get(collectionId: string, documentId: string): Promise<DocumentData> {
    this.checkConnection();
    const resolvedColId = await this.resolveCollectionId(collectionId);
    const dbId = this.getDatabaseId();

    const response = await this.fetchAppwrite(
      `/databases/${dbId}/collections/${resolvedColId}/documents/${documentId}`,
      'GET'
    );
    return this.mapDocument(response);
  }

  public async update(collectionId: string, documentId: string, data: Partial<DocumentData>): Promise<DocumentData> {
    this.checkConnection();
    const resolvedColId = await this.resolveCollectionId(collectionId);
    const dbId = this.getDatabaseId();
    const { id, ...cleanData } = data;

    // REST Payload: Data is purely the updates
    const payload = {
      data: cleanData
    };

    const response = await this.fetchAppwrite(
      `/databases/${dbId}/collections/${resolvedColId}/documents/${documentId}`,
      'PATCH', // Update is PATCH in Appwrite REST
      payload
    );
    return this.mapDocument(response);
  }

  public async delete(collectionId: string, documentId: string): Promise<boolean> {
    this.checkConnection();
    const resolvedColId = await this.resolveCollectionId(collectionId);
    const dbId = this.getDatabaseId();

    await this.fetchAppwrite(
      `/databases/${dbId}/collections/${resolvedColId}/documents/${documentId}`,
      'DELETE'
    );
    return true;
  }

  public async list(collectionId: string, queries?: QueryOption[]): Promise<DocumentData[]> {
    this.checkConnection();
    const resolvedColId = await this.resolveCollectionId(collectionId);
    const dbId = this.getDatabaseId();

    // Convert queries using Appwrite SDK helper (it returns strings like 'equal("a","b")')
    const queryStrings = (queries || []).map(q => {
      switch (q.operator) {
        case '=': return Query.equal(q.field, q.value);
        case '!=': return Query.notEqual(q.field, q.value);
        case '>': return Query.greaterThan(q.field, q.value);
        case '<': return Query.lessThan(q.field, q.value);
        case '>=': return Query.greaterThanEqual(q.field, q.value);
        case '<=': return Query.lessThanEqual(q.field, q.value);
        case 'contains': return Query.search(q.field, q.value);
        default: throw new Error(`Unsupported query operator: ${q.operator}`);
      }
    });

    // Build URL with query params
    // queries MUST be passed as array: queries[]=...&queries[]=...
    const queryString = queryStrings
      .map(q => `queries[]=${encodeURIComponent(q)}`)
      .join('&');

    const url = `/databases/${dbId}/collections/${resolvedColId}/documents?${queryString}`;

    const response = await this.fetchAppwrite(url, 'GET');

    return (response.documents || []).map((d: any) => this.mapDocument(d));
  }

  // ============================================
  // Private Helpers
  // ============================================

  private checkConnection() {
    if (!this._isConnected) throw new Error('AppwriteAdapter is not connected. Call connect() first.');
  }

  private mapDocument(doc: any): DocumentData {
    // Map $id, $createdAt, etc. to clean format
    const { $id, $createdAt, $updatedAt, $permissions, $collectionId, $databaseId, ...rest } = doc;
    return {
      ...rest,
      id: $id,
      createdAt: $createdAt,
      updatedAt: $updatedAt
    };
  }
}


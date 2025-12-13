/**
 * IDatabaseAdapter
 * Interface for standardizing database operations across different providers.
 */

// Basic types matching Appwrite/Supabase styles
export type DocumentData = Record<string, any>;

export interface QueryOption {
  field: string;
  operator: '=' | '!=' | '>' | '<' | '>=' | '<=' | 'contains';
  value: any;
}

export interface IDatabaseAdapter {
  readonly type: string;

  // Connection
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  isConnected(): boolean;

  // CRUD
  create(collectionId: string, data: DocumentData, documentId?: string): Promise<DocumentData>;
  get(collectionId: string, documentId: string): Promise<DocumentData>;
  update(collectionId: string, documentId: string, data: Partial<DocumentData>): Promise<DocumentData>;
  delete(collectionId: string, documentId: string): Promise<boolean>;

  // Query
  list(collectionId: string, queries?: QueryOption[]): Promise<DocumentData[]>;

  // Schema (For DB Editor)
  getCollections?(): Promise<any[]>;
  getAttributes?(collectionId: string): Promise<any[]>;
}

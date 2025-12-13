
import { IDatabaseAdapter, DocumentData, QueryOption } from './IDatabaseAdapter';

export class MongoDBAdapter implements IDatabaseAdapter {
  readonly type = 'mongodb';
  private connected = false;

  constructor(config: { endpoint: string; databaseId: string }) {
    //
  }

  async connect(): Promise<void> {
    this.connected = true;
  }

  async disconnect(): Promise<void> {
    this.connected = false;
  }

  isConnected(): boolean {
    return this.connected;
  }

  async create(collectionId: string, data: DocumentData, documentId?: string): Promise<DocumentData> {
    throw new Error('Method not implemented.');
  }

  async get(collectionId: string, documentId: string): Promise<DocumentData> {
    throw new Error('Method not implemented.');
  }

  async update(collectionId: string, documentId: string, data: Partial<DocumentData>): Promise<DocumentData> {
    throw new Error('Method not implemented.');
  }

  async delete(collectionId: string, documentId: string): Promise<boolean> {
    return true;
  }

  async list(collectionId: string, queries?: QueryOption[]): Promise<DocumentData[]> {
    return [];
  }
}

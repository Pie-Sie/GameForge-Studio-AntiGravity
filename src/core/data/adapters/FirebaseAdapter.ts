
import { IDatabaseAdapter, DocumentData, QueryOption } from './IDatabaseAdapter';

export class FirebaseAdapter implements IDatabaseAdapter {
  readonly type = 'firebase';
  private connected = false;

  constructor(config: { apiKey: string; projectId: string }) {
    // Config stub
  }

  async connect(): Promise<void> {
    console.log('[FirebaseAdapter] STUB Connect');
    this.connected = true;
  }

  async disconnect(): Promise<void> {
    console.log('[FirebaseAdapter] STUB Disconnect');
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
    console.log('[FirebaseAdapter] STUB Delete');
    return true;
  }

  async list(collectionId: string, queries?: QueryOption[]): Promise<DocumentData[]> {
    return [];
  }
}

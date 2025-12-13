
/**
 * Database Adapters Export
 */

export type { IDatabaseAdapter } from './IDatabaseAdapter';
export { AppwriteAdapter } from './AppwriteAdapter';
export { FirebaseAdapter } from './FirebaseAdapter';
export { MongoDBAdapter } from './MongoDBAdapter';
export { SupabaseAdapter } from './SupabaseAdapter';

// Factory für Adapter-Erstellung basierend auf Konfiguration
import { DatabaseConfig } from '../../services/DatabaseConfigService';
import { IDatabaseAdapter } from './IDatabaseAdapter';
import { AppwriteAdapter } from './AppwriteAdapter';
import { FirebaseAdapter } from './FirebaseAdapter';
import { MongoDBAdapter } from './MongoDBAdapter';
import { SupabaseAdapter } from './SupabaseAdapter';

export function createAdapter(config: DatabaseConfig): IDatabaseAdapter {
  switch (config.type) {
    case 'appwrite':
      return new AppwriteAdapter(config);

    case 'firebase':
      return new FirebaseAdapter({
        projectId: config.credentials.projectId || '', // Simplified for stub
        apiKey: config.credentials.apiKey || ''
      });

    case 'mongodb':
      return new MongoDBAdapter({
        endpoint: config.credentials.endpoint || '',
        databaseId: config.credentials.databaseId || '' // Removed apiKey for stub
      });

    case 'supabase':
      return new SupabaseAdapter({
        endpoint: config.credentials.endpoint || '',
        apiKey: config.credentials.apiKey || ''
      });

    default:
      throw new Error(`Unknown database type: ${(config as any).type}`);
  }
}

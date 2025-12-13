import { databases } from './appwrite-client';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATABASE_ID = 'gameforge-db';
const COLLECTION_ID = 'nodes';

async function upsertNode(docId: string, data: any) {
  try {
    // Try update first (document with fixed id)
    await databases.updateDocument(DATABASE_ID, COLLECTION_ID, docId, data);
    console.log(`Updated node: ${docId}`);
  } catch (err: any) {
    if (err?.code === 404) {
      // Create with fixed id if not exists
      await databases.createDocument(DATABASE_ID, COLLECTION_ID, docId, data);
      console.log(`Created node: ${docId}`);
    } else {
      throw err;
    }
  }
}

async function main() {
  // Load node manifest directly from file
  const manifestPath = path.resolve(__dirname, '../src/core/graph/node-manifest.json');
  const manifestData = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const nodes = manifestData.nodes;

  for (const node of nodes) {
    // Map manifest fields to collection schema
    const payload: Record<string, any> = {
      type: node.type,
      name: node.name,
      category: node.category,
      description: node.description || '',
    };

    try {
      await upsertNode(node.type, payload); // Use type as ID for consistency
    } catch (e) {
      console.error(`Failed to upsert node ${node.type}:`, e);
    }
  }

  console.log('Node manifest sync finished.');
}

main().catch((e) => {
  console.error('Fatal error while syncing nodes:', e);
  process.exit(1);
});
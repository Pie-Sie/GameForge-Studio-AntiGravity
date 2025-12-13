import { databases } from './appwrite-client';
import { ID, Query } from 'node-appwrite';
import WidgetManifestService from '../src/core/services/WidgetManifestService';

const DATABASE_ID = 'gameforge-db';
const COLLECTION_ID = 'widgets';

async function upsertWidget(docId: string, data: any) {
  try {
    // Try update first (document with fixed id)
    await databases.updateDocument(DATABASE_ID, COLLECTION_ID, docId, data);
    console.log(`Updated widget: ${docId}`);
  } catch (err: any) {
    if (err?.code === 404) {
      // Create with fixed id if not exists
      await databases.createDocument(DATABASE_ID, COLLECTION_ID, docId, data);
      console.log(`Created widget: ${docId}`);
    } else {
      throw err;
    }
  }
}

async function main() {
  const manifest = WidgetManifestService.getInstance().getManifest();
  const widgets = manifest.widgets;

  for (const w of widgets) {
    // Map manifest fields to collection schema (no arbitrary attributes)
    const payload: Record<string, any> = {
      name: w.name,
      description: w.description || '',
      category: w.category, // LibraryPanel maps 'widgets' to German label later
    };
    // Optional asset
    if ((w as any).asset) payload.asset = (w as any).asset;
    // Store properties/styles in config JSON (string) for inspector usage
    payload.config = JSON.stringify({ properties: w.properties ?? [], styles: w.styles ?? {} });

    try {
      await upsertWidget(w.id, payload);
    } catch (e) {
      console.error(`Failed to upsert widget ${w.id}:`, e);
    }
  }

  console.log('Widget manifest sync finished.');
}

main().catch((e) => {
  console.error('Fatal error while syncing widgets:', e);
  process.exit(1);
});

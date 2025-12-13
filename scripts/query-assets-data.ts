/**
 * Query all documents from the assets collection
 * Shows data to check for duplicates
 */
import { Client, Databases, Query } from 'node-appwrite';
import dotenv from 'dotenv';

dotenv.config();

const client = new Client()
    .setEndpoint(process.env.VITE_APPWRITE_PUBLIC_ENDPOINT!)
    .setProject(process.env.VITE_APPWRITE_PROJECT_ID!)
    .setKey(process.env.VITE_APPWRITE_API_KEY!);

const db = new Databases(client);
const DATABASE_ID = 'gameforge-db';

interface AssetDoc {
    $id: string;
    $createdAt: string;
    name: string;
    description?: string;
    tags?: string[];
    ownerId: string;
}

async function queryAssets() {
    try {
        const response = await db.listDocuments(DATABASE_ID, 'assets', [Query.limit(100)]);
        
        console.log(`📊 Total documents in 'assets': ${response.total}\n`);
        
        // Group by name to find duplicates
        const byName: Record<string, AssetDoc[]> = {};
        
        for (const doc of response.documents as unknown as AssetDoc[]) {
            const name = doc.name;
            if (!byName[name]) byName[name] = [];
            byName[name].push(doc);
        }
        
        // Report duplicates
        let hasDuplicates = false;
        for (const [name, docs] of Object.entries(byName)) {
            if (docs.length > 1) {
                hasDuplicates = true;
                console.log(`⚠️  DUPLICATE: "${name}" (${docs.length} entries)`);
                for (const d of docs) {
                    console.log(`   - ID: ${d.$id} | Created: ${d.$createdAt}`);
                }
            }
        }
        
        if (!hasDuplicates) {
            console.log('✅ No duplicates found\n');
        }
        
        // List all
        console.log('\n📋 All assets:');
        for (const doc of response.documents as unknown as AssetDoc[]) {
            console.log(`  ${doc.$id} | ${doc.name} | tags: ${doc.tags?.join(', ') || 'none'} | owner: ${doc.ownerId}`);
        }
        
    } catch (error) {
        console.error('Error:', error);
    }
}

queryAssets();

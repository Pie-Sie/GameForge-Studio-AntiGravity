import { Client, Databases } from 'node-appwrite';
import dotenv from 'dotenv';

dotenv.config();

const APPWRITE_ENDPOINT = process.env.VITE_APPWRITE_PUBLIC_ENDPOINT!;
const APPWRITE_PROJECT_ID = process.env.VITE_APPWRITE_PROJECT_ID!;
const APPWRITE_API_KEY = process.env.VITE_APPWRITE_API_KEY!;
const DATABASE_ID = 'gameforge-db';
const COLLECTION_ID = 'projects';

async function setProjectLive(projectId: string, isLive: boolean = true) {
    const client = new Client()
        .setEndpoint(APPWRITE_ENDPOINT)
        .setProject(APPWRITE_PROJECT_ID)
        .setKey(APPWRITE_API_KEY);

    const databases = new Databases(client);

    try {
        const updated = await databases.updateDocument(
            DATABASE_ID,
            COLLECTION_ID,
            projectId,
            { isLive }
        );

        console.log(`✅ Project "${(updated as any).name}" set to isLive: ${isLive}`);
        console.log(`   ID: ${updated.$id}`);
    } catch (error: any) {
        console.error('\n❌ Error:', error.message);
        process.exit(1);
    }
}

// Set "New Project" to live
setProjectLive('690df107ef794c9fa9ef', true);

import { Client, Databases, Query } from 'node-appwrite';
import dotenv from 'dotenv';

dotenv.config();

const APPWRITE_ENDPOINT = process.env.VITE_APPWRITE_PUBLIC_ENDPOINT!;
const APPWRITE_PROJECT_ID = process.env.VITE_APPWRITE_PROJECT_ID!;
const APPWRITE_API_KEY = process.env.VITE_APPWRITE_API_KEY!;
const DATABASE_ID = 'gameforge-db';
const COLLECTION_ID = 'projects';

async function listProjects() {
    const client = new Client()
        .setEndpoint(APPWRITE_ENDPOINT)
        .setProject(APPWRITE_PROJECT_ID)
        .setKey(APPWRITE_API_KEY);

    const databases = new Databases(client);

    console.log('📋 Loading all projects...\n');

    try {
        const response = await databases.listDocuments(DATABASE_ID, COLLECTION_ID);
        
        console.log(`Found ${response.total} projects:\n`);
        
        response.documents.forEach((doc: any, index) => {
            console.log(`${index + 1}. ${doc.name}`);
            console.log(`   ID: ${doc.$id}`);
            console.log(`   Owner: ${doc.ownerId}`);
            console.log(`   isLive: ${doc.isLive ?? 'undefined'}`);
            console.log(`   Created: ${new Date(doc.$createdAt).toLocaleString('de-DE')}\n`);
        });

        if (response.total === 0) {
            console.log('⚠ No projects found. Create a project in the app first.');
        }

    } catch (error: any) {
        console.error('\n❌ Error:', error.message);
        process.exit(1);
    }
}

listProjects();

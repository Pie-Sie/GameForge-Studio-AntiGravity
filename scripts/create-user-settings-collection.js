import { Client, Databases, ID } from 'node-appwrite';
import dotenv from 'dotenv';

dotenv.config();

const APPWRITE_ENDPOINT = (process.env.VITE_APPWRITE_PUBLIC_ENDPOINT || process.env.VITE_APPWRITE_ENDPOINT || 'https://cloud.appwrite.io/v1').trim();
const APPWRITE_PROJECT_ID = (process.env.VITE_APPWRITE_PROJECT_ID || '').trim();
const APPWRITE_API_KEY = (process.env.VITE_APPWRITE_API_KEY || '').trim();

const DATABASE_ID = 'gameforge-db';
const COLLECTION_ID = 'user_settings';

async function createUserSettingsCollection() {
    console.log('🚀 Creating user_settings collection...\n');
    console.log('Endpoint:', APPWRITE_ENDPOINT);
    console.log('Project ID:', APPWRITE_PROJECT_ID);
    console.log('API Key:', APPWRITE_API_KEY ? '***' + APPWRITE_API_KEY.slice(-10) : 'MISSING');
    console.log('');

    if (!APPWRITE_PROJECT_ID || !APPWRITE_API_KEY) {
        console.error('❌ Missing required environment variables!');
        console.error('Please check .env file for VITE_APPWRITE_PROJECT_ID and VITE_APPWRITE_API_KEY');
        process.exit(1);
    }

    const client = new Client()
        .setEndpoint(APPWRITE_ENDPOINT)
        .setProject(APPWRITE_PROJECT_ID)
        .setKey(APPWRITE_API_KEY);

    const databases = new Databases(client);

    try {
        // Check if collection already exists
        try {
            await databases.getCollection(DATABASE_ID, COLLECTION_ID);
            console.log('✅ Collection "user_settings" already exists!');
            return;
        } catch (err) {
            // Collection doesn't exist, create it
            console.log('📦 Collection not found, creating...');
        }

        // Create collection
        await databases.createCollection(
            DATABASE_ID,
            COLLECTION_ID,
            'User Settings'
        );
        console.log('✅ Collection "User Settings" created');

        // Wait a bit for collection to be ready
        await new Promise(resolve => setTimeout(resolve, 1000));

        // Create attributes
        console.log('\n📝 Creating attributes...');

        // userId (String, Required)
        await databases.createStringAttribute(
            DATABASE_ID,
            COLLECTION_ID,
            'userId',
            255,
            true
        );
        console.log('  ✅ userId');
        await new Promise(resolve => setTimeout(resolve, 500));

        // autoSave (Boolean, Optional)
        await databases.createBooleanAttribute(
            DATABASE_ID,
            COLLECTION_ID,
            'autoSave',
            false
        );
        console.log('  ✅ autoSave');
        await new Promise(resolve => setTimeout(resolve, 500));

        // showSaveNotifications (Boolean, Optional)
        await databases.createBooleanAttribute(
            DATABASE_ID,
            COLLECTION_ID,
            'showSaveNotifications',
            false
        );
        console.log('  ✅ showSaveNotifications');
        await new Promise(resolve => setTimeout(resolve, 500));

        // automationInterval (Integer, Optional)
        await databases.createIntegerAttribute(
            DATABASE_ID,
            COLLECTION_ID,
            'automationInterval',
            false
        );
        console.log('  ✅ automationInterval');
        await new Promise(resolve => setTimeout(resolve, 500));

        // backgroundColor (String, Optional)
        await databases.createStringAttribute(
            DATABASE_ID,
            COLLECTION_ID,
            'backgroundColor',
            50,
            false
        );
        console.log('  ✅ backgroundColor');
        await new Promise(resolve => setTimeout(resolve, 500));

        // buttonColor (String, Optional)
        await databases.createStringAttribute(
            DATABASE_ID,
            COLLECTION_ID,
            'buttonColor',
            50,
            false
        );
        console.log('  ✅ buttonColor');
        await new Promise(resolve => setTimeout(resolve, 500));

        // fontFamily (String, Optional)
        await databases.createStringAttribute(
            DATABASE_ID,
            COLLECTION_ID,
            'fontFamily',
            100,
            false
        );
        console.log('  ✅ fontFamily');

        // Wait for attributes to be available
        console.log('\n⏳ Waiting for attributes to be ready...');
        await new Promise(resolve => setTimeout(resolve, 3000));

        // Create unique index on userId
        console.log('\n🔑 Creating index...');
        await databases.createIndex(
            DATABASE_ID,
            COLLECTION_ID,
            'by_user',
            'unique',
            ['userId'],
            ['ASC']
        );
        console.log('  ✅ by_user (unique index on userId)');

        // Update collection permissions
        console.log('\n🔐 Setting permissions...');
        await databases.updateCollection(
            DATABASE_ID,
            COLLECTION_ID,
            'User Settings',
            ['read("any")', 'create("users")', 'update("users")', 'delete("users")'],  // Collection-level permissions
            false,  // documentSecurity disabled (use collection-level only)
            true    // enabled
        );
        console.log('  ✅ Permissions set: users can create/read/update/delete');

        console.log('\n✨ user_settings collection created successfully!\n');
        console.log('You can now save and load user settings in the app.');

    } catch (error) {
        console.error('\n❌ Error creating collection:', error.message);
        if (error.response) {
            console.error('Response:', error.response);
        }
        process.exit(1);
    }
}

createUserSettingsCollection();

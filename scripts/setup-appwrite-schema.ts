import { Client, Databases, ID } from 'node-appwrite';
import { collections, DATABASE_ID } from './schema.js';
import dotenv from 'dotenv';

dotenv.config();

const APPWRITE_ENDPOINT = process.env.VITE_APPWRITE_PUBLIC_ENDPOINT || 'https://cloud.appwrite.io/v1';
const APPWRITE_PROJECT_ID = process.env.VITE_APPWRITE_PROJECT_ID!;
const APPWRITE_API_KEY = process.env.VITE_APPWRITE_API_KEY!;

async function setupAppwriteSchema() {
    const client = new Client()
        .setEndpoint(APPWRITE_ENDPOINT)
        .setProject(APPWRITE_PROJECT_ID)
        .setKey(APPWRITE_API_KEY);

    const databases = new Databases(client);

    try {
        // Check if database exists
        try {
            await databases.get(DATABASE_ID);
            console.log(`✓ Database '${DATABASE_ID}' exists`);
        } catch {
            console.log(`× Database '${DATABASE_ID}' not found, creating...`);
            await databases.create(DATABASE_ID, DATABASE_ID);
            console.log(`✓ Database '${DATABASE_ID}' created`);
        }

        // Setup collections
        for (const collectionConfig of collections) {
            let exists = true;
            try {
                await databases.getCollection(DATABASE_ID, collectionConfig.collectionId);
                console.log(`✓ Collection '${collectionConfig.name}' exists`);
            } catch {
                exists = false;
                console.log(`× Collection '${collectionConfig.name}' not found, creating...`);
                await databases.createCollection(
                    DATABASE_ID,
                    collectionConfig.collectionId,
                    collectionConfig.name
                );
                console.log(`✓ Collection '${collectionConfig.name}' created`);
            }

            // Ensure attributes (both for newly created and existing collections)
            for (const attr of collectionConfig.attributes) {
                try {
                    switch (attr.type) {
                        case 'string':
                            await databases.createStringAttribute(
                                DATABASE_ID,
                                collectionConfig.collectionId,
                                attr.key,
                                attr.size,
                                attr.required,
                                attr.default,
                                attr.array
                            );
                            break;
                        case 'integer':
                            await databases.createIntegerAttribute(
                                DATABASE_ID,
                                collectionConfig.collectionId,
                                attr.key,
                                attr.required,
                                attr.min,
                                attr.max,
                                attr.default,
                                attr.array
                            );
                            break;
                        case 'boolean':
                            await databases.createBooleanAttribute(
                                DATABASE_ID,
                                collectionConfig.collectionId,
                                attr.key,
                                attr.required,
                                attr.default,
                                attr.array
                            );
                            break;
                    }
                    console.log(`  ✓ Attribute '${attr.key}' ${exists ? 'ensured' : 'created'}`);
                } catch (err: any) {
                    if (err.code === 409) {
                        console.log(`  ⚠ Attribute '${attr.key}' already exists`);
                    } else {
                        console.error(`  × Error creating attribute '${attr.key}':`, err.message);
                    }
                }
            }

            // Ensure indexes
            for (const index of collectionConfig.indexes) {
                try {
                    await databases.createIndex(
                        DATABASE_ID,
                        collectionConfig.collectionId,
                        index.key,
                        index.type,
                        index.attributes,
                        index.orders
                    );
                    console.log(`  ✓ Index '${index.key}' ${exists ? 'ensured' : 'created'}`);
                } catch (err: any) {
                    if (err.code === 409) {
                        console.log(`  ⚠ Index '${index.key}' already exists`);
                    } else {
                        console.error(`  × Error creating index '${index.key}':`, err.message);
                    }
                }
            }
        }

        console.log('\n✓ Schema setup complete!');
    } catch (error) {
        console.error('Error setting up schema:', error);
        process.exit(1);
    }
}

setupAppwriteSchema();

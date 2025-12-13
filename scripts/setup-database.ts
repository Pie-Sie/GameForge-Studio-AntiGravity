import { databases } from './appwrite-client.ts';
import { collections, DATABASE_ID, type CollectionConfig } from './schema.ts';
import { ID, Permission, Role } from 'node-appwrite';

const setupDatabase = async () => {
    console.log('Starting database setup...');

    try {
        // 1. Create the database if it doesn't exist
        try {
            await databases.get(DATABASE_ID);
            console.log(`Database '${DATABASE_ID}' already exists.`);
        } catch (e) {
            console.log(`Database '${DATABASE_ID}' not found, creating it...`);
            await databases.create(DATABASE_ID, 'GameForge DB');
            console.log(`Database '${DATABASE_ID}' created successfully.`);
        }

        // 2. Process all collections
        for (const collectionConfig of collections) {
            await setupCollection(collectionConfig);
        }

        console.log('Database setup completed successfully!');

    } catch (error) {
        console.error('An error occurred during database setup:', error);
    }
};

const setupCollection = async (config: CollectionConfig) => {
    const { collectionId, name, attributes, indexes } = config;
    console.log(`
--- Processing collection: ${name} (${collectionId}) ---`);

    try {
        // 1. Create collection if it doesn't exist
        let collection;
        try {
            collection = await databases.getCollection(DATABASE_ID, collectionId);
            console.log(`Collection '${name}' already exists.`);
        } catch (e) {
            console.log(`Collection '${name}' not found, creating it...`);
            await databases.createCollection(DATABASE_ID, collectionId, name, [
                Permission.read(Role.any()),      // Jeder kann Dokumente lesen
                Permission.create(Role.users()),  // Jeder eingeloggte Benutzer kann Dokumente erstellen
                Permission.update(Role.users()),  // Benutzer können ihre eigenen Dokumente aktualisieren
                Permission.delete(Role.users()),  // Benutzer können ihre eigenen Dokumente löschen
            ]);
            console.log(`Collection '${name}' created successfully.`);
            // Re-fetch collection to have a consistent object
            collection = await databases.getCollection(DATABASE_ID, collectionId);
        }

        // Immer versuchen, die Berechtigungen zu aktualisieren. Appwrite ignoriert dies, wenn sie bereits korrekt sind.
        try {
            console.log(`Ensuring permissions for collection '${name}'...`);
            await databases.updateCollection(DATABASE_ID, collectionId, name, [
                Permission.read(Role.any()),
                Permission.create(Role.users()),
                Permission.update(Role.users()),
                Permission.delete(Role.users()),
            ]);
            console.log(`Permissions for '${name}' are up to date.`);
        } catch (permError) {
            console.error(`Could not update permissions for '${name}':`, permError);
        }

        // 2. Get existing attributes to avoid creating them again
        const { attributes: existingAttributes } = await databases.getCollection(DATABASE_ID, collectionId);
        const existingAttributeKeys = new Set(existingAttributes.map((attr: any) => attr.key));

        // 3. Create attributes
        for (const attribute of attributes) {
            if (existingAttributeKeys.has(attribute.key)) {
                console.log(`Attribute '${attribute.key}' already exists in '${name}'.`);
                continue;
            }
            try {
                console.log(`Creating attribute '${attribute.key}' in '${name}'...`);
                if (attribute.type === 'boolean') {
                    await databases.createBooleanAttribute(DATABASE_ID, collectionId, attribute.key, attribute.required);
                } else {
                    await databases.createStringAttribute(DATABASE_ID, collectionId, attribute.key, attribute.size, attribute.required, undefined, attribute.array);
                }
                // Note: Appwrite needs time to process attribute creation
                await new Promise(resolve => setTimeout(resolve, 1000)); 
                console.log(`Attribute '${attribute.key}' created.`);
            } catch (attrError) {
                console.error(`Failed to create attribute '${attribute.key}':`, attrError);
            }
        }

        // 4. Get existing indexes
        const { indexes: existingIndexes } = await databases.getCollection(DATABASE_ID, collectionId);
        const existingIndexKeys = new Set(existingIndexes.map((idx: any) => idx.key));

        // 5. Create indexes
        for (const index of indexes) {
            if (existingIndexKeys.has(index.key)) {
                console.log(`Index '${index.key}' already exists in '${name}'.`);
                continue;
            }
            try {
                console.log(`Creating index '${index.key}' in '${name}'...`);
                await databases.createIndex(DATABASE_ID, collectionId, index.key, index.type, index.attributes, index.orders);
                 // Note: Appwrite needs time to process index creation
                await new Promise(resolve => setTimeout(resolve, 1000));
                console.log(`Index '${index.key}' created.`);
            } catch (indexError) {
                console.error(`Failed to create index '${index.key}':`, indexError);
            }
        }

    } catch (error) {
        console.error(`Failed to set up collection '${name}':`, error);
    }
};

setupDatabase();

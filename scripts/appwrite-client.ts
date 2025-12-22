import { Client, Databases, Permission, Role } from 'node-appwrite';
import { ID } from 'node-appwrite';
import dotenv from 'dotenv';
import path from 'path';

// Fix __dirname in ESM
import { fileURLToPath } from 'url';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

export const client = new Client()
    .setEndpoint(process.env.VITE_APPWRITE_PUBLIC_ENDPOINT!)
    .setProject(process.env.VITE_APPWRITE_PROJECT_ID!)
    .setKey(process.env.VITE_APPWRITE_API_KEY!);

export const databases = new Databases(client);

async function main() {
    const args = process.argv.slice(2);
    const command = args[0];

    try {
        if (command === 'create_asset') {
            const nameIdx = args.indexOf('--name');
            const descIdx = args.indexOf('--description');
            const idIdx = args.indexOf('--id');

            const name = args[nameIdx + 1];
            const desc = args[descIdx + 1]; // JSON String
            const id = idIdx !== -1 ? args[idIdx + 1] : ID.unique();

            if (!name) throw new Error('Name required');

            console.log(`Creating asset: ${name} (ID: ${id})`);

            // "assets" collection ID is usually 'assets' or from env
            const assetsCollectionId = 'assets';

            await databases.createDocument(
                process.env.VITE_APPWRITE_DATABASE_ID!,
                assetsCollectionId,
                id,
                {
                    name: name,
                    description: desc, // Store the FULL JSON manifest in description
                    ownerId: 'system',
                    tags: ['custom']
                },
                [
                    Permission.read(Role.any()), // Add public read permission
                    Permission.update(Role.any()),
                    Permission.delete(Role.any())
                ]
            );
            console.log('✅ Asset created successfully');
        } else if (command === 'delete_asset') {
            const idIdx = args.indexOf('--id');
            const id = args[idIdx + 1];
            if (!id) throw new Error('ID required');
            console.log(`Deleting asset: ${id}`);
            await databases.deleteDocument(
                process.env.VITE_APPWRITE_DATABASE_ID!,
                'assets',
                id
            );
            console.log('✅ Asset deleted');
        } else if (command === 'list_databases') {
            console.log('Fetching databases...');
            const result = await databases.list();
            console.log(`Found ${result.total} databases:`);
            result.databases.forEach(db => {
                console.log(`- Name: ${db.name}, ID: ${db.$id}`);
            });
        } else if (command === 'list_assets') {
            const result = await databases.listDocuments(
                process.env.VITE_APPWRITE_DATABASE_ID!,
                'assets'
            );
            console.log(`Assets found: ${result.total}`);
            result.documents.forEach((d: any) => console.log(`- ${d.name} (${d.$id})`));
        } else if (command === 'get_asset') {
            const idIdx = args.indexOf('--id');
            const collectionIdx = args.indexOf('--collection');

            const id = args[idIdx + 1];
            const collectionId = collectionIdx !== -1 ? args[collectionIdx + 1] : 'assets';

            if (!id) throw new Error('ID required');

            console.log(`Fetching asset: ${id}...`);
            const doc = await databases.getDocument(
                process.env.VITE_APPWRITE_DATABASE_ID!,
                collectionId,
                id
            );
            console.log('Document Details:');
            console.log(JSON.stringify(doc, null, 2));
        } else if (command === 'update_permissions') {
            const idIdx = args.indexOf('--id');
            const collectionIdx = args.indexOf('--collection');

            const id = args[idIdx + 1];
            const collectionId = collectionIdx !== -1 ? args[collectionIdx + 1] : 'assets';

            if (!id) throw new Error('ID required');

            console.log(`Updating permissions for asset: ${id} in collection: ${collectionId}`);

            // Set public read permissions
            await databases.updateDocument(
                process.env.VITE_APPWRITE_DATABASE_ID!,
                collectionId,
                id,
                undefined, // No data update
                [
                    Permission.read(Role.any()),
                    Permission.update(Role.any()),
                    Permission.delete(Role.any())
                ]
            );
            console.log('✅ Permissions updated successfully (Read/Update/Delete: Role.any())');
        } else if (command === 'update_asset') {
            const idIdx = args.indexOf('--id');
            const descIdx = args.indexOf('--description');
            const collectionIdx = args.indexOf('--collection');

            const id = args[idIdx + 1];
            const description = args[descIdx + 1];
            const collectionId = collectionIdx !== -1 ? args[collectionIdx + 1] : 'assets';

            if (!id || !description) throw new Error('ID and Description required');

            console.log(`Updating asset content for: ${id}...`);
            await databases.updateDocument(
                process.env.VITE_APPWRITE_DATABASE_ID!,
                collectionId,
                id,
                { description: description }
            );
            console.log(`✅ Asset content updated successfully`);
        }
    } catch (e: any) {
        console.error('Error:', e.message);
    }
}

if (process.argv[1] === __filename) {
    main();
}

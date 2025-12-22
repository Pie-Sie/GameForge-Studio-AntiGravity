import { databases, client } from './appwrite-client';
import { ID, Permission, Role, Query } from 'node-appwrite';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATABASE_ID = 'gameforge-db';
const COLLECTION_ID = 'PROJECTS'; // Assuming uppercase based on other code

async function main() {
    console.log('Seeding Snake Game Project...');

    const snakeLogicPath = path.resolve(__dirname, '../public/assets/examples/snake/logic.json');
    const snakeUiPath = path.resolve(__dirname, '../public/assets/examples/snake/ui.json');

    if (!fs.existsSync(snakeLogicPath) || !fs.existsSync(snakeUiPath)) {
        console.error('❌  Snake example files not found!');
        process.exit(1);
    }

    const logicGraphState = JSON.parse(fs.readFileSync(snakeLogicPath, 'utf-8'));
    const uiState = JSON.parse(fs.readFileSync(snakeUiPath, 'utf-8'));

    // Construct the project data matching IProject interface
    const projectData = {
        metadata: {
            projectName: 'Snake Game',
            version: '1.0.0',
            activeLayoutKey: 'default',
            isLive: false
        },
        layouts: {
            default: {
                ecsState: {}, // Empty ECS state for now
                uiState: uiState
            }
        },
        logicGraphState: logicGraphState,
        windowDesigns: {}
    };

    const permissions = [
        Permission.read(Role.any()),
        Permission.update(Role.any()),
        Permission.delete(Role.any())
    ];

    try {
        // 1. Check if project exists
        console.log('Searching for existing Snake Game project...');
        // Note: We might need to query by a specific attribute if we can't search JSON values easily.
        // But here we'll list all and filter, assuming small number of projects in dev.
        const list = await databases.listDocuments(DATABASE_ID, COLLECTION_ID, [
            Query.limit(100)
        ]);

        // Find project by matching name in metadata.projectName (serialized JSON) matches
        // Wait, appwrite stores JSON as attributes? Or stringified JSON?
        // Usually entire document structure is preserved if attributes are defined. 
        // If not, we iterate.

        let existingDoc = list.documents.find((doc: any) => doc.metadata?.projectName === 'Snake Game');

        if (existingDoc) {
            console.log(`Found existing project: ${existingDoc.$id}. Updating...`);
            await databases.updateDocument(
                DATABASE_ID,
                COLLECTION_ID,
                existingDoc.$id,
                projectData,
                permissions
            );
            console.log('✅ Project updated successfully.');
        } else {
            console.log('Project not found. Creating new...');
            await databases.createDocument(
                DATABASE_ID,
                COLLECTION_ID,
                ID.unique(),
                projectData,
                permissions
            );
            console.log('✅ Project created successfully.');
        }

    } catch (error: any) {
        console.error('❌ Error seeding project:', error);
        if (error.code === 404) {
            console.error('Collection PROJECTS not found? Check case sensitivity.');
        }
    }
}

main();

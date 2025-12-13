
import { databases } from './appwrite-client';
import { ID } from 'node-appwrite';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const seedNodes = async () => {
    try {
        const data = fs.readFileSync(path.resolve(__dirname, '../src/core/data/db-seed.json'), 'utf8');
        const seedData = JSON.parse(data);

        const nodes = seedData.nodes;

        for (const node of nodes) {
            await databases.createDocument('gameforge-db', 'nodes', ID.unique(), node);
            console.log(`Node '${node.name}' created.`);
        }

        console.log('Nodes seeded successfully.');
    } catch (error) {
        console.error('Error seeding nodes:', error);
    }
};

seedNodes();


import { databases } from './appwrite-client';
import { ID } from 'node-appwrite';
import fs from 'fs';
import path from 'path';

const seedModules = async () => {
    try {
        const data = fs.readFileSync(path.resolve(__dirname, '../src/core/data/db-seed.json'), 'utf8');
        const seedData = JSON.parse(data);

        const modules = seedData.modules;

        for (const module of modules) {
            await databases.createDocument('gameforge-db', 'modules', ID.unique(), module);
            console.log(`Module '${module.name}' created.`);
        }

        console.log('Modules seeded successfully.');
    } catch (error) {
        console.error('Error seeding modules:', error);
    }
};

seedModules();

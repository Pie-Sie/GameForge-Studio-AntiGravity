
import { databases } from './appwrite-client';
import { ID } from 'node-appwrite';
import fs from 'fs';
import path from 'path';

const seedComponents = async () => {
    try {
        const data = fs.readFileSync(path.resolve(__dirname, '../src/core/data/db-seed.json'), 'utf8');
        const seedData = JSON.parse(data);

        const components = seedData.components;

        for (const component of components) {
            await databases.createDocument('gameforge-db', 'components', ID.unique(), component);
            console.log(`Component '${component.name}' created.`);
        }

        console.log('Components seeded successfully.');
    } catch (error) {
        console.error('Error seeding components:', error);
    }
};

seedComponents();

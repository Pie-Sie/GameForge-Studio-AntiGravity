
import { databases } from './appwrite-client';
import { ID } from 'node-appwrite';
import fs from 'fs';
import path from 'path';

const seedEntityTemplates = async () => {
    try {
        const data = fs.readFileSync(path.resolve(__dirname, '../src/core/data/db-seed.json'), 'utf8');
        const seedData = JSON.parse(data);

        const entityTemplates = seedData.entityTemplates;

        for (const template of entityTemplates) {
            await databases.createDocument('gameforge-db', 'entityTemplates', ID.unique(), template);
            console.log(`Entity Template '${template.name}' created.`);
        }

        console.log('Entity Templates seeded successfully.');
    } catch (error) {
        console.error('Error seeding entity templates:', error);
    }
};

seedEntityTemplates();

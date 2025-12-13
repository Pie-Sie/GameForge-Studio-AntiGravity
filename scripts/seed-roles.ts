
import { databases } from './appwrite-client';
import { ID } from 'node-appwrite';
import fs from 'fs';
import path from 'path';

const seedRoles = async () => {
    try {
        const data = fs.readFileSync(path.resolve(__dirname, '../src/core/data/db-seed.json'), 'utf8');
        const seedData = JSON.parse(data);

        const roles = seedData.roles;

        for (const role of roles) {
            await databases.createDocument('gameforge-db', 'roles', ID.unique(), role);
            console.log(`Role '${role.name}' created.`);
        }

        console.log('Roles seeded successfully.');
    } catch (error) {
        console.error('Error seeding roles:', error);
    }
};

seedRoles();

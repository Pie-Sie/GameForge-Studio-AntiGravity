
import { databases } from './appwrite-client';
import { ID } from 'node-appwrite';
import fs from 'fs';
import path from 'path';

const seedProjects = async () => {
    try {
        const data = fs.readFileSync(path.resolve(__dirname, '../src/core/data/db-seed.json'), 'utf8');
        const seedData = JSON.parse(data);

        const projects = seedData.projects;

        for (const project of projects) {
            await databases.createDocument('gameforge-db', 'projects', ID.unique(), project);
            console.log(`Project '${project.metadata.projectName}' created.`);
        }

        console.log('Projects seeded successfully.');
    } catch (error) {
        console.error('Error seeding projects:', error);
    }
};

seedProjects();

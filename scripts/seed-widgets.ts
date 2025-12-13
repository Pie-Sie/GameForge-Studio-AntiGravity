
import { databases } from './appwrite-client';
import { ID } from 'node-appwrite';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const seedWidgets = async () => {
    try {
        const data = fs.readFileSync(path.resolve(__dirname, '../src/core/data/db-seed.json'), 'utf8');
        const seedData = JSON.parse(data);

        const widgets = seedData.widgets;

        let successCount = 0;
    let failCount = 0;

    for (const widget of seedData.widgets) {
        try {
            const { id, ...data } = widget;
            const docId = ID.unique();
            await databases.createDocument('gameforge-db', 'widgets', docId, data);
            console.log(`✅ Widget '${widget.name}' created with ID: ${docId}`);
            successCount++;
        } catch (error) {
            console.error(`❌ FEHLER bei Widget '${widget.name}':`, error);
            failCount++;
        }
    }

    console.log(`\n📊 Ergebnis: ${successCount} erfolgreich, ${failCount} fehlgeschlagen.`);
    } catch (error) {
        console.error('Error seeding widgets:', error);
    }
};

seedWidgets();

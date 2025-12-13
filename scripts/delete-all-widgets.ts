import { databases } from './appwrite-client';
import { Query } from 'node-appwrite';

async function deleteAllWidgets() {
    try {
        const result = await databases.listDocuments('gameforge-db', 'widgets', [
            Query.limit(100)
        ]);
        
        console.log(`Lösche ${result.documents.length} Widgets...`);
        
        for (const doc of result.documents) {
            await databases.deleteDocument('gameforge-db', 'widgets', doc.$id);
            console.log(`✅ Gelöscht: ${(doc as any).name || doc.$id}`);
        }
        
        console.log('✅ Alle Widgets gelöscht!');
    } catch (error) {
        console.error('Fehler:', error);
    }
}

deleteAllWidgets();

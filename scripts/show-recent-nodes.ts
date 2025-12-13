import { databases } from './appwrite-client.js';
import { Query } from 'node-appwrite';

const showRecentNodes = async () => {
    try {
        // Get last 10 nodes
        const result = await databases.listDocuments(
            'gameforge-db',
            'nodes',
            [Query.orderDesc('$createdAt'), Query.limit(10)]
        );
        
        console.log(`\n📅 Last 10 Created Nodes:\n`);
        result.documents.forEach((n: any, index) => {
            console.log(`${index + 1}. ${n.name} (type: ${n.type})`);
            console.log(`   Category: ${n.category}`);
            console.log(`   ID: ${n.$id}`);
            console.log(`   Created: ${n.$createdAt}\n`);
        });
        
    } catch (error) {
        console.error('Error:', error);
    }
};

showRecentNodes();

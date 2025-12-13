import { databases } from './appwrite-client.js';
import { Query } from 'node-appwrite';

const findHealthNodes = async () => {
    try {
        const allNodes = await databases.listDocuments('gameforge-db', 'nodes');
        
        console.log(`\n📊 Total Nodes: ${allNodes.total}\n`);
        
        // Search for health nodes
        const healthNodes = allNodes.documents.filter((n: any) => 
            n.name?.includes('Health') || n.type?.includes('Health')
        );
        
        console.log(`🔍 Health-related Nodes (${healthNodes.length}):\n`);
        healthNodes.forEach((n: any) => {
            console.log(`  - ${n.name} (type: ${n.type}, category: ${n.category})`);
            console.log(`    ID: ${n.$id}`);
        });
        
        // Search for CalculateStat
        const calcNodes = allNodes.documents.filter((n: any) => 
            n.name?.includes('Calculate') || n.type?.includes('Calculate')
        );
        
        console.log(`\n🔍 Calculate-related Nodes (${calcNodes.length}):\n`);
        calcNodes.forEach((n: any) => {
            console.log(`  - ${n.name} (type: ${n.type}, category: ${n.category})`);
            console.log(`    ID: ${n.$id}`);
        });
        
    } catch (error) {
        console.error('Error:', error);
    }
};

findHealthNodes();

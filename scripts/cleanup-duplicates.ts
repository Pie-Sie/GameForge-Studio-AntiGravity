import { databases } from './appwrite-client.js';
import { Query } from 'node-appwrite';

const cleanup = async () => {
    try {
        console.log('🧹 Starting cleanup...\n');
        
        // Cleanup Nodes - fetch ALL nodes (up to 100)
        const nodes = await databases.listDocuments('gameforge-db', 'nodes', [Query.limit(100)]);
        const nodesSeen = new Map<string, string>(); // type -> first documentId
        let nodesDeleted = 0;
        
        for (const node of nodes.documents) {
            const nodeData = node as any;
            const key = `${nodeData.type || nodeData.name}`;
            
            if (nodesSeen.has(key)) {
                // Duplicate found - delete it
                await databases.deleteDocument('gameforge-db', 'nodes', node.$id);
                console.log(`  ❌ Deleted duplicate node: ${nodeData.name} (${node.$id})`);
                nodesDeleted++;
            } else {
                // First occurrence - keep it
                nodesSeen.set(key, node.$id);
                console.log(`  ✅ Kept node: ${nodeData.name} (${nodeData.category})`);
            }
        }
        
        console.log(`\n🗑️  Deleted ${nodesDeleted} duplicate nodes\n`);
        
        // Cleanup Widgets - fetch ALL widgets (up to 100)
        const widgets = await databases.listDocuments('gameforge-db', 'widgets', [Query.limit(100)]);
        const widgetsSeen = new Map<string, string>(); // name -> first documentId
        let widgetsDeleted = 0;
        
        for (const widget of widgets.documents) {
            const widgetData = widget as any;
            const key = widgetData.name;
            
            if (widgetsSeen.has(key)) {
                // Duplicate found - delete it
                await databases.deleteDocument('gameforge-db', 'widgets', widget.$id);
                console.log(`  ❌ Deleted duplicate widget: ${widgetData.name} (${widget.$id})`);
                widgetsDeleted++;
            } else {
                // First occurrence - keep it
                widgetsSeen.set(key, widget.$id);
                console.log(`  ✅ Kept widget: ${widgetData.name} (${widgetData.category})`);
            }
        }
        
        console.log(`\n🗑️  Deleted ${widgetsDeleted} duplicate widgets\n`);
        console.log(`✅ Cleanup complete!`);
        console.log(`   - ${nodesSeen.size} unique nodes remaining`);
        console.log(`   - ${widgetsSeen.size} unique widgets remaining`);
        
    } catch (error) {
        console.error('Error during cleanup:', error);
    }
};

cleanup();

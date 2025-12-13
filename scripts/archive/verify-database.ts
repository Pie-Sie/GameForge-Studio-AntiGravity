import { databases } from './appwrite-client.js';

const verify = async () => {
    try {
        const nodes = await databases.listDocuments('gameforge-db', 'nodes');
        console.log(`\n✅ ${nodes.total} Nodes in Database:\n`);
        nodes.documents.forEach((n: any) => console.log(`  - ${n.name} (${n.category})`));
        
        const widgets = await databases.listDocuments('gameforge-db', 'widgets');
        console.log(`\n✅ ${widgets.total} Widgets in Database:\n`);
        widgets.documents.forEach((w: any) => console.log(`  - ${w.name} (${w.category})`));
        
        console.log('\n🎉 Database setup verified!');
    } catch (error) {
        console.error('Error verifying database:', error);
    }
};

verify();


import { Client, Databases } from 'node-appwrite';

const config = {
    endpoint: 'http://srv1107128.hstgr.cloud/v1',
    projectId: '690af549003ce1ecac70',
    apiKey: 'standard_f4d96e67747df82c508d0df02ad1207261908bbba2fdb3cf51d3e5a2baca890623275f930ef3b19144066a38a35d2379bb29373a29fe6f16fb9f7e213fa0169ebec496d1c11aa63925186b9c90de0652481c1dc61f1f787a6613dedbf37b677a65be586b789cb98010e9c7eb6b96e6b158bdbc79a4237034175b8d6428cf9598',
    databaseId: '693495690036682201fb'
};

async function testConnection() {
    console.log('Testing Appwrite Connection...');
    console.log('Endpoint:', config.endpoint);
    console.log('Project:', config.projectId);
    
    const client = new Client()
        .setEndpoint(config.endpoint)
        .setProject(config.projectId)
        .setKey(config.apiKey);

    // Disable SSL verification for self-signed certs if needed (common in dev)
    // client.setSelfSigned(true); 

    const databases = new Databases(client);

    try {
        console.log('Attempting to get database...');
        const db = await databases.get(config.databaseId);
        console.log('✅ Database found:', db.name, `(${db.$id})`);
        
        console.log('Attempting to list collections...');
        const collections = await databases.listCollections(config.databaseId);
        console.log('✅ Collections found:', collections.total);
        collections.collections.forEach(c => console.log(` - ${c.name} (${c.$id})`));

    } catch (error: any) {
        console.error('❌ Connection Failed:', error.message);
        if (error.response) {
            console.error('Response:', error.response);
        }
    }
}

testConnection();

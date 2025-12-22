/**
 * AUTOMATED END-TO-END TEST
 * Tests Template Instantiation WITHOUT Browser UI
 */

const { Client, Databases, ID, Query } = require('appwrite');

const ENDPOINT = 'http://72.60.34.15/v1';
const PROJECT_ID = '690af549003ce1ecac70';
const GAMEFORGE_DB = '693495690036682201fb';

class E2ETest {
    constructor() {
        this.client = new Client().setEndpoint(ENDPOINT).setProject(PROJECT_ID);
        this.db = new Databases(this.client);
    }

    async run() {
        console.log('\n╔════════════════════════════════════════╗');
        console.log('║  AUTOMATED E2E TEST: Template Flow     ║');
        console.log('╚════════════════════════════════════════╝\n');

        try {
            // STEP 1: Get first asset from gameforge-db
            console.log('[1/6] 🔍 Loading Assets...');
            const assets = await this.db.listDocuments(GAMEFORGE_DB, 'assets');
            
            if (assets.documents.length === 0) {
                throw new Error('No assets found in gameforge-db!');
            }

            const asset = assets.documents[0];
            console.log(`   ✅ Found: "${asset.name}" (ID: ${asset.$id})`);

            // STEP 2: Use hardcoded config (DatabaseConfigService uses localStorage, not DB)
            console.log('\n[2/6] 🗄️  Using Dev DB Config...');
            const config = {
                name: 'Dev Appwrite DB',
                endpoint: ENDPOINT,
                projectId: PROJECT_ID,
                databaseId: GAMEFORGE_DB,
                apiKey: null // Client SDK doesn't need API key
            };
            console.log(`   ✅ Config: "${config.name}"`);
            console.log(`      Endpoint: ${config.endpoint}`);
            console.log(`      Database: ${config.databaseId}`);

            // STEP 3: Connect to target DB
            console.log('\n[3/6] 🔌 Connecting to target DB...');
            const targetClient = new Client()
                .setEndpoint(config.endpoint)
                .setProject(config.projectId);
            
            if (config.apiKey) {
                targetClient.setKey(config.apiKey);
            }
            
            const targetDb = new Databases(targetClient);
            console.log(`   ✅ Connected`);

            // STEP 4: Check if 'projects' collection exists
            console.log('\n[4/6] 📋 Checking schema...');
            try {
                const collections = await targetDb.listCollections(config.databaseId);
                const projectsExists = collections.collections.some(c => c.name === 'projects');
                
                if (projectsExists) {
                    console.log(`   ✅ 'projects' collection exists`);
                } else {
                    console.log(`   ⚠️  'projects' collection NOT FOUND`);
                    console.log(`   ℹ️  This will cause errors in ProjectManager.loadProject()`);
                }
            } catch (e) {
                console.log(`   ❌ Failed to list collections: ${e.message}`);
            }

            // STEP 5: Create project record (THIS IS WHERE THE ERROR HAPPENS)
            console.log('\n[5/6] 📝 Creating project record...');
            const projectName = `E2E Test ${Date.now()}`;
            
            try {
                const projectDoc = await targetDb.createDocument(
                    config.databaseId,
                    'projects',
                    ID.unique(),
                    {
                        templateId: asset.$id,
                        name: projectName,
                        version: '1.0.0',
                        createdAt: new Date().toISOString(),
                        assetName: asset.name,
                        assetVersion: '1.0.0',
                        description: `Test instance of ${asset.name}`
                    }
                );
                
                console.log(`   ✅ Project created: ${projectDoc.$id}`);

                // STEP 6: Simulate ProjectManager.loadProject()
                console.log('\n[6/6] 🎯 Simulating ProjectManager.loadProject()...');
                console.log(`   ℹ️  Would call: dataService.getById('PROJECTS', '${projectDoc.$id}')`);
                
                // Try to fetch it back
                const fetchedProject = await targetDb.getDocument(
                    config.databaseId,
                    'projects',
                    projectDoc.$id
                );
                
                console.log(`   ✅ Project fetchable: ${fetchedProject.name}`);
                
                // Success!
                console.log('\n╔════════════════════════════════════════╗');
                console.log('║  ✅ TEST PASSED                        ║');
                console.log('╚════════════════════════════════════════╝');
                console.log(`\nProject ID: ${projectDoc.$id}`);
                console.log('Template instantiation workflow works!\n');

            } catch (error) {
                console.log(`   ❌ Failed: ${error.message}`);
                
                if (error.code === 404) {
                    console.log('\n💡 DIAGNOSIS: Collection "projects" does not exist!');
                    console.log('   FIX: Run ensureSchema() or create collection manually');
                } else if (error.code === 409) {
                    console.log('\n💡 DIAGNOSIS: Schema conflict (attributes already exist)');
                    console.log('   FIX: Check attribute definitions in ensureSchema()');
                } else {
                    console.log('\n💡 DIAGNOSIS: Unknown error');
                    console.log(`   Error Code: ${error.code}`);
                    console.log(`   Error Type: ${error.type}`);
                }
                
                throw error;
            }

        } catch (error) {
            console.log('\n╔════════════════════════════════════════╗');
            console.log('║  ❌ TEST FAILED                        ║');
            console.log('╚════════════════════════════════════════╝');
            console.log(`\nError: ${error.message}`);
            if (error.stack) {
                console.log('\nStack Trace:');
                console.log(error.stack);
            }
            console.log('');
            process.exit(1);
        }
    }
}

// RUN TEST
const test = new E2ETest();
test.run().catch(err => {
    console.error('FATAL ERROR:', err);
    process.exit(1);
});

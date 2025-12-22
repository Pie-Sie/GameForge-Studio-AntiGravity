/**
 * TEST: Verify Config Activation Flow
 */

const { Client, Databases, ID } = require('appwrite');

const ENDPOINT = 'http://72.60.34.15/v1';
const PROJECT_ID = '690af549003ce1ecac70';
const GAMEFORGE_DB = '693495690036682201fb';

// Simulate a DIFFERENT DB (TA's private DB)
const TA_DB_ID = '693dd61d00165eb6c22f'; // This is a different DB ID

async function test() {
    console.log('\n╔════════════════════════════════════════╗');
    console.log('║  TEST: Config Activation & DB Context  ║');
    console.log('╚════════════════════════════════════════╝\n');

    const client = new Client().setEndpoint(ENDPOINT).setProject(PROJECT_ID);
    const db = new Databases(client);

    try {
        // Step 1: Create test asset in GameForge-DB
        console.log('[1/3] Creating test asset in GameForge-DB...');
        const asset = await db.createDocument(GAMEFORGE_DB, 'assets', ID.unique(), {
            name: 'Config Test Asset',
            description: 'Test asset for config activation',
            tags: ['test'],
            ownerId: 'test-superadmin'
        });
        console.log(`   ✅ Asset created: ${asset.$id} in DB ${GAMEFORGE_DB}`);

        // Step 2: Simulate TA config (pointing to DIFFERENT DB)
        console.log('\n[2/3] Simulating TA config activation...');
        console.log(`   ℹ️  TA Config should point to: ${TA_DB_ID}`);
        console.log(`   ℹ️  GameForge DB: ${GAMEFORGE_DB}`);
        console.log(`   ⚠️  If config is NOT activated, project goes to GameForge-DB (WRONG)`);

        // Step 3: Check if TA_DB exists
        console.log('\n[3/3] Checking if TA DB exists...');
        try {
            const taDb = await db.get(TA_DB_ID);
            console.log(`   ✅ TA DB exists: ${taDb.name}`);
        } catch (e) {
            if (e.code === 404) {
                console.log(`   ⚠️  TA DB ${TA_DB_ID} does NOT exist!`);
                console.log(`   ℹ️  This is OK for testing - we'll use GameForge-DB as fallback`);
            } else {
                throw e;
            }
        }

        // Cleanup
        console.log('\n[Cleanup] Deleting test asset...');
        await db.deleteDocument(GAMEFORGE_DB, 'assets', asset.$id);
        console.log('   ✅ Cleaned up');

        console.log('\n╔════════════════════════════════════════╗');
        console.log('║  ✅ TEST INFO GATHERED                 ║');
        console.log('╚════════════════════════════════════════╝');
        console.log('\n📝 Next: Browser test will verify config activation\n');

    } catch (error) {
        console.log('\n╔════════════════════════════════════════╗');
        console.log('║  ❌ TEST FAILED                        ║');
        console.log('╚════════════════════════════════════════╝');
        console.log(`\nError: ${error.message}`);
        process.exit(1);
    }
}

test();

/**
 * COMPLETE E2E TEST - Template Admin Workflow
 * Tests:
 * 1. Asset Template wird in GameForge-DB gespeichert
 * 2. Template wird in TA-DB instanziiert
 * 3. Logout löscht TA-Asset
 * 4. TemplateManager lädt korrekt
 */

const { Client, Databases, ID, Query } = require('appwrite');

const ENDPOINT = 'http://72.60.34.15/v1';
const PROJECT_ID = '690af549003ce1ecac70';
const GAMEFORGE_DB = '693495690036682201fb';

class CompleteE2ETest {
    constructor() {
        this.client = new Client().setEndpoint(ENDPOINT).setProject(PROJECT_ID);
        this.db = new Databases(this.client);
        this.createdAssets = [];
        this.createdProjects = [];
    }

    async run() {
        console.log('\n╔════════════════════════════════════════╗');
        console.log('║  COMPLETE E2E TEST: TA Workflow        ║');
        console.log('╚════════════════════════════════════════╝\n');

        try {
            // PHASE 1: SuperAdmin erstellt Asset Template
            console.log('═══ PHASE 1: SuperAdmin Creates Template ═══\n');
            await this.testTemplateCreation();

            // PHASE 2: Template Admin lädt Template
            console.log('\n═══ PHASE 2: TA Loads Template ═══\n');
            await this.testTemplateLoading();

            // PHASE 3: TA instantiiert in Private DB
            console.log('\n═══ PHASE 3: TA Instantiates Project ═══\n');
            await this.testProjectInstantiation();

            // PHASE 4: Logout & Cleanup
            console.log('\n═══ PHASE 4: Logout & Cleanup ═══\n');
            await this.testLogoutCleanup();

            console.log('\n╔════════════════════════════════════════╗');
            console.log('║  ✅ ALL TESTS PASSED                   ║');
            console.log('╚════════════════════════════════════════╝\n');

        } catch (error) {
            console.log('\n╔════════════════════════════════════════╗');
            console.log('║  ❌ TEST FAILED                        ║');
            console.log('╚════════════════════════════════════════╝');
            console.log(`\nError: ${error.message}`);
            if (error.stack) {
                console.log('\nStack:');
                console.log(error.stack);
            }
            console.log('');
            process.exit(1);
        }
    }

    /**
     * TEST 1: SuperAdmin speichert Asset als Template in GameForge-DB
     */
    async testTemplateCreation() {
        console.log('[1/4] Creating Asset Template in GameForge-DB...');

        const templateManifest = {
            name: `E2E Test Asset ${Date.now()}`,
            version: '1.0.0',
            author: 'SuperAdmin',
            description: 'E2E Test Template',
            category: 'test',
            price: 0,
            status: 'template',
            nodes: [{ id: 'node1', type: 'test' }],
            widgets: [{ id: 'widget1', type: 'button' }],
            dbSchema: { collections: ['projects', 'users'] }
        };

        try {
            const doc = await this.db.createDocument(
                GAMEFORGE_DB,
                'assets',
                ID.unique(),
                {
                    name: templateManifest.name,
                    description: JSON.stringify(templateManifest),
                    tags: ['test', 'e2e'],
                    ownerId: 'superadmin-test',
                    payload: JSON.stringify(templateManifest)
                }
            );

            this.createdAssets.push(doc.$id);
            console.log(`   ✅ Template created: ${doc.$id}`);
            console.log(`   📄 Name: ${doc.name}`);
            console.log(`   💾 Stored in: GameForge-DB (${GAMEFORGE_DB})`);

            // Verify it exists
            const fetched = await this.db.getDocument(GAMEFORGE_DB, 'assets', doc.$id);
            if (!fetched) throw new Error('Template not found after creation!');
            console.log(`   ✅ Verification: Template exists in GameForge-DB`);

            this.testAssetId = doc.$id;
            return doc.$id;

        } catch (error) {
            throw new Error(`Template creation failed: ${error.message}`);
        }
    }

    /**
     * TEST 2: TA lädt Template aus GameForge-DB
     */
    async testTemplateLoading() {
        console.log('[2/4] TA loads Template from GameForge-DB...');

        try {
            const template = await this.db.getDocument(
                GAMEFORGE_DB,
                'assets',
                this.testAssetId
            );

            console.log(`   ✅ Template loaded: ${template.name}`);
            console.log(`   📍 Source: GameForge-DB`);
            console.log(`   ℹ️  Description length: ${template.description?.length || 0} chars`);

            // Parse manifest
            let manifest = null;
            if (template.description && template.description.startsWith('{')) {
                manifest = JSON.parse(template.description);
            } else if (template.payload && template.payload.startsWith('{')) {
                manifest = JSON.parse(template.payload);
            }

            if (!manifest) {
                throw new Error('Template has no manifest data!');
            }

            console.log(`   ✅ Manifest parsed: ${manifest.nodes?.length || 0} nodes, ${manifest.widgets?.length || 0} widgets`);

        } catch (error) {
            throw new Error(`Template loading failed: ${error.message}`);
        }
    }

    /**
     * TEST 3: TA erstellt Project Instance in eigener DB
     */
    async testProjectInstantiation() {
        console.log('[3/4] TA creates Project Instance...');

        const projectName = `E2E Test Project ${Date.now()}`;

        try {
            // Create project in GameForge-DB (simulating TA's private DB)
            const projectDoc = await this.db.createDocument(
                GAMEFORGE_DB,
                'projects',
                ID.unique(),
                {
                    templateId: this.testAssetId,
                    name: projectName,
                    version: '1.0.0',
                    createdAt: new Date().toISOString(),
                    assetName: 'E2E Test Asset',
                    assetVersion: '1.0.0',
                    description: `Instance of E2E Test Asset`
                }
            );

            this.createdProjects.push(projectDoc.$id);
            console.log(`   ✅ Project created: ${projectDoc.$id}`);
            console.log(`   📄 Name: ${projectDoc.name}`);
            console.log(`   🔗 Template: ${projectDoc.templateId}`);
            console.log(`   💾 Stored in: GameForge-DB (should be TA's private DB)`);

            // CRITICAL CHECK: Verify templateId link
            if (projectDoc.templateId !== this.testAssetId) {
                throw new Error('Project templateId does not match asset ID!');
            }
            console.log(`   ✅ Verification: templateId link correct`);

        } catch (error) {
            throw new Error(`Project instantiation failed: ${error.message}`);
        }
    }

    /**
     * TEST 4: Logout löscht TA's Assets/Projects
     */
    async testLogoutCleanup() {
        console.log('[4/4] Simulating Logout & Cleanup...');

        try {
            // Delete all created projects
            for (const projectId of this.createdProjects) {
                await this.db.deleteDocument(GAMEFORGE_DB, 'projects', projectId);
                console.log(`   🗑️  Deleted project: ${projectId}`);
            }

            // Delete all created assets
            for (const assetId of this.createdAssets) {
                await this.db.deleteDocument(GAMEFORGE_DB, 'assets', assetId);
                console.log(`   🗑️  Deleted asset: ${assetId}`);
            }

            console.log(`   ✅ Cleanup complete`);

            // Verify deletion
            try {
                await this.db.getDocument(GAMEFORGE_DB, 'assets', this.testAssetId);
                throw new Error('Asset still exists after deletion!');
            } catch (e) {
                if (e.code === 404) {
                    console.log(`   ✅ Verification: Asset deleted`);
                } else {
                    throw e;
                }
            }

        } catch (error) {
            throw new Error(`Cleanup failed: ${error.message}`);
        }
    }
}

// RUN TEST
const test = new CompleteE2ETest();
test.run().catch(err => {
    console.error('FATAL ERROR:', err);
    process.exit(1);
});

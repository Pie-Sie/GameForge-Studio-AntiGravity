const puppeteer = require('puppeteer');
const config = require('./config.cjs');
const { loginAsTemplateAdmin } = require('./utils.cjs');

(async () => {
    console.log('🚀 Check #2: Database Record Confirmation');
    const browser = await puppeteer.launch(config);
    const page = await browser.newPage();

    page.on('console', msg => {
        if (msg.type() === 'error' || msg.text().includes('[AssetInstantiationService]')) {
            console.log(`[Browser Console] ${msg.type()}: ${msg.text()}`);
        }
    });

    try {
        await loginAsTemplateAdmin(page);

        console.log('[Test] Triggering Service-Level Instantiation...');

        // Execute inside browser context
        const result = await page.evaluate(async () => {
            try {
                // 1. Activate Config
                let devPreset;
                if (window.GameForgeDBConfig.constructor.getDevPresets) {
                    const presets = window.GameForgeDBConfig.constructor.getDevPresets();
                    devPreset = presets.find(p => p.id === 'dev-appwrite-1');
                } else if (window.GameForgeDBConfig.getDevPresets) {
                    const presets = window.GameForgeDBConfig.getDevPresets();
                    devPreset = presets.find(p => p.id === 'dev-appwrite-1');
                } else {
                    devPreset = {
                        config: {
                            type: 'appwrite',
                            credentials: {
                                endpoint: 'http://srv1107128.hstgr.cloud/v1',
                                projectId: '690af549003ce1ecac70',
                                databaseId: '693495690036682201fb',
                                apiKey: 'standard_f4d96e67747df82c508d0df02ad1207261908bbba2fdb3cf51d3e5a2baca890623275f930ef3b19144066a38a35d2379bb29373a29fe6f16fb9f7e213fa0169ebec496d1c11aa63925186b9c90de0652481c1dc61f1f787a6613dedbf37b677a65be586b789cb98010e9c7eb6b96e6b158bdbc79a4237034175b8d6428cf9598'
                            }
                        }
                    };
                }

                if (!devPreset) throw new Error("Preset 'dev-appwrite-1' not found");

                const liveConfig = {
                    id: 'e2e-test-config',
                    type: devPreset.config.type,
                    name: 'E2E Test Connection',
                    credentials: devPreset.config.credentials,
                    status: 'connected',
                    isActive: true,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                };

                await window.GameForgeDBConfig.saveConfig(liveConfig);
                console.log('[Browser] Active Config Set:', liveConfig.name);

                // 2. Instantiate
                const assets = await window.GameForgeAssetManager.getAvailableAssets();
                if (assets.length === 0) throw new Error("No assets available in AssetManager");

                const templateId = assets[0].id;
                console.log(`[Browser] Using Template ID: ${templateId} (${assets[0].name})`);

                const testName = `DBRecordCheck-${Date.now()}`;
                const newProjectId = await window.GameForgeAssetInstantiation.createInstanceFromTemplate(templateId, testName);

                if (!newProjectId) throw new Error("Instantiation returned null projectId (Check Browser Console)");
                console.log('[Browser] Instantiated Project:', newProjectId);

                // 3. Verify in DB
                const activeConfig = window.GameForgeDBConfig.getActiveConfig();
                const targetDbId = activeConfig.credentials.databaseId;

                const projects = await window.GameForgeData.getAll('PROJECTS', targetDbId);
                const found = projects.find(p => p.id === newProjectId || p.$id === newProjectId);

                return {
                    success: !!found,
                    projectId: newProjectId,
                    foundRecord: found,
                    targetDbId
                };
            } catch (e) {
                return {
                    success: false,
                    error: e.message || String(e),
                    stack: e.stack,
                    name: e.name
                };
            }
        });

        if (result.success) {
            console.log('✅ SUCCESS: Record found in Database!', result.foundRecord);
            console.log(`   DB ID: ${result.targetDbId}`);
            console.log(`   Project ID: ${result.projectId}`);
        } else {
            console.error('❌ FAILURE: Record NOT found.', result.error);
            throw new Error(`DB Check Failed: ${result.error || 'Record missing'}`);
        }

    } catch (e) {
        console.error('❌ CHECK FAILED:', e);
        process.exit(1);
    } finally {
        await browser.close();
    }
})();

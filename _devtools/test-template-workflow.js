/**
 * BROWSER DEBUG SCRIPT
 * Paste this into Browser DevTools Console to test Template Instantiation
 * 
 * This bypasses the UI and calls the services directly!
 */

(async function testTemplateInstantiation() {
    console.log('\n==========================================');
    console.log('🧪 AUTOMATED TEST: Template Instantiation');
    console.log('==========================================\n');

    try {
        // Import services (assuming they're globally available or in modules)
        const { assetInstantiationService } = await import('/src/core/services/AssetInstantiationService.ts');
        const { assetManagerService } = await import('/src/core/services/AssetManagerService.ts');
        const { databaseConfigService } = await import('/src/core/services/DatabaseConfigService.ts');

        // STEP 1: List available assets
        console.log('[1/5] Loading available assets...');
        const assets = await assetManagerService.getCustomAssets();
        console.log(`   ✅ Found ${assets.length} assets:`);
        assets.forEach((a, i) => {
            console.log(`      ${i + 1}. ${a.name} (ID: ${a.$id})`);
        });

        if (assets.length === 0) {
            throw new Error('No assets found!');
        }

        const testAsset = assets[0]; // Use first asset
        console.log(`   📦 Using: "${testAsset.name}"`);

        // STEP 2: List DB configs
        console.log('\n[2/5] Loading database configs...');
        const configs = await databaseConfigService.listConfigs();
        console.log(`   ✅ Found ${configs.length} configs:`);
        configs.forEach((c, i) => {
            console.log(`      ${i + 1}. ${c.name} (DB: ${c.databaseId})`);
        });

        if (configs.length === 0) {
            throw new Error('No database configs found!');
        }

        const testConfig = configs[0]; // Use first config
        console.log(`   🗄️ Using: "${testConfig.name}"`);

        // STEP 3: Set active config (simulates DB Wizard)
        console.log('\n[3/5] Activating database config...');
        await databaseConfigService.setActiveConfig(testConfig.id);
        console.log(`   ✅ Config activated`);

        // STEP 4: Create instance
        console.log('\n[4/5] Creating instance from template...');
        const projectName = `Test Instance ${Date.now()}`;
        console.log(`   📝 Project Name: "${projectName}"`);
        
        const projectId = await assetInstantiationService.createInstanceFromTemplate(
            testAsset.$id,
            projectName
        );

        if (!projectId) {
            throw new Error('createInstanceFromTemplate returned null!');
        }

        console.log(`   ✅ Project created: ${projectId}`);

        // STEP 5: Load project (this is where the error occurs in UI)
        console.log('\n[5/5] Loading project into ProjectManager...');
        const { ProjectManager } = await import('/src/project/ProjectManager.ts');
        const projManager = ProjectManager.getInstance();

        await projManager.loadProject(projectId);
        console.log(`   ✅ Project loaded successfully`);

        console.log('\n==========================================');
        console.log('✅ TEST PASSED: Template instantiation works!');
        console.log(`   Project ID: ${projectId}`);
        console.log('==========================================\n');

    } catch (error) {
        console.error('\n==========================================');
        console.error('❌ TEST FAILED:');
        console.error('==========================================');
        console.error(error);
        console.error('\nStack Trace:');
        console.error(error.stack);
        console.error('==========================================\n');
    }
})();

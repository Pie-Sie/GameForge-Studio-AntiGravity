import WindowDefinitionService from '../src/core/services/WindowDefinitionService.js';

async function testWindowDefinitions() {
    console.log('[TEST] Testing WindowDefinitionService.listFull()...');
    
    const service = WindowDefinitionService.getInstance();
    const projectId = 'default-project';
    
    try {
        const designs = await service.listFull(projectId);
        console.log('[SUCCESS] Loaded designs:', designs.length);
        
        if (designs.length === 0) {
            console.log('[WARNING] No designs found. Check localStorage key: gfs-window-definitions:default-project');
        } else {
            designs.forEach((d, i) => {
                console.log(`[${i + 1}] ${d.name} (displayMode: ${d.displayMode}, id: ${d.id})`);
            });
        }
    } catch (error) {
        console.error('[ERROR] Failed to load designs:', error);
    }
}

testWindowDefinitions();

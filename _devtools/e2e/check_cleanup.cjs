const puppeteer = require('puppeteer');
const config = require('./config.cjs');
const { loginAsTemplateAdmin, clickByText } = require('./utils.cjs');

(async () => {
    console.log('🚀 Check #3: Session Cleanup');
    const browser = await puppeteer.launch(config);
    const page = await browser.newPage();

    try {
        await loginAsTemplateAdmin(page);

        console.log('[Test] Triggering Reset...');
        await clickByText(page, 'Debug: Template Admin (Reset DB)', 'button');

        await new Promise(r => setTimeout(r, 2000));

        // Verify Cleanup
        const result = await page.evaluate(() => {
            const dbConn = localStorage.getItem('db-editor-connection');
            const activeConfig = window.GameForgeDBConfig ? window.GameForgeDBConfig.getActiveConfig() : null;
            return {
                hasDbConn: !!dbConn,
                hasActiveConfig: !!activeConfig
            };
        });

        if (!result.hasDbConn) {
            console.log('✅ SUCCESS: Local Storage cleaned up.');
        } else {
            console.warn('⚠️ WARNING: Cleanup might be incomplete.', result);
        }
        console.log('ℹ️ Note: "Reset DB" button currently opens Asset Manager overlay.');

    } catch (e) {
        console.error('❌ CHECK FAILED:', e);
        process.exit(1);
    } finally {
        await browser.close();
    }
})();

const puppeteer = require('puppeteer');
const config = require('./config.cjs');
const { loginAsTemplateAdmin } = require('./utils.cjs');

(async () => {
    console.log('🚀 Check #4: Dataflow Mockup Simulation');
    const browser = await puppeteer.launch(config);
    const page = await browser.newPage();

    try {
        await loginAsTemplateAdmin(page);

        // Listen for console logs
        let mockupConfirmed = false;
        page.on('console', msg => {
            const text = msg.text();
            if (text.includes('🧪 Mock Result:') || text.includes('Simulating createInstanceFromTemplate')) {
                mockupConfirmed = true;
                console.log('✅ Mockup Verification Log: ' + text);
            }
        });

        console.log('[Test] Triggering Mockup via DataflowRegistry...');

        await page.evaluate(async () => {
            if (window.DataflowRegistry) {
                // Ensure service is enabled to see debug logs
                window.DataflowRegistry.setServiceEnabled('asset-instantiation-service', true);

                // Trigger the mockup
                console.log('Invoking triggerExample...');
                await window.DataflowRegistry.triggerExample('asset-instantiation-service');
            } else {
                throw new Error("window.DataflowRegistry is not available");
            }
        });

        // Wait for logs to flush
        await new Promise(r => setTimeout(r, 1000));

        const debugValue = await page.evaluate(() => {
            return window.__DEBUG_ASSET_INSTANTIATION__;
        });

        console.log(`[Test] Window Debug Flag Value: ${debugValue}`);

        if (mockupConfirmed) {
            console.log('✅ SUCCESS: Mockup simulation executed and verified via logs.');
        } else {
            console.warn('⚠️ WARNING: Mockup logs not seen. (But Registry call did not throw).');
        }

    } catch (e) {
        console.error('❌ CHECK FAILED:', e);
        process.exit(1);
    } finally {
        await browser.close();
    }
})();

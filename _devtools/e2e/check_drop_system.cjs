
/**
 * @file check_drop_system.cjs
 * @description E2E Validation for Drop System (Manager & Editor Integration)
 * Verifies:
 * 1. DropTable creation via Service (Back-end)
 * 2. Visual confirmation in DropTableEditor would be ideal, but for now we verify data persistence.
 * 3. Rolling a drop produces expected results (Simulation).
 */

const puppeteer = require('puppeteer');
const { getBrowser, loginAsTemplateAdmin, CORE_URL } = require('./utils.cjs');

(async () => {
    console.log('🚀 Check #5: Drop System Integration');
    const browser = await getBrowser();
    const page = await browser.newPage();

    try {
        await loginAsTemplateAdmin(page); // Ensure we are logged in

        // 1. Expose Debug Header
        await page.evaluate(() => {
            window.__DEBUG_DROP_MANAGER__ = true;
        });

        // 2. Create Test Drop Table via Service
        console.log('[Test] Creating Test Drop Table via Manager...');
        const table = await page.evaluate(async () => {
            const tableId = 'e2e-drop-table-' + Date.now();
            const payload = {
                tableId: tableId,
                name: 'E2E Drop Table',
                modId: 'sys-test',
                triggerType: 'manual',
                entries: JSON.stringify([
                    { itemId: 'e2e-item-common', chance: 0.8, quantity: { min: 1, max: 5 } },
                    { itemId: 'e2e-item-rare', chance: 0.2, quantity: { min: 1, max: 1 } }
                ]),
                isActive: true
            };

            // Direct call to exposed service
            const result = await window.GameForgeDropManager.createDropTable(payload);
            return result;
        });

        if (!table || !table.tableId) {
            throw new Error('❌ Failed to create drop table');
        }
        console.log(`✅ Table Created: ${table.name} (${table.tableId})`);


        // 3. Roll Logic Verification
        console.log('[Test] Rolling Drop...');
        const dropResult = await page.evaluate(async (tid) => {
            return await window.GameForgeDropManager.rollDrop(tid);
        }, table.tableId);

        console.log('[Test] Drop Result:', JSON.stringify(dropResult, null, 2));

        if (!dropResult.success || dropResult.items.length === 0) {
            throw new Error('❌ Roll failed or empty items');
        }
        console.log('✅ Roll Successful!');

        // 4. Clean up
        console.log('[Test] Cleaning up...');
        await page.evaluate(async (tid) => {
            await window.GameForgeDropManager.deleteDropTable(tid);
        }, table.tableId);
        console.log('✅ Cleanup Complete');

        console.log('✅ PASS: Drop System Integration');

    } catch (error) {
        console.error('❌ FAIL: Drop System Integration', error);
        process.exit(1);
    } finally {
        await browser.close();
    }
})();

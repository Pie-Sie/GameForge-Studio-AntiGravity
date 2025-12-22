const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

(async () => {
    // 1. Setup
    const browser = await puppeteer.launch({
        headless: "new",
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();
    const timestamp = Date.now();
    const projectName = `ToolbarVal_${timestamp}`;

    // Enable console logging
    page.on('console', msg => console.log('BROWSER:', msg.text()));

    // Increase default timeout
    page.setDefaultTimeout(15000);

    try {
        console.log('--- START: Validate Toolbar Name Workflow ---');

        // 2. Login using Debug Button (Resets DB for clean state)
        await page.goto('http://localhost:3001', { waitUntil: 'domcontentloaded' });

        console.log('--- Clicking Debug Login ---');

        // Find the debug button
        await page.waitForFunction(() => {
            const btns = Array.from(document.querySelectorAll('button'));
            return btns.some(b => b.textContent.includes('Debug: Template Admin'));
        });

        await Promise.all([
            // Debug login might trigger reloads, but usually it awaits async ops then redirects
            // Actually, handleDebugLogin calls login() which updates AuthContext state.
            // It does NOT cause a full page navigation, it re-renders App.
            // So waitForNavigation might timeout if it's SPA transition!
            // We should wait for a distinctive element of the Main App, e.g. #toolbar
            page.evaluate(() => {
                const btns = Array.from(document.querySelectorAll('button'));
                const btn = btns.find(b => b.textContent.includes('Debug: Template Admin'));
                if (btn) btn.click();
            }),
            page.waitForSelector('#toolbar', { timeout: 30000 })
        ]);

        console.log('--- Logged In (Toolbar Visible) ---');

        // 3. Open Asset Loader (if not open) or find it
        // Note: Template Admin might auto-open it, or we rely on menu.
        // Let's force open via console if needed, OR try to find it.
        // Actually, let's look for "Asset Loader" title.

        try {
            await page.waitForSelector('h3', { timeout: 3000 });
        } catch (e) { }

        const isAssetLoaderOpen = await page.evaluate(() => {
            return document.body.innerText.includes('Asset Loader');
        });

        if (!isAssetLoaderOpen) {
            console.log('--- Opening Asset Loader Manually ---');
            // Assuming File Menu -> Asset Manager or similar exists?
            // Or just trigger via event bus for speed
            // Wait for GameForge global
            await page.waitForFunction(() => window.GameForge && window.GameForge.eventBus);
            await page.evaluate(() => {
                window.GameForge.eventBus.publish('asset:loader:open');
            });
        }

        await page.waitForSelector('div', { timeout: 5000 }); // Wait generic

        // 4. Select Asset
        console.log('--- Finding Asset ---');
        // Find "Dev Test Asset" card/button
        await page.waitForFunction(() => {
            const els = Array.from(document.querySelectorAll('div, h4, span'));
            return els.some(e => e.textContent.includes('Dev Test Asset'));
        });

        // Find the "Create Project" button for this asset
        // Simplified: Click "Create Project from Asset" if unique, or click element
        await page.evaluate(() => {
            const els = Array.from(document.querySelectorAll('div'));
            const card = els.find(e => e.textContent.includes('Dev Test Asset') && e.className.includes('card'));
            // This is tricky selector logic. 
            // Let's just click the text "Dev Test Asset" to select it?
            // In Fixed Logic, we select then click "Next" or similar?
            // No, user clicks logic: "Select" -> "Create Project".
            // Let's try to click the text.
        });

        // Click on the card first (assuming logic)
        const assetClicked = await page.evaluate(() => {
            const els = Array.from(document.querySelectorAll('h3, h4, div'));
            const target = els.find(el => el.innerText === 'Dev Test Asset');
            if (target) {
                target.click();
                return true;
            }
            return false;
        });
        if (!assetClicked) throw new Error("Could not find Dev Test Asset");

        await new Promise(r => setTimeout(r, 1000));

        // Click "Create Project from Asset" button
        // Looking for button with text "Template erstellen" or "Create Project" or "Load"
        const createClicked = await page.evaluate(() => {
            const btns = Array.from(document.querySelectorAll('button'));
            // Normalize text to find partial matches
            const btn = btns.find(b => {
                const text = b.innerText.toLowerCase();
                return text.includes('template erstellen') ||
                    text.includes('create project') ||
                    text.includes('load asset'); // Fallback
            });

            if (btn) {
                console.log('BROWSER: Clicked button:', btn.innerText);
                btn.click();
                return true;
            }
            return false;
        });
        if (!createClicked) {
            console.log('WARN: Could not find "Create Project" button, trying "Select" or direct interaction?');
            // Maybe it's already selected? 
            // Try searching for the Modal directly (maybe clicking asset opened it?)
        }

        // Handle Database Wizard if it appears (due to reset)
        try {
            console.log('--- Checking for Database Wizard ---');
            // Wait briefly for wizard to appear
            try {
                await page.waitForSelector('h2', { timeout: 3000 });
            } catch (e) { }

            const isWizard = await page.evaluate(() => document.body.innerText.includes('Connect Database') || document.body.innerText.includes('Select Database Type'));

            if (isWizard) {
                console.log('--- Database Wizard Detected: Executing Setup ---');

                // Step 1 -> 2
                console.log('Wizard: Step 1 -> Next');
                await page.evaluate(() => {
                    const btns = Array.from(document.querySelectorAll('button'));
                    const nextBtn = btns.find(b => b.innerText === 'Next');
                    if (nextBtn) nextBtn.click();
                });
                await new Promise(r => setTimeout(r, 500));

                // Step 2: Apply Preset
                console.log('Wizard: Step 2 -> Apply Preset');
                await page.evaluate(() => {
                    const btns = Array.from(document.querySelectorAll('button'));
                    const preset = btns.find(b => b.innerText.includes('Dev Appwrite 1'));
                    if (preset) preset.click();
                });
                await new Promise(r => setTimeout(r, 500));

                // Step 2 -> 3
                console.log('Wizard: Step 2 -> Next: Test');
                await page.evaluate(() => {
                    const btns = Array.from(document.querySelectorAll('button'));
                    const nextBtn = btns.find(b => b.innerText.includes('Next: Test'));
                    if (nextBtn) nextBtn.click();
                });
                await new Promise(r => setTimeout(r, 500));

                // Step 3: Run Test
                console.log('Wizard: Step 3 -> Run Test');
                await page.evaluate(() => {
                    const btns = Array.from(document.querySelectorAll('button'));
                    const testBtn = btns.find(b => b.innerText.includes('Run Connection Test'));
                    if (testBtn) {
                        console.log('BROWSER: Found Test Button, clicking...');
                        testBtn.click();
                    } else {
                        console.log('BROWSER: Test Button NOT FOUND in Step 3');
                    }
                });

                // Wait for success and auto-advance
                console.log('Wizard: Waiting for success/transition...');
                try {
                    await page.waitForFunction(() => {
                        const body = document.body.innerText;
                        return body.includes('Success!') || body.includes('Finalize Configuration') || body.includes('Error:');
                    }, { timeout: 15000 });

                    const isError = await page.evaluate(() => document.body.innerText.includes('Error:'));
                    if (isError) {
                        const errorMsg = await page.evaluate(() => document.body.innerText);
                        console.error('Wizard: Connection Test FAILED!', errorMsg.substring(0, 500));
                        throw new Error('Wizard Connection Test Failed');
                    }
                    console.log('Wizard: Test passed/skipped.');

                } catch (e) {
                    console.log('Wizard: Timeout waiting for test result. Dumping 500 chars:');
                    console.log(await page.evaluate(() => document.body.innerText.slice(0, 500)));
                    throw e;
                }

                // DatabaseWizard auto-advances to Step 4 after 1s
                // Wait for Step 4 explicitly
                await page.waitForFunction(() => document.body.innerText.includes('Finalize Configuration'), { timeout: 5000 });

                // Step 4: Save
                console.log('Wizard: Step 4 -> Save & Finish');
                await page.evaluate(() => {
                    const btns = Array.from(document.querySelectorAll('button'));
                    const saveBtn = btns.find(b => b.innerText.includes('Save & Finish'));
                    if (saveBtn) saveBtn.click();
                });

                // Wait for wizard to close / preset prompt to appear
                await new Promise(r => setTimeout(r, 1000));
            }
        } catch (e) {
            console.warn('Wizard Handling Failed or Not Needed:', e);
        }

        console.log('--- Waiting for Preset Prompt ---');
        // 5. Preset Modal
        await page.waitForSelector('input[placeholder="My Awesome Project"]', { timeout: 5000 });

        await page.type('input[placeholder="My Awesome Project"]', projectName);

        console.log(`--- Entered Name: ${projectName} ---`);

        // Click Save/Continue
        await page.evaluate(() => {
            const btns = Array.from(document.querySelectorAll('button'));
            const saveBtn = btns.find(b => b.textContent.includes('Save & Continue'));
            if (saveBtn) saveBtn.click();
        });

        console.log('--- Waiting for Project Load ---');
        // 6. Wait for Load
        // modal should close
        // We look for Toolbar Text.

        await page.waitForFunction((expectedName) => {
            const el = document.getElementById('toolbar-project-name-display');
            return el && el.innerText.trim() === expectedName;
        }, { timeout: 10000 }, projectName);

        console.log('✅ Toolbar Name Update VERIFIED!');

        // 7. Persistence Check (Reload)
        console.log('--- Validating Persistence (Reload) ---');
        await page.reload({ waitUntil: 'networkidle0' });

        await page.waitForSelector('#toolbar-project-name-display', { timeout: 10000 });

        const persistedName = await page.evaluate(() => {
            return document.getElementById('toolbar-project-name-display').innerText.trim();
        });

        if (persistedName === projectName) {
            console.log('✅ Persistence VERIFIED!');
        } else {
            console.error(`❌ Persistence FAILED. Expected "${projectName}", got "${persistedName}"`);
            process.exit(1);
        }

    } catch (e) {
        console.error('❌ TEST FAILED:', e);
        // Take screenshot
        await page.screenshot({ path: '_devtools/e2e/failure_toolbar.png' });
        process.exit(1);
    } finally {
        await browser.close();
    }
})();

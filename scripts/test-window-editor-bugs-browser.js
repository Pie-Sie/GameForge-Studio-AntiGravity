/**
 * Automated Browser Test Script - W1.3.7 Bug Verification
 * Uses Browser DevTools Console API for DOM inspection
 */

// THIS SCRIPT IS MEANT TO BE RUN IN BROWSER CONSOLE (F12)
// Paste this into DevTools Console after opening http://localhost:3000

(async function testWindowEditorBugs() {
    console.log('🧪 Starting automated Window Editor bug tests...\n');
    
    const results = [];
    
    // Helper: Wait for element
    const waitFor = (selector, timeout = 5000) => {
        return new Promise((resolve, reject) => {
            const start = Date.now();
            const check = () => {
                const el = document.querySelector(selector);
                if (el) return resolve(el);
                if (Date.now() - start > timeout) return reject(new Error(`Timeout: ${selector}`));
                setTimeout(check, 100);
            };
            check();
        });
    };

    // Helper: Sleep
    const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

    try {
        // Step 1: Switch to Windows Editor
        console.log('Step 1: Switching to Windows Editor...');
        const windowsTab = Array.from(document.querySelectorAll('button')).find(btn => btn.textContent.includes('Windows'));
        if (!windowsTab) throw new Error('Windows tab not found');
        windowsTab.click();
        await sleep(500);
        console.log('✅ Windows Editor opened\n');

        // Step 2: Open Device Dialog
        console.log('Step 2: Opening Device Dialog...');
        const plusButton = Array.from(document.querySelectorAll('button')).find(btn => btn.textContent === '+');
        if (!plusButton) throw new Error('+ button not found');
        plusButton.click();
        await sleep(500);
        console.log('✅ Device Dialog opened\n');

        // ============================================================
        // BUG 1 TEST: Device Checkbox Multi-Select
        // ============================================================
        console.log('🔍 Test 1: Device Checkbox Multi-Select Prevention...');
        
        const checkboxes = Array.from(document.querySelectorAll('input[type="checkbox"]'));
        const labels = Array.from(document.querySelectorAll('label')).filter(l => 
            ['Desktop', 'Mobile', 'Tablet', 'Custom', 'All'].some(text => l.textContent.includes(text))
        );

        console.log(`   Found ${checkboxes.length} checkboxes, ${labels.length} device labels`);

        // Find "All" checkbox (last one typically)
        const allCheckbox = checkboxes[checkboxes.length - 1];
        if (!allCheckbox) throw new Error('All checkbox not found');

        // Check "All"
        allCheckbox.click();
        await sleep(200);

        // Check if other checkboxes are disabled
        const desktopCheckbox = checkboxes[0];
        const mobileCheckbox = checkboxes[1];
        const tabletCheckbox = checkboxes[2];

        const desktopDisabled = desktopCheckbox.disabled;
        const mobileDisabled = mobileCheckbox.disabled;
        const tabletDisabled = tabletCheckbox.disabled;
        const allChecked = allCheckbox.checked;

        const bug1Passed = allChecked && desktopDisabled && mobileDisabled && tabletDisabled;
        results.push({
            bug: 'Bug 1: Multi-Select Prevention',
            passed: bug1Passed,
            details: bug1Passed 
                ? 'Desktop/Mobile/Tablet disabled when All is checked ✅' 
                : `All checked: ${allChecked}, Desktop disabled: ${desktopDisabled}, Mobile: ${mobileDisabled}, Tablet: ${tabletDisabled} ❌`
        });

        console.log(`   Result: ${bug1Passed ? '✅ PASS' : '❌ FAIL'}`);
        console.log(`   Details: ${results[0].details}\n`);

        // ============================================================
        // BUG 1.5 TEST: Portrait/Landscape Checkbox
        // ============================================================
        console.log('🔍 Test 2: Portrait/Landscape Option...');
        
        const landscapeLabel = Array.from(document.querySelectorAll('label')).find(l => 
            l.textContent.includes('Landscape') || l.textContent.includes('Querformat')
        );
        const landscapeExists = !!landscapeLabel;

        // Check if there's a Portrait option OR if Landscape checkbox can toggle
        const landscapeCheckbox = landscapeLabel ? landscapeLabel.querySelector('input[type="checkbox"]') : null;
        const canToggleOrientation = !!landscapeCheckbox;

        results.push({
            bug: 'Bug 1.5: Portrait Option',
            passed: canToggleOrientation,
            details: canToggleOrientation 
                ? 'Landscape checkbox exists (Portrait = unchecked) ✅' 
                : 'No Portrait/Landscape toggle found ❌'
        });

        console.log(`   Result: ${canToggleOrientation ? '✅ PASS' : '❌ FAIL'}`);
        console.log(`   Details: ${results[1].details}\n`);

        // Close dialog
        const cancelButton = Array.from(document.querySelectorAll('button')).find(btn => btn.textContent === 'Cancel');
        if (cancelButton) cancelButton.click();
        await sleep(500);

        // ============================================================
        // BUG 3 TEST: Tab-Stacking
        // ============================================================
        console.log('🔍 Test 3: Tab-Stacking Prevention...');
        console.log('   Creating 5 test windows...');

        // Create 5 windows
        for (let i = 0; i < 5; i++) {
            plusButton.click();
            await sleep(300);
            
            const nameInput = document.querySelector('input[type="text"]');
            if (nameInput) {
                nameInput.value = `Test Window ${i + 1}`;
                nameInput.dispatchEvent(new Event('input', { bubbles: true }));
            }
            
            const createButton = Array.from(document.querySelectorAll('button')).find(btn => btn.textContent.includes('Create Window'));
            if (createButton) createButton.click();
            await sleep(500);
        }
        console.log('   ✅ Created 5 test windows\n');

        // Check tab positions
        const tabs = Array.from(document.querySelectorAll('button[role="tab"]'));
        console.log(`   Found ${tabs.length} tabs`);

        if (tabs.length === 0) {
            throw new Error('No tabs found!');
        }

        const tabPositions = tabs.slice(0, 5).map((tab, i) => {
            const rect = tab.getBoundingClientRect();
            return { index: i, name: tab.textContent, y: rect.y, x: rect.x, width: rect.width };
        });

        console.log('   Tab positions:');
        tabPositions.forEach(pos => {
            console.log(`     Tab ${pos.index}: "${pos.name}" - Y: ${pos.y.toFixed(0)}px, X: ${pos.x.toFixed(0)}px`);
        });

        // Check if all tabs are on same Y (not stacked)
        const firstY = tabPositions[0].y;
        const yPositions = tabPositions.map(p => p.y);
        const allSameY = yPositions.every(y => Math.abs(y - firstY) < 5); // 5px tolerance

        // Check if tabs overflow horizontally (good sign)
        const tabHeader = document.querySelector('#tab-system-header') || document.querySelector('[role="tablist"]');
        const hasHorizontalScroll = tabHeader ? tabHeader.scrollWidth > tabHeader.clientWidth : false;

        const bug3Passed = allSameY;
        results.push({
            bug: 'Bug 3: Tab-Stacking Prevention',
            passed: bug3Passed,
            details: bug3Passed 
                ? `All tabs on same Y (${firstY.toFixed(0)}px). Horizontal scroll: ${hasHorizontalScroll ? 'Yes' : 'No'} ✅` 
                : `Tabs STACKED vertically! Y positions: ${yPositions.map(y => y.toFixed(0)).join(', ')}px ❌`
        });

        console.log(`   Result: ${bug3Passed ? '✅ PASS' : '❌ FAIL'}`);
        console.log(`   Details: ${results[2].details}\n`);

        // ============================================================
        // FINAL RESULTS
        // ============================================================
        console.log('\n' + '='.repeat(60));
        console.log('📊 TEST RESULTS SUMMARY');
        console.log('='.repeat(60) + '\n');

        results.forEach((result, i) => {
            const status = result.passed ? '✅ PASS' : '❌ FAIL';
            console.log(`Test ${i + 1}: ${status} - ${result.bug}`);
            console.log(`        ${result.details}\n`);
        });

        const passedCount = results.filter(r => r.passed).length;
        const totalCount = results.length;
        
        console.log('='.repeat(60));
        console.log(`FINAL SCORE: ${passedCount}/${totalCount} tests passed`);
        console.log('='.repeat(60) + '\n');

        if (passedCount === totalCount) {
            console.log('🎉 ALL TESTS PASSED!\n');
        } else {
            console.log('⚠️  BUGS DETECTED - Fixes needed!\n');
            console.log('Failed tests:');
            results.filter(r => !r.passed).forEach(r => {
                console.log(`  - ${r.bug}`);
            });
        }

        return results;

    } catch (error) {
        console.error('❌ Test failed with error:', error);
        return [];
    }
})();

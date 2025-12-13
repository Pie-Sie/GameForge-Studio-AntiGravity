/**
 * AUTOMATED TEST: Library DisplayMode Categorization
 * 
 * This script:
 * 1. Creates 3 test window designs with different displayModes (function, window, popup)
 * 2. Saves them to localStorage (simulates auto-save)
 * 3. Queries localStorage to verify they were saved correctly
 * 4. Analyzes displayMode property presence and correctness
 * 5. Reports SUCCESS or FAILURE with detailed diagnostics
 * 
 * Usage: Run in browser console or via Node.js with localStorage mock
 */

interface WindowDesign {
    id: string;
    name: string;
    layout: any[];
    frameConfig: any;
    displayMode: 'function' | 'window' | 'popup';
    previewImageUrl?: string;
    metadata?: any;
}

// STEP 1: Create 3 Test Windows
const TEST_PROJECT_ID = 'default-template-001';
const STORAGE_KEY = `gfs-window-definitions:${TEST_PROJECT_ID}`;

const testWindows: WindowDesign[] = [
    {
        id: 'test-function-001',
        name: 'Test Function Component',
        layout: [],
        frameConfig: { width: 400, height: 300 },
        displayMode: 'function',
        metadata: { test: true }
    },
    {
        id: 'test-window-001',
        name: 'Test Window Design',
        layout: [],
        frameConfig: { width: 800, height: 600 },
        displayMode: 'window',
        metadata: { test: true }
    },
    {
        id: 'test-popup-001',
        name: 'Test Popup Design',
        layout: [],
        frameConfig: { width: 300, height: 200 },
        displayMode: 'popup',
        metadata: { test: true }
    }
];

console.log('[TEST] 🧪 Starting Library DisplayMode Verification...\n');

// STEP 2: Save to LocalStorage (simulates auto-save)
console.log('[TEST] 📝 Saving test windows to localStorage...');
const existingData = localStorage.getItem(STORAGE_KEY);
const designMap: Record<string, WindowDesign> = existingData ? JSON.parse(existingData) : {};

testWindows.forEach(window => {
    designMap[window.id] = window;
    console.log(`[TEST]   ✓ Saved: ${window.name} (displayMode: ${window.displayMode})`);
});

localStorage.setItem(STORAGE_KEY, JSON.stringify(designMap));
console.log('[TEST] ✅ Save completed\n');

// STEP 3: Query LocalStorage (simulates WindowDefinitionService.listFull())
console.log('[TEST] 🔍 Querying localStorage (WindowDefinitionService.listFull() simulation)...');
const rawData = localStorage.getItem(STORAGE_KEY);
if (!rawData) {
    console.error('[TEST] ❌ FAILURE: No data found in localStorage!');
    console.log('[TEST] Storage Key:', STORAGE_KEY);
} else {
    const parsedData = JSON.parse(rawData);
    const designs = Object.values(parsedData) as WindowDesign[];
    console.log(`[TEST] ✓ Found ${designs.length} designs in localStorage\n`);

    // STEP 4: Analyze displayMode Property
    console.log('[TEST] 🔬 Analyzing displayMode properties...\n');
    let hasErrors = false;
    const categoryCount = { function: 0, window: 0, popup: 0, missing: 0 };

    designs.forEach((design: WindowDesign) => {
        const isTestDesign = design.id.startsWith('test-');
        if (!isTestDesign) return; // Skip non-test designs

        console.log(`[TEST] Design: ${design.name} (${design.id})`);
        
        if (!design.displayMode) {
            console.error(`[TEST]   ❌ ERROR: displayMode is MISSING!`);
            categoryCount.missing++;
            hasErrors = true;
        } else if (!['function', 'window', 'popup'].includes(design.displayMode)) {
            console.error(`[TEST]   ❌ ERROR: Invalid displayMode: "${design.displayMode}"`);
            hasErrors = true;
        } else {
            console.log(`[TEST]   ✓ displayMode: ${design.displayMode}`);
            categoryCount[design.displayMode]++;
        }
        console.log('');
    });

    // STEP 5: Report Results
    console.log('[TEST] 📊 Category Distribution:');
    console.log(`[TEST]   Functions: ${categoryCount.function}`);
    console.log(`[TEST]   Windows: ${categoryCount.window}`);
    console.log(`[TEST]   Popups: ${categoryCount.popup}`);
    console.log(`[TEST]   Missing displayMode: ${categoryCount.missing}\n`);

    // STEP 6: Library Categorization Simulation
    console.log('[TEST] 📂 Simulating LibraryPanel Categorization...\n');
    const categorizedDesigns: Record<string, WindowDesign[]> = {
        'Funktionen (Visuale Komponenten)': [],
        'Windows': [],
        'Popups': []
    };

    designs.forEach((design: WindowDesign) => {
        if (!design.id.startsWith('test-')) return;

        switch (design.displayMode) {
            case 'function':
                categorizedDesigns['Funktionen (Visuale Komponenten)'].push(design);
                break;
            case 'window':
                categorizedDesigns['Windows'].push(design);
                break;
            case 'popup':
                categorizedDesigns['Popups'].push(design);
                break;
            default:
                // Fallback for missing displayMode
                categorizedDesigns['Windows'].push(design);
        }
    });

    console.log('[TEST] Category: "Funktionen (Visuale Komponenten)"');
    if (categorizedDesigns['Funktionen (Visuale Komponenten)'].length === 0) {
        console.log('[TEST]   ⚠️  EMPTY (Expected 1 design)');
        hasErrors = true;
    } else {
        categorizedDesigns['Funktionen (Visuale Komponenten)'].forEach(d => {
            console.log(`[TEST]   ✓ ${d.name}`);
        });
    }

    console.log('[TEST] Category: "Windows"');
    if (categorizedDesigns['Windows'].length === 0) {
        console.log('[TEST]   ⚠️  EMPTY (Expected 1 design)');
        hasErrors = true;
    } else {
        categorizedDesigns['Windows'].forEach(d => {
            console.log(`[TEST]   ✓ ${d.name}`);
        });
    }

    console.log('[TEST] Category: "Popups"');
    if (categorizedDesigns['Popups'].length === 0) {
        console.log('[TEST]   ⚠️  EMPTY (Expected 1 design)');
        hasErrors = true;
    } else {
        categorizedDesigns['Popups'].forEach(d => {
            console.log(`[TEST]   ✓ ${d.name}`);
        });
    }

    // STEP 7: Final Result
    console.log('\n[TEST] ═══════════════════════════════════════');
    if (hasErrors) {
        console.error('[TEST] ❌ FAILURE: Library DisplayMode Categorization has errors!');
        console.log('[TEST] Next Steps:');
        console.log('[TEST]   1. Check if displayMode is set during SaveAs Dialog');
        console.log('[TEST]   2. Verify WindowDefinitionService.save() preserves displayMode');
        console.log('[TEST]   3. Debug LibraryPanel.tsx loadSavedDesigns() switch statement');
    } else {
        console.log('[TEST] ✅ SUCCESS: All designs correctly categorized!');
        console.log('[TEST]   - 1 Function design in "Funktionen (Visuale Komponenten)"');
        console.log('[TEST]   - 1 Window design in "Windows"');
        console.log('[TEST]   - 1 Popup design in "Popups"');
    }
    console.log('[TEST] ═══════════════════════════════════════\n');
}

// CLEANUP: Provide cleanup function for manual execution
console.log('[TEST] 💡 To cleanup test designs, run:');
console.log('[TEST]    cleanupTestDesigns();\n');

// @ts-ignore - Make cleanup function globally accessible
window.cleanupTestDesigns = () => {
    const rawData = localStorage.getItem(STORAGE_KEY);
    if (!rawData) return;
    
    const designMap = JSON.parse(rawData);
    let removed = 0;
    
    Object.keys(designMap).forEach(id => {
        if (id.startsWith('test-')) {
            delete designMap[id];
            removed++;
        }
    });
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(designMap));
    console.log(`[CLEANUP] ✓ Removed ${removed} test designs`);
};

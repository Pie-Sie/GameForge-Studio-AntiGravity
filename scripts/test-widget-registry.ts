/**
 * SELF-TEST: Widget Registry Verification
 * 
 * Prüft ob die migrierten Widgets korrekt in der WidgetRegistry registriert sind
 */

import { WidgetRegistry } from '../src/core/services/WidgetRegistry';

// Import migrated widgets (should auto-register)
import '../src/core/ui/widgets/DisplayNodeValueWidget';
import '../src/core/ui/widgets/ProgressBarWidget';
import '../src/core/ui/widgets/PercentageDisplayWidget';

console.log('🧪 WIDGET REGISTRY SELF-TEST\n');
console.log('=' .repeat(80) + '\n');

// Test 1: Check if widgets are registered
const expectedWidgets = ['display-node-value', 'progress-bar', 'percentage-display'];
let passCount = 0;
let failCount = 0;

console.log('TEST 1: Widget Registration');
console.log('-'.repeat(80));

for (const widgetId of expectedWidgets) {
    const hasWidget = WidgetRegistry.has(widgetId);
    const component = WidgetRegistry.get(widgetId);
    const manifest = WidgetRegistry.getManifest(widgetId);
    
    if (hasWidget && component && manifest) {
        console.log(`✅ ${widgetId}:`);
        console.log(`   - Component: ${component.name}`);
        console.log(`   - Manifest Name: ${manifest.name}`);
        console.log(`   - Category: ${manifest.category}`);
        console.log(`   - Properties: ${manifest.properties.length}`);
        passCount++;
    } else {
        console.log(`❌ ${widgetId}:`);
        console.log(`   - Has Widget: ${hasWidget}`);
        console.log(`   - Component: ${component ? 'Found' : 'Missing'}`);
        console.log(`   - Manifest: ${manifest ? 'Found' : 'Missing'}`);
        failCount++;
    }
    console.log();
}

// Test 2: Check all registered widgets
console.log('TEST 2: All Registered Widgets');
console.log('-'.repeat(80));

const allWidgets = WidgetRegistry.getAll();
console.log(`Total registered widgets: ${allWidgets.length}\n`);

allWidgets.forEach(entry => {
    console.log(`- ${entry.manifest.id}: ${entry.manifest.name} (${entry.manifest.category})`);
});

// Summary
console.log('\n' + '='.repeat(80));
console.log('\n📊 TEST SUMMARY\n');
console.log(`   ✅ Passed: ${passCount}`);
console.log(`   ❌ Failed: ${failCount}`);
console.log(`   📁 Total:  ${expectedWidgets.length}`);

if (failCount === 0) {
    console.log('\n🎉 ALL TESTS PASSED!\n');
    process.exit(0);
} else {
    console.log('\n⚠️  SOME TESTS FAILED\n');
    process.exit(1);
}

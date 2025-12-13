/**
 * Check Widget Rendering
 * Diagnostic script to verify percentage-display widget setup
 */

import { WidgetRegistry } from '../src/core/services/WidgetRegistry';
import WidgetManifestService from '../src/core/services/WidgetManifestService';

console.log('\n=== WIDGET RENDERING DIAGNOSTIC ===\n');

// 1. Check WidgetRegistry
console.log('1. WidgetRegistry:');
console.log('   - percentage-display registered:', WidgetRegistry.has('percentage-display'));
console.log('   - Component type:', typeof WidgetRegistry.get('percentage-display'));
console.log('   - All registered widgets:', WidgetRegistry.getAll().map(w => w.manifest.id));

// 2. Check WidgetManifestService
console.log('\n2. Widget Manifest Service:');
const manifest = WidgetManifestService.getInstance().getManifest();
const percentageWidget = manifest.widgets.find(w => w.id === 'percentage-display');
console.log('   - percentage-display in manifest:', !!percentageWidget);
if (percentageWidget) {
    console.log('   - Name:', percentageWidget.name);
    console.log('   - Category:', percentageWidget.category);
    console.log('   - Properties count:', percentageWidget.properties?.length || 0);
    console.log('   - First 3 properties:', percentageWidget.properties?.slice(0, 3).map(p => p.name));
    console.log('   - Style groups:', Object.keys(percentageWidget.styles || {}));
}

// 3. Check database widget
console.log('\n3. Database Widget (if needed):');
console.log('   Widget definition:', JSON.stringify({
    id: percentageWidget?.id,
    name: percentageWidget?.name,
    category: percentageWidget?.category,
    hasProperties: !!(percentageWidget?.properties && percentageWidget.properties.length > 0),
    hasStyles: !!(percentageWidget?.styles && Object.keys(percentageWidget.styles).length > 0)
}, null, 2));

console.log('\n=== END DIAGNOSTIC ===\n');

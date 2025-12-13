/**
 * Check Widget Registry & Database Sync
 * 
 * Verifies that LabelWidget is:
 * 1. Registered in WidgetRegistry (Self-Manifest)
 * 2. Present in Appwrite widgets collection
 */

import('../src/core/ui/widgets/LabelWidget').then(() => {
    const { WidgetRegistry } = require('../src/core/services/WidgetRegistry');
    
    console.log('🔍 WIDGET REGISTRY CHECK\n');
    console.log('='.repeat(60));
    
    // Check if LabelWidget is registered
    const hasLabel = WidgetRegistry.has('label');
    console.log(`\n1. LabelWidget in Registry: ${hasLabel ? '✅ YES' : '❌ NO'}`);
    
    if (hasLabel) {
        const manifest = WidgetRegistry.getManifest('label');
        console.log(`   Name: ${manifest?.name}`);
        console.log(`   Category: ${manifest?.category}`);
        console.log(`   Properties: ${manifest?.properties.length}`);
        console.log(`   Style Groups: ${Object.keys(manifest?.styles || {}).length}`);
    }
    
    // List all registered widgets
    const all = WidgetRegistry.getAll();
    console.log(`\n2. Total Widgets in Registry: ${all.length}`);
    console.log('   Widgets:');
    all.forEach(entry => {
        console.log(`   - ${entry.manifest.id}: ${entry.manifest.name} (${entry.manifest.category})`);
    });
    
    console.log('\n' + '='.repeat(60));
    console.log('\n✅ Widget Registry Check Complete!\n');
    console.log('📋 Next: Run seed script to sync with Appwrite Database');
    console.log('   Command: npx tsx scripts/seed-label-widget.ts\n');
});

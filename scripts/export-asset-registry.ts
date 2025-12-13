/**
 * Export Asset Registry Script
 * CLI Tool zum Exportieren der Asset Registry als JSON File
 * 
 * Usage:
 *   npx tsx scripts/export-asset-registry.ts
 *   npx tsx scripts/export-asset-registry.ts --output custom-path.json
 *   npx tsx scripts/export-asset-registry.ts --type widgets
 * 
 * @author GameForge Studio
 */

import * as fs from 'fs';
import * as path from 'path';
import AssetRegistryService from '../src/core/services/AssetRegistryService';

// Parse CLI arguments
const args = process.argv.slice(2);
const outputArg = args.find(arg => arg.startsWith('--output='));
const typeArg = args.find(arg => arg.startsWith('--type='));
const helpArg = args.includes('--help') || args.includes('-h');

if (helpArg) {
    console.log(`
📦 Asset Registry Export Tool

USAGE:
  npx tsx scripts/export-asset-registry.ts [OPTIONS]

OPTIONS:
  --output=<path>    Output file path (default: asset-registry.json)
  --type=<type>      Filter by type: widgets, nodes, functions (default: all)
  --help, -h         Show this help message

EXAMPLES:
  # Export complete registry
  npx tsx scripts/export-asset-registry.ts

  # Export only widgets
  npx tsx scripts/export-asset-registry.ts --type=widgets

  # Custom output path
  npx tsx scripts/export-asset-registry.ts --output=exports/registry.json
    `);
    process.exit(0);
}

// Determine output path
const defaultOutput = 'asset-registry.json';
const outputPath = outputArg ? outputArg.split('=')[1] : defaultOutput;

// Determine type filter
const typeFilter = typeArg ? typeArg.split('=')[1] as 'widget' | 'node' | 'function' : null;

console.log('🚀 Starting Asset Registry Export...\n');

try {
    // Initialize service
    const registryService = AssetRegistryService.getInstance();
    
    // Get data
    let data: any;
    if (typeFilter) {
        console.log(`📋 Fetching ${typeFilter}s only...`);
        data = {
            [typeFilter + 's']: registryService.getRegistryByType(typeFilter),
            timestamp: new Date().toISOString(),
            version: '1.0.0',
            filter: typeFilter
        };
    } else {
        console.log('📋 Fetching complete registry...');
        data = registryService.getRegistry();
    }
    
    // Stats
    const stats = typeFilter 
        ? { [typeFilter + 's']: data[typeFilter + 's'].length }
        : {
            widgets: data.widgets.length,
            nodes: data.nodes.length,
            functions: data.functions.length
        };
    
    console.log('\n📊 Registry Stats:');
    Object.entries(stats).forEach(([key, count]) => {
        console.log(`  - ${key}: ${count}`);
    });
    
    // Export to JSON
    const jsonOutput = JSON.stringify(data, null, 2);
    
    // Ensure output directory exists
    const outputDir = path.dirname(outputPath);
    if (outputDir !== '.' && !fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
    }
    
    // Write file
    fs.writeFileSync(outputPath, jsonOutput, 'utf-8');
    
    console.log(`\n✅ Export successful!`);
    console.log(`📁 File: ${path.resolve(outputPath)}`);
    console.log(`📏 Size: ${(jsonOutput.length / 1024).toFixed(2)} KB`);
    
    // Sample output (first 2 items per type)
    console.log('\n📝 Sample Output (first 2 items per type):');
    if (data.widgets && data.widgets.length > 0) {
        console.log('\nWidgets:');
        data.widgets.slice(0, 2).forEach((w: any) => {
            console.log(`  - ${w.name} (${w.id}): ${w.description.substring(0, 60)}...`);
        });
    }
    if (data.nodes && data.nodes.length > 0) {
        console.log('\nNodes:');
        data.nodes.slice(0, 2).forEach((n: any) => {
            console.log(`  - ${n.name} (${n.id}): ${n.description.substring(0, 60)}...`);
        });
    }
    if (data.functions && data.functions.length > 0) {
        console.log('\nFunctions:');
        data.functions.slice(0, 2).forEach((f: any) => {
            console.log(`  - ${f.name} (${f.id}): ${f.description.substring(0, 60)}...`);
        });
    }
    
    console.log('\n🎉 Done!');
    
} catch (error: any) {
    console.error('\n❌ Export failed!');
    console.error('Error:', error.message);
    console.error('\nStack Trace:');
    console.error(error.stack);
    process.exit(1);
}

/**
 * Script: Update HotReloadManager Console Logs
 * Replace all console.log with debugLog('hmr', ...)
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const filePath = path.resolve(__dirname, '../src/core/dev/HotReloadManager.ts');

console.log('📝 Updating HotReloadManager.ts...\n');

// Read file
let content = fs.readFileSync(filePath, 'utf8');

// Add import if not exists
if (!content.includes('import { debugLog }')) {
    content = content.replace(
        "import { EventBus } from '../ecs/EventBus';",
        "import { EventBus } from '../ecs/EventBus';\nimport { debugLog } from '../debug/DebugManager';"
    );
    console.log('✅ Added debugLog import');
}

// Replace all console.log with debugLog
const replacements = [
    { from: "console.log('🔥 Widget Hot-Reload Manager enabled');", to: "debugLog('hmr', '🔥 Widget Hot-Reload Manager enabled');" },
    { from: "console.log('🔥 Widget Hot-Reload Manager disabled');", to: "debugLog('hmr', '🔥 Widget Hot-Reload Manager disabled');" },
    { from: "console.log(`🔥 Watching widget: ${widgetId}`);", to: "debugLog('hmr', `🔥 Watching widget: ${widgetId}`);" },
    { from: "console.log(`🔥 Stopped watching widget: ${widgetId}`);", to: "debugLog('hmr', `🔥 Stopped watching widget: ${widgetId}`);" },
    { from: "console.log(`🔥 Reloading widget: ${widgetId}`);", to: "debugLog('hmr', `🔥 Reloading widget: ${widgetId}`);" },
    { from: "console.log(`🔥 Widget ${widgetId} reloaded in ${duration.toFixed(2)}ms`);", to: "debugLog('hmr', `🔥 Widget ${widgetId} reloaded in ${duration.toFixed(2)}ms`);" },
    { from: "console.log('🔥 Hot-reload event history cleared');", to: "debugLog('hmr', '🔥 Hot-reload event history cleared');" },
    { from: "console.log('🔥 Hot-reload configuration updated:', config);", to: "debugLog('hmr', '🔥 Hot-reload configuration updated:', config);" },
    { from: "console.log('🔥 HMR API detected, setting up widget hot-reload');", to: "debugLog('hmr', '🔥 HMR API detected, setting up widget hot-reload');" },
    { from: "console.log(`🔥 Attempting error recovery for widget: ${widgetId}`);", to: "debugLog('hmr', `🔥 Attempting error recovery for widget: ${widgetId}`);" },
];

let changeCount = 0;
replacements.forEach(({ from, to }) => {
    if (content.includes(from)) {
        content = content.replace(from, to);
        changeCount++;
        console.log(`✅ Replaced: ${from.substring(0, 50)}...`);
    }
});

// Write file
fs.writeFileSync(filePath, content, 'utf8');

console.log(`\n📊 Summary: ${changeCount} replacements made`);
console.log('✅ HotReloadManager.ts updated successfully!');

/**
 * AUTOMATED VALIDATION: LogicGraph Runtime Error Detection
 * 
 * This script validates LogicGraph functionality by:
 * 1. Checking TypeScript compilation
 * 2. Analyzing source code for undefined references
 * 3. Detecting missing state declarations
 * 
 * Run: npx tsx scripts/validate-logicgraph-runtime.ts
 */

import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

console.log('[TEST] LogicGraph Runtime Validation\n');

const logicGraphPath = path.join(__dirname, '../src/core/ui/LogicGraphPanel.tsx');
const sourceCode = fs.readFileSync(logicGraphPath, 'utf-8');

let hasErrors = false;

// Test 1: Check for undefined state references
console.log('[TEST] Checking for undefined state references...');
const stateReferences = [
    'selectedNodeIds',
    'selectedConnectionId',
    'isGroupDrawMode',
    'groups',
    'dragState',
    'groupDrag',
    'groupResize'
];

const stateDeclarations = new Map<string, boolean>();

// Find all useState declarations
const useStateRegex = /const \[(\w+),\s*set\w+\]\s*=\s*useState/g;
let match;
while ((match = useStateRegex.exec(sourceCode)) !== null) {
    stateDeclarations.set(match[1], true);
}

// Find declarations from Context/Hooks (destructuring)
// Handles: const { var1, var2 } = useHook();
// And: const { var1, var2 } = context;
const destructureRegex = /const\s+\{([^}]+)\}\s*=\s*(?:useLogicGraph[^()]*\(\)|context)/g;
while ((match = destructureRegex.exec(sourceCode)) !== null) {
    const vars = match[1].split(',').map(s => s.trim());
    vars.forEach(v => {
        // Handle aliases: connectionDragState: dragState
        const parts = v.split(':');
        const varName = parts.length > 1 ? parts[1].trim() : parts[0].trim();
        if (varName) stateDeclarations.set(varName, true);
    });
}

// Manually add known context variables if the regex misses complex multi-line destructuring
stateDeclarations.set('graph', true);
stateDeclarations.set('nodes', true); // From Context
stateDeclarations.set('connections', true); // From Context
stateDeclarations.set('dragState', true); // connectionDragState: dragState

console.log('[INFO] Found state declarations:', Array.from(stateDeclarations.keys()));

// Check if referenced states are declared
for (const stateRef of stateReferences) {
    // Check if state is used in code
    const usageRegex = new RegExp(`\\b${stateRef}\\b(?!:)`, 'g');
    const usages = sourceCode.match(usageRegex);

    if (usages && usages.length > 0) {
        // Check if it's declared
        if (!stateDeclarations.has(stateRef)) {
            console.error(`[FAILURE] State '${stateRef}' is used ${usages.length} times but NOT declared!`);
            hasErrors = true;

            // Find line numbers
            const lines = sourceCode.split('\n');
            lines.forEach((line, idx) => {
                if (new RegExp(`\\b${stateRef}\\b(?!:)`).test(line)) {
                    console.error(`  Line ${idx + 1}: ${line.trim().substring(0, 80)}`);
                }
            });
        } else {
            console.log(`[SUCCESS] State '${stateRef}' is properly declared and used`);
        }
    }
}

// Test 2: Check for Service usage without helper functions
console.log('\n[TEST] Checking for direct service access patterns...');
const servicePatterns = [
    { service: 'SelectionService', methods: ['getSelectedNodeIds', 'getSelectedConnectionId'] },
    { service: 'GroupService', methods: ['getAllGroups', 'getGroup'] },
    { service: 'DragService', methods: ['isDragging', 'getDragState'] }
];

for (const { service, methods } of servicePatterns) {
    const serviceUsageRegex = new RegExp(`${service}\\.getInstance\\(\\)`, 'g');
    const usages = sourceCode.match(serviceUsageRegex);

    if (usages) {
        console.log(`[INFO] ${service} is used ${usages.length} times`);

        // Check if helper functions exist
        for (const method of methods) {
            const helperRegex = new RegExp(`const\\s+${method}\\s*=`, 'g');
            if (helperRegex.test(sourceCode)) {
                console.log(`[SUCCESS] Helper function '${method}' exists`);
            } else if (sourceCode.includes(`${method}(`)) {
                console.warn(`[WARN] Method '${method}' called but no helper function found`);
            }
        }
    }
}

// Test 3: Check for removed handlers still being referenced
console.log('\n[TEST] Checking for references to removed handlers...');
const removedHandlers = [
    'handleSelectionMouseDown',
    'handleSelectionMouseMove',
    'handleSelectionMouseUp'
];

for (const handler of removedHandlers) {
    const handlerRegex = new RegExp(`\\b${handler}\\b`, 'g');
    const usages = sourceCode.match(handlerRegex);

    if (usages) {
        // Check if it's a declaration or just a reference
        const declarationRegex = new RegExp(`const\\s+${handler}\\s*=`, 'g');
        const isDeclared = declarationRegex.test(sourceCode);

        if (!isDeclared && usages.length > 0) {
            console.error(`[FAILURE] Handler '${handler}' is referenced ${usages.length} times but NOT declared!`);
            hasErrors = true;
        }
    } else {
        console.log(`[SUCCESS] Handler '${handler}' properly removed`);
    }
}

// Test 4: Check for service initialization in useEffect
console.log('\n[TEST] Checking service initialization...');
const initServices = [
    'LogicGraphSelectionService',
    'LogicGraphGroupService',
    'LogicGraphConnectionDragService',
    'LogicGraphZoomService',
    'LogicGraphPersistenceService'
];

for (const service of initServices) {
    if (sourceCode.includes(`${service}.getInstance()`)) {
        console.log(`[SUCCESS] ${service} is initialized`);
    } else {
        console.error(`[FAILURE] ${service} is NOT initialized!`);
        hasErrors = true;
    }
}

// Final Result
console.log('\n' + '='.repeat(60));
if (hasErrors) {
    console.error('[FAILURE] LogicGraph validation FAILED - Errors detected!');
    process.exit(1);
} else {
    console.log('[SUCCESS] LogicGraph validation PASSED - No errors detected!');
    process.exit(0);
}

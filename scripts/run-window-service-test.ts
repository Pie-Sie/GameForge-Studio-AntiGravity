/**
 * Direct test runner for WindowDefinitionService system test
 * Bypasses UI and runs test directly via testRegistry
 */

import { testRegistry } from '../src/core/dev/tests';
import { TestLogger } from '../src/core/dev/TestLogger';
import { World } from '../src/core/ecs/World';
import { EntityManager } from '../src/core/ecs/EntityManager';
import { ComponentManager } from '../src/core/ecs/ComponentManager';
import { SystemManager } from '../src/core/ecs/SystemManager';

async function runTest() {
    console.log('=== Running WindowDefinitionService System Test ===\n');
    
    // Mock localStorage for Node.js environment
    if (typeof localStorage === 'undefined') {
        const storage: Record<string, string> = {};
        (global as any).localStorage = {
            getItem: (key: string) => storage[key] || null,
            setItem: (key: string, value: string) => { storage[key] = value; },
            removeItem: (key: string) => { delete storage[key]; },
            clear: () => { Object.keys(storage).forEach(k => delete storage[k]); }
        };
        console.log('✅ localStorage mock installed for Node.js\n');
    }
    
    // Setup minimal world instance for test dependencies
    const entityManager = EntityManager.getInstance();
    const componentManager = new ComponentManager();
    const systemManager = new SystemManager(entityManager, componentManager);
    const world = new World(entityManager, componentManager, systemManager);
    
    const logger = new TestLogger();
    const testFn = testRegistry['w1.3.7-window-popup-storage-systemtest'];
    
    if (!testFn) {
        console.error('❌ Test not found in registry: w1.3.7-window-popup-storage-systemtest');
        process.exit(1);
    }
    
    try {
        await testFn(logger, { world });
        const logOutput = logger.getLog();
        
        // Strip ANSI color codes for clean terminal output
        const cleanLog = logOutput.replace(/\x1b\[[0-9;]*m/g, '');
        console.log(cleanLog);
        
        if (cleanLog.includes('[ERROR]')) {
            console.error('\n❌ Test FAILED with errors');
            process.exit(1);
        } else {
            console.log('\n✅ Test PASSED successfully');
            process.exit(0);
        }
    } catch (error) {
        console.error('❌ Test execution threw exception:', error);
        process.exit(1);
    }
}

runTest();

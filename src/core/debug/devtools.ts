/**
 * DevTools Integration for EventBus Debugging
 * Exposes EventBus Logger to browser development tools
 */

import { EventBus } from '../ecs/EventBus';
import { NodeExecutionMonitor } from './NodeExecutionMonitor';
import { ExecutionFlowTracker } from './ExecutionFlowTracker';
import { debugManager } from './DebugManager';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

declare global {
    interface Window {
        __GAMEFORGE_EVENTBUS__: {
            getInstance: () => EventBus;
            enableLogging: () => void;
            disableLogging: () => void;
            isEnabled: () => boolean;
            getEvents: () => any[];
            getStats: () => any;
            clearHistory: () => void;
            exportHistory: () => string;
            subscribe: (event: string, callback: Function) => void;
            publish: (event: string, ...args: any[]) => void;
        };
    }
}

// Dataflow Debug Trigger Callback (Module-Level)
DataflowServiceRegistry.registerTriggerCallback('devtools', () => {
    console.log('[DevTools] 🎯 TRIGGERED - Status:', {
        eventBusRegistered: typeof window !== 'undefined' && !!window.__GAMEFORGE_EVENTBUS__,
        debugManagerAvailable: !!debugManager,
        nodeEnv: process.env.NODE_ENV
    });
});

/**
 * Register EventBus DevTools interface
 */
export const registerEventBusDevTools = (): void => {
    if (typeof window === 'undefined') return;

    const eventBus = EventBus.getInstance();
    const logger = eventBus.getLogger();

    // Expose EventBus to DevTools
    window.__GAMEFORGE_EVENTBUS__ = {
        getInstance: () => eventBus,
        enableLogging: () => {
            eventBus.enableLogging();
            console.log('🔧 EventBus Logging enabled. Use window.__GAMEFORGE_EVENTBUS__ for debugging.');
        },
        disableLogging: () => {
            eventBus.disableLogging();
            console.log('🔧 EventBus Logging disabled.');
        },
        isEnabled: () => eventBus.isLoggingEnabled(),
        getEvents: () => logger.getEventHistory(),
        getStats: () => logger.getStats(),
        clearHistory: () => {
            logger.clearHistory();
            console.log('🔧 EventBus history cleared.');
        },
        exportHistory: () => {
            const data = logger.exportHistory();
            console.log('🔧 EventBus history exported:', data);
            return data;
        },
        subscribe: (event: string, callback: (...args: any[]) => void) => {
            eventBus.subscribe(event, callback);
            console.log(`🔗 Subscribed to "${event}"`);
        },
        publish: (event: string, ...args: any[]) => {
            eventBus.publish(event, ...args);
            console.log(`📡 Published "${event}"`, args);
        }
    };

    // FIX: DEAKTIVIERT - Console Spam entfernen
    // console.log(`
// 🎯 GameForge EventBus DevTools registered!
//
// Available commands:
// - window.__GAMEFORGE_EVENTBUS__.enableLogging()   // Enable event tracking
// - window.__GAMEFORGE_EVENTBUS__.disableLogging()  // Disable event tracking  
// - window.__GAMEFORGE_EVENTBUS__.getEvents()       // Get event history
// - window.__GAMEFORGE_EVENTBUS__.getStats()        // Get performance stats
// - window.__GAMEFORGE_EVENTBUS__.clearHistory()    // Clear event history
// - window.__GAMEFORGE_EVENTBUS__.exportHistory()   // Export events as JSON
//
// Test Widget-Node Communication:
// - window.__GAMEFORGE_EVENTBUS__.subscribe('node:value:test', console.log)
// - window.__GAMEFORGE_EVENTBUS__.publish('node:increment:test', { value: 1 })
//     `);
};

/**
 * Initialize Node Debugging DevTools
 */
const initNodeDebugging = (): void => {
    if (typeof window === 'undefined') return;
    
    // Initialize node execution monitor
    const nodeMonitor = NodeExecutionMonitor.getInstance();
    const flowTracker = ExecutionFlowTracker.getInstance();
    
    // Enable in development mode
    if (process.env.NODE_ENV === 'development') {
        nodeMonitor.enable();
        flowTracker.enable();
        
        // FIX: DEAKTIVIERT - Console Spam entfernen
        // if (debugManager.isEnabled('nodes')) {
        //     console.log('🔍 Node execution monitoring enabled');
        // }
        // if (debugManager.isEnabled('executionFlow')) {
        //     console.log('📊 Execution flow tracking enabled');
        // }
    }
};

/**
 * Initialize EventBus DevTools on application startup
 */
export const initEventBusDevTools = (): void => {
    // Register DevTools interface
    registerEventBusDevTools();
    
    // Initialize node debugging
    initNodeDebugging();

    // Auto-enable logging in development mode
    if (process.env.NODE_ENV === 'development') {
        const eventBus = EventBus.getInstance();
        eventBus.enableLogging();
        
        // FIX: DEAKTIVIERT - Console Spam entfernen
        // console.log('🔧 EventBus Logging auto-enabled in development mode');
        // console.log('🛠️ GameForge DevTools initialized:');
        // console.log('   🚌 EventBus: window.__GAMEFORGE_EVENTBUS__');
        // console.log('   🔍 Node Debug: window.__GAMEFORGE_NODE_DEBUG__');
        // console.log('   📊 Flow Debug: window.__GAMEFORGE_FLOW_DEBUG__');
        // console.log('   🔥 Hot Reload: window.__GAMEFORGE_HOT_RELOAD__');
        // console.log('   🛠️  Debug Manager: window.__DEBUG__');
        // console.log('');
        // console.log('💡 Control debug output: window.__DEBUG__.help()');
    }
};

/**
 * Utility function to demonstrate EventBus usage in DevTools
 */
export const demoEventBusPattern = (): void => {
    const eventBus = EventBus.getInstance();
    
    console.group('🎯 EventBus Pattern Demo');
    
    // Enable logging for demo
    eventBus.enableLogging();
    
    // Demo Counter Pattern
    console.log('1. Setting up Counter Node simulation...');
    
    let counterValue = 0;
    const nodeId = 'demo-counter-node';
    
    // Simulate CounterNode value subscriber
    eventBus.subscribe(`node:value:${nodeId}`, (payload: { value: number; nodeId: string }) => {
        console.log(`📊 Counter updated: ${payload.value}`);
        counterValue = payload.value;
    });
    
    // Simulate CounterNode action subscribers
    eventBus.subscribe(`node:increment:${nodeId}`, () => {
        counterValue++;
        eventBus.publish(`node:value:${nodeId}`, { value: counterValue, nodeId });
    });
    
    eventBus.subscribe(`node:decrement:${nodeId}`, () => {
        counterValue--;
        eventBus.publish(`node:value:${nodeId}`, { value: counterValue, nodeId });
    });
    
    eventBus.subscribe(`node:reset:${nodeId}`, () => {
        counterValue = 0;
        eventBus.publish(`node:value:${nodeId}`, { value: counterValue, nodeId });
    });
    
    // Demo widget actions
    console.log('2. Simulating widget interactions...');
    
    setTimeout(() => {
        console.log('Widget: Increment button clicked');
        eventBus.publish(`node:increment:${nodeId}`);
    }, 100);
    
    setTimeout(() => {
        console.log('Widget: Increment button clicked');
        eventBus.publish(`node:increment:${nodeId}`);
    }, 200);
    
    setTimeout(() => {
        console.log('Widget: Decrement button clicked');
        eventBus.publish(`node:decrement:${nodeId}`);
    }, 300);
    
    setTimeout(() => {
        console.log('Widget: Reset button clicked');
        eventBus.publish(`node:reset:${nodeId}`);
    }, 400);
    
    setTimeout(() => {
        console.log('3. Demo complete! Check event history:');
        console.log(eventBus.getLogger().getEventHistory());
        console.groupEnd();
    }, 500);
};

// Auto-initialize if in browser environment
if (typeof window !== 'undefined') {
    // Wait for DOM to be ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initEventBusDevTools);
    } else {
        initEventBusDevTools();
    }
}
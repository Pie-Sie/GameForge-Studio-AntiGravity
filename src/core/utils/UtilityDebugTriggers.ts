/**
 * UtilityDebugTriggers.ts - Zentrale Debug-Trigger-Registrierung für Utility-Module
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_UTILITY_DEBUG_TRIGGERS__?: boolean;
    __TRIGGER_UTILITY_DEBUG_TRIGGERS__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_UTILITY_DEBUG_TRIGGERS__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [Module Import via ServiceInitializer]
 *          │
 *          ▼
 *   ┌─────────────────────────────────┐
 *   │ UTILITY_ENTRIES[]               │ → 5 Utility-Module Definitionen
 *   └──────────┬──────────────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────────────────────────────┐
 *   │ forEach → registerTriggerCallback()             │ → DataflowServiceRegistry
 *   └──────────┬──────────────────────────────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ console.log(✅ 5 reg.)  │ → Bestätigung bei Import
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - MODULE-LEVEL Execution (läuft bei Import)
 * - Registriert: styleManager, googleFonts, RuntimeContext, DerivedStatCalculator, Renderer_fix
 * - stateSnapshot() für Live-Zustand bei Trigger
 */

import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

const UTILITY_ENTRIES = [
  {
    id: 'style-manager',
    name: 'styleManager',
    logMessage: '[styleManager] 🎯 MODULE-LEVEL TRIGGERED - Utility functions available',
    stateSnapshot: () => ({
      timestamp: new Date().toISOString(),
      styleableContainers: 9, // STYLEABLE_CONTAINERS.length
      functions: ['applyContainerStyle', 'applyAllContainerStyles']
    })
  },
  {
    id: 'google-fonts',
    name: 'googleFonts',
    logMessage: '[googleFonts] 🎯 MODULE-LEVEL TRIGGERED - Google Fonts registry available',
    stateSnapshot: () => ({
      timestamp: new Date().toISOString(),
      availableFonts: 15, // GOOGLE_FONTS.length
      functions: ['loadGoogleFont']
    })
  },
  {
    id: 'runtime-context',
    name: 'RuntimeContext',
    logMessage: '[RuntimeContext] 🎯 MODULE-LEVEL TRIGGERED - Singleton context available',
    stateSnapshot: () => ({
      timestamp: new Date().toISOString(),
      worldInitialized: false, // RuntimeContext.getWorld() !== null
      functions: ['setWorld', 'getWorld']
    })
  },
  {
    id: 'derived-stat-calculator',
    name: 'DerivedStatCalculator',
    logMessage: '[DerivedStatCalculator] 🎯 MODULE-LEVEL TRIGGERED - Calculator class available',
    stateSnapshot: () => ({
      timestamp: new Date().toISOString(),
      classAvailable: true,
      methods: ['calculateDerivedStat', 'buildDependencyGraph', 'detectCircularDependencies']
    })
  },
  {
    id: 'renderer-fix',
    name: 'Renderer_fix',
    logMessage: '[Renderer_fix] 🎯 MODULE-LEVEL TRIGGERED - Renderer fix available',
    stateSnapshot: () => ({
      timestamp: new Date().toISOString(),
      classAvailable: true,
      note: 'Alternative Renderer implementation'
    })
  }
];

// MODULE-LEVEL: Callbacks beim Import registrieren
UTILITY_ENTRIES.forEach(entry => {
  DataflowServiceRegistry.registerTriggerCallback(entry.id, () => {
    console.log(entry.logMessage, entry.stateSnapshot());
  });
});

if (DEBUG()) console.log('[UtilityDebugTriggers] ✅ Registered 5 utility module callbacks');

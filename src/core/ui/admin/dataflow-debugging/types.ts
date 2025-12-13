/**
 * Dataflow Debugging Types
 * 
 * TypeScript Interfaces für das Dataflow Debugging System.
 * Ermöglicht zentrales Management aller Debug-Flags.
 */

/**
 * Debug-Flag Kategorie
 */
export type ServiceCategory = 
  | 'ecs'           // Entity Component System
  | 'graph'         // Logic Graph Engine
  | 'services'      // Core Services
  | 'ui'            // UI Components
  | 'debug'         // Debug/Dev Tools
  | 'library'       // Library Components
  | 'utils'         // Utilities
  | 'server'        // Server/Auth
  | 'data'          // Data Layer
  | 'rendering'     // Rendering System
  | 'runtime'       // Runtime Context
  | 'logic'         // Business Logic Services
  | 'state';        // State Providers (React Context)

/**
 * Einzelner Debug-Service Eintrag
 */
export interface DebugServiceEntry {
  /** Einzigartige ID des Services */
  id: string;
  
  /** Anzeigename */
  name: string;
  
  /** Pfad zur Datei (relativ zu src/) */
  filePath: string;
  
  /** Kategorie für Gruppierung */
  category: ServiceCategory;
  
  /** Anzahl Codezeilen */
  lineCount: number;
  
  /** Debug-Flag Name (window.__DEBUG_XXX__) */
  debugFlagName: string;
  
  /** Ob Debug aktuell aktiviert ist */
  isEnabled: boolean;
  
  /** Beschreibung was geloggt wird */
  description?: string;
  
  /** Erwartete Log-Prefixes */
  logPrefixes: string[];
  
  // === TRIGGER SYSTEM ===
  
  /** Trigger-Funktion Name (window.__TRIGGER_XXX__) */
  triggerFlagName: string;
  
  /** Auto-Trigger Timer in Sekunden (0 = disabled) */
  autoTriggerDelay: number;
  
  /** Ob Auto-Trigger aktiv ist */
  autoTriggerEnabled: boolean;
  
  /** Letzter Trigger Zeitpunkt */
  lastTriggered?: number;
  
  /** Gibt an, ob ein Beispiel-Szenario registriert wurde (für Simulation/Mocking) */
  hasExampleFlow?: boolean;
}

/**
 * Kategorie-Gruppe für die UI
 */
export interface ServiceCategoryGroup {
  /** Kategorie ID */
  id: ServiceCategory;
  
  /** Anzeigename */
  name: string;
  
  /** Icon (Emoji) */
  icon: string;
  
  /** Services in dieser Kategorie */
  services: DebugServiceEntry[];
  
  /** Ob die Kategorie collapsed ist */
  isCollapsed: boolean;
}

/**
 * Gesamtzustand des Debugging-Systems
 */
export interface DataflowDebuggingState {
  /** Alle registrierten Services */
  services: DebugServiceEntry[];
  
  /** Gruppiert nach Kategorien */
  categories: ServiceCategoryGroup[];
  
  /** Globaler Debug-Modus (alle an/aus) */
  globalEnabled: boolean;
  
  /** Letztes Update */
  lastUpdated: number;
  
  /** Filter/Suchbegriff */
  searchFilter: string;
}

/**
 * Konfiguration für Service-Kategorien
 */
export const SERVICE_CATEGORIES: Record<ServiceCategory, { name: string; icon: string }> = {
  ecs: { name: 'Entity Component System', icon: '🎮' },
  graph: { name: 'Logic Graph Engine', icon: '🔗' },
  services: { name: 'Core Services', icon: '⚙️' },
  ui: { name: 'UI Components', icon: '🖼️' },
  debug: { name: 'Debug/Dev Tools', icon: '🔧' },
  library: { name: 'Library Components', icon: '📚' },
  utils: { name: 'Utilities', icon: '🛠️' },
  server: { name: 'Server/Auth', icon: '🔐' },
  data: { name: 'Data Layer', icon: '💾' },
  rendering: { name: 'Rendering System', icon: '🎨' },
  runtime: { name: 'Runtime Context', icon: '⚡' },
  logic: { name: 'Business Logic Services', icon: '🧠' },
  state: { name: 'State Providers', icon: '📦' }
};

/**
 * Event Payload für Debug-Toggle
 */
export interface DebugToggleEvent {
  serviceId: string;
  enabled: boolean;
  timestamp: number;
}

/**
 * Event Payload für Debug-Trigger (Einmal-Auslöser)
 */
export interface DebugTriggerEvent {
  serviceId: string;
  triggerType: 'manual' | 'auto';
  timestamp: number;
  autoDelay?: number;
}

/**
 * Auto-Trigger Konfiguration
 */
export interface AutoTriggerConfig {
  /** Service ID */
  serviceId: string;
  
  /** Verzögerung in Sekunden */
  delaySeconds: number;
  
  /** Timer Handle für Cancellation */
  timerId?: NodeJS.Timeout;
  
  /** Startzeit des Timers */
  startedAt: number;
}

/**
 * Batch-Definition für die Verarbeitung
 */
export interface DebugBatch {
  id: string;
  name: string;
  fileCount: number;
  lineRange: { min: number; max: number };
  files: string[];
  status: 'pending' | 'in_progress' | 'complete';
}

/**
 * Ergebnis eines einzelnen Trigger-Tests
 */
export interface TriggerTestResult {
  /** Service ID */
  serviceId: string;
  
  /** Service Name für Anzeige */
  serviceName: string;
  
  /** Kategorie */
  category: ServiceCategory;
  
  /** Hat der Service einen Callback registriert? */
  hasCallback: boolean;
  
  /** Anzahl registrierter Callbacks */
  callbackCount: number;
  
  /** Hat der Service einen Example-Flow registriert? */
  hasExampleFlow: boolean;
  
  /** Zeitstempel des Tests */
  timestamp: number;
  
  /** Fehler falls aufgetreten */
  error?: string;
}

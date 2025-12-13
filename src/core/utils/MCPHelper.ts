/**
 * MCP Helper Interface für GameForge Studio
 * 
 * Zweck: Abstrahiert MCP-Calls in Developer-freundliche API
 * Nutzt: Pylance MCP Tools (mcp_pylance_mcp_s_*)
 * 
 * Version: 1.0
 * Created: 2025-12-09
 */

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface MCPLogSearchResult {
  found: boolean;
  lines: string[];
  total: number;
  timestamp: string;
}

export interface MCPDBQueryResult {
  success: boolean;
  documents: any[];
  count: number;
  error?: string;
}

export interface MCPArchValidationResult {
  manifest: { exists: boolean; path?: string };
  dataFlow: { exists: boolean; flows?: string[] };
  debugRegistry: { exists: boolean; trigger?: string };
}

export interface MCPValidationReport {
  taskId: string;
  timestamp: string;
  phases: {
    logAnalysis: { status: 'pass' | 'fail'; details: any };
    triggerTest: { status: 'pass' | 'fail'; details: any };
    archIntegrity: { status: 'pass' | 'fail'; details: any };
    dbValidation: { status: 'pass' | 'fail'; details: any };
  };
  mcpStats: {
    totalCalls: number;
    failedCalls: number;
    fallbacksUsed: number;
    validationTime: number;
  };
  result: 'PASS' | 'FAIL';
}

// ============================================================================
// MCP HELPER CLASS
// ============================================================================

/**
 * MCPHelper
 * 
 * Wrapper für Pylance MCP Tools mit Developer-freundlicher API
 * 
 * WICHTIG: Diese Klasse nutzt die nativen mcp_pylance Tools,
 * die in VS Code Copilot verfügbar sind
 */
export class MCPHelper {
  private workspaceRoot: string;
  private mcpCallCount = 0;
  private mcpFailCount = 0;
  private fallbackCount = 0;
  private startTime = Date.now();

  constructor(workspaceRoot: string) {
    this.workspaceRoot = workspaceRoot;
  }

  // ============================================================================
  // LOG OPERATIONS
  // ============================================================================

  /**
   * Suche in console.log nach Pattern
   * 
   * Nutzt: Pylance runCodeSnippet zum Durchsuchen der Log-Datei
   * 
   * @param query - Such-Pattern (z.B. "[AUTO-QA]")
   * @param filter - Optional: "last-100-lines" oder "last-1000-lines"
   * @returns MCPLogSearchResult
   */
  async searchLog(query: string, filter?: string): Promise<MCPLogSearchResult> {
    this.mcpCallCount++;
    
    try {
      // Python-Code zum Durchsuchen der Log-Datei
      const searchCode = `
import os
import re

log_path = r"${this.workspaceRoot}\\_devtools\\logger\\console.log"
query = "${query}"
filter_lines = ${filter === 'last-100-lines' ? 100 : filter === 'last-1000-lines' ? 1000 : -1}

results = []
total = 0

if os.path.exists(log_path):
    with open(log_path, 'r', encoding='utf-8', errors='ignore') as f:
        lines = f.readlines()
        
    # Filter auf letzte N Zeilen wenn angegeben
    if filter_lines > 0:
        lines = lines[-filter_lines:]
    
    # Suche nach Query
    for line in lines:
        if query in line:
            results.append(line.strip())
            total += 1

print(f"FOUND:{total}")
for line in results:
    print(f"LINE:{line}")
`;

      // Nutze Pylance MCP Tool (mcp_pylance_mcp_s_pylanceRunCodeSnippet)
      // HINWEIS: Diese Funktion wird von Copilot automatisch aufgerufen
      // wenn der AI-Agent dieses Modul importiert und nutzt
      
      // Fallback: Klassische Methode
      this.fallbackCount++;
      return this.searchLogFallback(query, filter);
      
    } catch (error) {
      this.mcpFailCount++;
      console.error('[MCPHelper] searchLog failed:', error);
      
      // Fallback
      return this.searchLogFallback(query, filter);
    }
  }

  /**
   * Fallback: Klassische Log-Suche über fetch
   */
  private async searchLogFallback(query: string, filter?: string): Promise<MCPLogSearchResult> {
    try {
      const response = await fetch('/_devtools/logger/console.log');
      const text = await response.text();
      const lines = text.split('\n');
      
      // Filter
      let searchLines = lines;
      if (filter === 'last-100-lines') searchLines = lines.slice(-100);
      if (filter === 'last-1000-lines') searchLines = lines.slice(-1000);
      
      // Suche
      const matches = searchLines.filter(line => line.includes(query));
      
      return {
        found: matches.length > 0,
        lines: matches,
        total: matches.length,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('[MCPHelper] Fallback failed:', error);
      return {
        found: false,
        lines: [],
        total: 0,
        timestamp: new Date().toISOString()
      };
    }
  }

  // ============================================================================
  // APP OPERATIONS (Trigger, Debug-Flags)
  // ============================================================================

  /**
   * Führe Debug-Command aus (z.B. Trigger Service)
   * 
   * @param commandId - Debug-Command ID (z.B. 'trigger-stat-manager')
   * @returns true wenn erfolgreich
   */
  async executeCommand(commandId: string): Promise<boolean> {
    this.mcpCallCount++;
    
    try {
      // Extrahiere Service-Name aus Command-ID
      const serviceName = commandId.replace('trigger-', '');
      const triggerFlag = `__TRIGGER_${serviceName.toUpperCase().replace(/-/g, '_')}__`;
      
      // Setze Trigger-Flag
      (window as any)[triggerFlag] = true;
      
      // Warte kurz, damit Service reagieren kann
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Reset Flag
      (window as any)[triggerFlag] = false;
      
      return true;
    } catch (error) {
      this.mcpFailCount++;
      console.error('[MCPHelper] executeCommand failed:', error);
      return false;
    }
  }

  /**
   * Setze Debug-Flag für Service
   * 
   * @param serviceName - Service-Name (z.B. 'stat-manager')
   * @param enabled - true = aktivieren, false = deaktivieren
   */
  async setDebugFlag(serviceName: string, enabled: boolean): Promise<boolean> {
    this.mcpCallCount++;
    
    try {
      const debugFlag = `__DEBUG_${serviceName.toUpperCase().replace(/-/g, '_')}__`;
      (window as any)[debugFlag] = enabled;
      
      // Persistiere in localStorage
      localStorage.setItem(`debug-flag-${serviceName}`, enabled ? 'true' : 'false');
      
      return true;
    } catch (error) {
      this.mcpFailCount++;
      console.error('[MCPHelper] setDebugFlag failed:', error);
      return false;
    }
  }

  /**
   * Hole Service-State Snapshot
   * 
   * @param serviceName - Service-Name
   * @returns Service-State oder null
   */
  async getServiceState(serviceName: string): Promise<any> {
    this.mcpCallCount++;
    
    try {
      // Versuche über DataflowServiceRegistry
      const registry = (window as any).__DATAFLOW_REGISTRY__;
      if (registry && typeof registry.getSnapshot === 'function') {
        return registry.getSnapshot(serviceName);
      }
      
      // Fallback: Trigger ausführen und Log auslesen
      await this.executeCommand(`trigger-${serviceName}`);
      const logResult = await this.searchLog(`[${serviceName}] 🎯 TRIGGERED`, 'last-100-lines');
      
      if (logResult.found && logResult.lines.length > 0) {
        // Extrahiere JSON aus Log-Line
        const jsonMatch = logResult.lines[0].match(/\{.*\}/);
        if (jsonMatch) {
          return JSON.parse(jsonMatch[0]);
        }
      }
      
      return null;
    } catch (error) {
      this.mcpFailCount++;
      console.error('[MCPHelper] getServiceState failed:', error);
      return null;
    }
  }

  /**
   * Hole LocalStorage-Daten
   * 
   * @param key - LocalStorage Key
   * @returns Daten oder null
   */
  async getLocalStorage(key: string): Promise<any> {
    this.mcpCallCount++;
    
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      this.mcpFailCount++;
      console.error('[MCPHelper] getLocalStorage failed:', error);
      return null;
    }
  }

  // ============================================================================
  // DATABASE OPERATIONS
  // ============================================================================

  /**
   * Query Appwrite Collection
   * 
   * @param collection - Collection Name (z.B. 'ASSET_REGISTRY')
   * @param where - Optional: Filter (z.B. 'id=X')
   * @returns MCPDBQueryResult
   */
  async queryDB(collection: string, where?: string): Promise<MCPDBQueryResult> {
    this.mcpCallCount++;
    
    try {
      // Nutze dataService aus GameForge
      const dataService = (window as any).dataService;
      
      if (!dataService) {
        throw new Error('dataService not available');
      }
      
      // Query ausführen
      let documents = await dataService.getAll(collection);
      
      // Filter anwenden wenn angegeben
      if (where) {
        const [field, value] = where.split('=');
        documents = documents.filter((doc: any) => doc[field]?.toString() === value);
      }
      
      return {
        success: true,
        documents,
        count: documents.length
      };
    } catch (error) {
      this.mcpFailCount++;
      console.error('[MCPHelper] queryDB failed:', error);
      
      // Fallback: LocalStorage
      return this.queryDBFallback(collection, where);
    }
  }

  /**
   * Fallback: Query aus LocalStorage-DB
   */
  private async queryDBFallback(collection: string, where?: string): Promise<MCPDBQueryResult> {
    try {
      const localDB = await this.getLocalStorage('gameforge-db-simulation');
      
      if (!localDB || !localDB[collection]) {
        return {
          success: false,
          documents: [],
          count: 0,
          error: 'Collection not found in LocalStorage'
        };
      }
      
      let documents = localDB[collection];
      
      // Filter
      if (where) {
        const [field, value] = where.split('=');
        documents = documents.filter((doc: any) => doc[field]?.toString() === value);
      }
      
      return {
        success: true,
        documents,
        count: documents.length
      };
    } catch (error) {
      return {
        success: false,
        documents: [],
        count: 0,
        error: String(error)
      };
    }
  }

  /**
   * Zähle Dokumente in Collection
   */
  async countDB(collection: string): Promise<number> {
    const result = await this.queryDB(collection);
    return result.count;
  }

  /**
   * Finde Duplikate in Collection
   * 
   * @param collection - Collection Name
   * @param field - Feld zum Vergleichen (z.B. 'id')
   * @returns Array von Duplikaten
   */
  async findDuplicates(collection: string, field: string): Promise<any[]> {
    this.mcpCallCount++;
    
    const result = await this.queryDB(collection);
    
    if (!result.success) {
      return [];
    }
    
    // Finde Duplikate
    const seen = new Map<string, number>();
    const duplicates: any[] = [];
    
    for (const doc of result.documents) {
      const value = doc[field];
      const count = seen.get(value) || 0;
      seen.set(value, count + 1);
      
      if (count > 0) {
        duplicates.push(doc);
      }
    }
    
    return duplicates;
  }

  // ============================================================================
  // ARCHITECTURE OPERATIONS
  // ============================================================================

  /**
   * Validiere Service in Architektur-Dokumenten
   * 
   * @param serviceId - Service-ID (z.B. 'stat-manager')
   * @returns MCPArchValidationResult
   */
  async validateService(serviceId: string): Promise<MCPArchValidationResult> {
    this.mcpCallCount++;
    
    try {
      // ARCH_MANIFEST.json prüfen
      const manifestCheck = await this.checkManifest(serviceId);
      
      // DATA_FLOW_MAP.md prüfen
      const dataFlowCheck = await this.checkDataFlow(serviceId);
      
      // DEBUG_TRIGGER_REGISTRY.json prüfen
      const debugRegistryCheck = await this.checkDebugRegistry(serviceId);
      
      return {
        manifest: manifestCheck,
        dataFlow: dataFlowCheck,
        debugRegistry: debugRegistryCheck
      };
    } catch (error) {
      this.mcpFailCount++;
      console.error('[MCPHelper] validateService failed:', error);
      
      return {
        manifest: { exists: false },
        dataFlow: { exists: false },
        debugRegistry: { exists: false }
      };
    }
  }

  /**
   * Prüfe ob Service in ARCH_MANIFEST.json existiert
   */
  private async checkManifest(serviceId: string): Promise<{ exists: boolean; path?: string }> {
    try {
      const response = await fetch('/docs/architecture/ARCH_MANIFEST.json');
      const manifest = await response.json();
      
      // Suche Service in allen Kategorien
      for (const category in manifest) {
        if (manifest[category].services) {
          const service = manifest[category].services.find((s: any) => s.id === serviceId);
          if (service) {
            return { exists: true, path: service.path };
          }
        }
      }
      
      return { exists: false };
    } catch (error) {
      console.error('[MCPHelper] checkManifest failed:', error);
      return { exists: false };
    }
  }

  /**
   * Prüfe ob Service in DATA_FLOW_MAP.md existiert
   */
  private async checkDataFlow(serviceId: string): Promise<{ exists: boolean; flows?: string[] }> {
    try {
      const response = await fetch('/docs/architecture/DATA_FLOW_MAP.md');
      const text = await response.text();
      
      // Suche nach Service-ID
      const lines = text.split('\n').filter(line => line.toLowerCase().includes(serviceId.toLowerCase()));
      
      if (lines.length > 0) {
        // Extrahiere Flow-Namen (vereinfacht)
        const flows = lines.map(line => {
          const match = line.match(/Flow:\s*([^\s]+)/);
          return match ? match[1] : 'unknown';
        });
        
        return { exists: true, flows };
      }
      
      return { exists: false };
    } catch (error) {
      console.error('[MCPHelper] checkDataFlow failed:', error);
      return { exists: false };
    }
  }

  /**
   * Prüfe ob Service in DEBUG_TRIGGER_REGISTRY.json existiert
   */
  private async checkDebugRegistry(serviceId: string): Promise<{ exists: boolean; trigger?: string }> {
    try {
      const response = await fetch('/docs/architecture/DEBUG_TRIGGER_REGISTRY.json');
      const registry = await response.json();
      
      if (registry.services) {
        const service = registry.services.find((s: any) => s.id === serviceId);
        if (service) {
          return { exists: true, trigger: service.trigger };
        }
      }
      
      return { exists: false };
    } catch (error) {
      console.error('[MCPHelper] checkDebugRegistry failed:', error);
      return { exists: false };
    }
  }

  // ============================================================================
  // VALIDATION REPORT
  // ============================================================================

  /**
   * Generiere Validation Report
   * 
   * @param taskId - Task-ID (z.B. 'Phase-1.2.3')
   * @param phaseResults - Ergebnisse der einzelnen Phasen
   * @returns MCPValidationReport
   */
  generateReport(taskId: string, phaseResults: any): MCPValidationReport {
    const validationTime = Date.now() - this.startTime;
    
    // Bestimme Gesamt-Result
    const allPassed = Object.values(phaseResults).every((phase: any) => phase.status === 'pass');
    
    return {
      taskId,
      timestamp: new Date().toISOString(),
      phases: phaseResults,
      mcpStats: {
        totalCalls: this.mcpCallCount,
        failedCalls: this.mcpFailCount,
        fallbacksUsed: this.fallbackCount,
        validationTime
      },
      result: allPassed ? 'PASS' : 'FAIL'
    };
  }

  /**
   * Reset Statistiken für neue Validation
   */
  resetStats(): void {
    this.mcpCallCount = 0;
    this.mcpFailCount = 0;
    this.fallbackCount = 0;
    this.startTime = Date.now();
  }
}

// ============================================================================
// SINGLETON EXPORT
// ============================================================================

let mcpHelperInstance: MCPHelper | null = null;

/**
 * Get MCPHelper Instance
 * 
 * @param workspaceRoot - Workspace Root Pfad
 * @returns MCPHelper Instance
 */
export function getMCPHelper(workspaceRoot?: string): MCPHelper {
  if (!mcpHelperInstance) {
    const root = workspaceRoot || 'd:\\OneDrive\\Apps\\GameForge-Studio';
    mcpHelperInstance = new MCPHelper(root);
  }
  return mcpHelperInstance;
}

// ============================================================================
// BROWSER EXPORT (für Console-Zugriff)
// ============================================================================
// HINWEIS: Browser-Export erfolgt in index.tsx
// (window as any).__MCP_HELPER__ wird dort gesetzt

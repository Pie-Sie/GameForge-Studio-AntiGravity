# Logic Graph 2-Layer Architecture - Service Lifecycle Refactoring

**Status:** 🚧 In Planung  
**Priorität:** 🔴 KRITISCH  
**Erstellt:** 2025-11-26  
**Ziel:** Robuster, phasen-basierter Service-Lade-Zyklus ohne Race Conditions

---

## 🎯 Übersicht

### Problem-Analyse
Aktueller Zustand hat folgende kritische Probleme:

1. **Race Condition** - Service-Initialisierung
   - `LayerLibraryService.initialize()` lädt asynchron aus LocalStorage
   - `CanvasSessionService.initialize()` wird SYNCHRON aufgerufen
   - Gruppen-Loading startet VOR vollständiger Graph-Initialisierung
   - `setTimeout(50ms)` ist ein Hack, keine robuste Lösung

2. **Monolithischer Ansatz** - useLogicGraphLifecycle
   - Ein riesiger Hook macht ALLES (Service-Init + Event-Subscriptions + LocalStorage)
   - Schwer zu debuggen welche Phase welchen Fehler verursacht
   - React StrictMode double-mount führt zu doppelten Ladungen

3. **Fehlende Zustandskontrolle** - Collapsed Groups
   - `groupData.collapsed` wird gespeichert
   - ABER: Nodes werden trotzdem geladen und angezeigt
   - Keine Logik die Nodes von collapsed Groups ausblendet

4. **Position-Inkonsistenz** - Editor Switch
   - LayerLibrary speichert Positionen
   - Aber Editor-Switch (UI/Windows) verwendet andere Quelle
   - Keine einheitliche Position-Verwaltung

### Lösungsansatz
Phasen-basierter Lade-Zyklus mit klarer Separierung:
- **Phase 1:** Service-Singleton-Instanzierung (Synchron)
- **Phase 2:** Asynchrone Daten-Initialisierung (KRITISCH)
- **Phase 3:** Service-Abhängigkeiten Registrieren (Synchron)
- **Phase 4:** Canvas-Wiederherstellung (Sequenziell)
- **Phase 5:** UI-State-Wiederherstellung (Synchron)
- **Phase 6:** Event-Subscriptions (Synchron)

---

## 📋 Phase 1: Service-Singleton-Instanzierung

**Status:** ✅ Funktioniert bereits  
**Aufwand:** 0h (keine Änderung nötig)  
**Dependencies:** Keine

### Aktueller Stand
```typescript
// Alle Services werden instanziert (Konstruktor läuft)
const layerLibrary = LayerLibraryService.getInstance();
const canvasSession = CanvasSessionService.getInstance();
const groupService = LogicGraphGroupService.getInstance();
const nodeCreationService = NodeCreationService.getInstance();
const persistenceService = LogicGraphPersistenceService.getInstance();
```

### Validierung
- [x] Alle Services haben Singleton-Pattern
- [x] Konstruktoren sind idempotent (können mehrfach aufgerufen werden)
- [x] Keine Dependencies zwischen Service-Konstruktoren

### Nächste Schritte
➡️ **Weiter zu Phase 2** (Service-Init-Reihenfolge dokumentieren)

---

## 📋 Phase 2: Asynchrone Daten-Initialisierung

**Status:** 🔴 KRITISCH - Race Condition  
**Aufwand:** 6h  
**Dependencies:** Phase 1

### Problem
```typescript
// AKTUELL - Race Condition:
layerLibrary.initialize(projectId).then(() => {
  // Async Promise
  setTimeout(() => {
    // HACK: 50ms Delay weil Graph nicht bereit
    groupItems.forEach(item => canvasSession.loadItem(item.id));
  }, 50);
});

// Graph wird parallel initialisiert:
canvasSession.initialize(graph, groupService); // Synchron!
```

### Aufgaben

#### Task 2.1: ServiceLifecycleManager erstellen
**Datei:** `src/core/services/logicgraph/ServiceLifecycleManager.ts`  
**Aufwand:** 3h

```typescript
/**
 * ServiceLifecycleManager
 * Orchestriert die sequenzielle Initialisierung aller Logic Graph Services
 */
export class ServiceLifecycleManager {
  private static instance: ServiceLifecycleManager;
  private initializationState: 'idle' | 'loading' | 'ready' | 'error' = 'idle';
  private services: {
    layerLibrary: LayerLibraryService;
    canvasSession: CanvasSessionService;
    groupService: LogicGraphGroupService;
    nodeCreation: NodeCreationService;
    persistence: LogicGraphPersistenceService;
  } | null = null;

  public static getInstance(): ServiceLifecycleManager {
    if (!ServiceLifecycleManager.instance) {
      ServiceLifecycleManager.instance = new ServiceLifecycleManager();
    }
    return ServiceLifecycleManager.instance;
  }

  /**
   * Initialisiert alle Services für ein Projekt (Phase 1-6)
   */
  public async initializeForProject(
    projectId: string,
    graph: Graph,
    eventBus: EventBus
  ): Promise<void> {
    if (this.initializationState === 'loading') {
      throw new Error('Initialization already in progress');
    }
    
    if (this.initializationState === 'ready') {
      console.warn('[ServiceLifecycleManager] Already initialized');
      return;
    }

    this.initializationState = 'loading';
    console.log('[ServiceLifecycleManager] Starting initialization...');

    try {
      // Phase 1: Singleton-Instanzierung
      this.services = this.instantiateServices();
      console.log('[ServiceLifecycleManager] Phase 1: Services instantiated');

      // Phase 2: Async Daten laden (WARTEN bis fertig!)
      await this.services.layerLibrary.initialize(projectId);
      console.log('[ServiceLifecycleManager] Phase 2: LayerLibrary loaded');

      // Phase 3: Dependencies registrieren
      this.registerDependencies(graph, eventBus, projectId);
      console.log('[ServiceLifecycleManager] Phase 3: Dependencies registered');

      // Phase 4: Canvas wiederherstellen
      await this.restoreCanvas();
      console.log('[ServiceLifecycleManager] Phase 4: Canvas restored');

      // Phase 5: UI-State
      this.restoreUIState(graph);
      console.log('[ServiceLifecycleManager] Phase 5: UI State restored');

      // Phase 6: Events (wird von Hook gemacht)
      console.log('[ServiceLifecycleManager] Phase 6: Ready for event subscriptions');

      this.initializationState = 'ready';
      console.log('[ServiceLifecycleManager] ✓ Initialization complete');
    } catch (error) {
      this.initializationState = 'error';
      console.error('[ServiceLifecycleManager] ✗ Initialization failed:', error);
      throw error;
    }
  }

  private instantiateServices() {
    return {
      layerLibrary: LayerLibraryService.getInstance(),
      canvasSession: CanvasSessionService.getInstance(),
      groupService: LogicGraphGroupService.getInstance(),
      nodeCreation: NodeCreationService.getInstance(),
      persistence: LogicGraphPersistenceService.getInstance(),
    };
  }

  private registerDependencies(
    graph: Graph,
    eventBus: EventBus,
    projectId: string
  ): void {
    if (!this.services) throw new Error('Services not instantiated');

    this.services.canvasSession.initialize(graph, this.services.groupService);
    this.services.groupService.setProjectId(projectId);
    this.services.nodeCreation.initialize(graph);
    this.services.persistence.initialize(graph, eventBus, projectId);
  }

  private async restoreCanvas(): Promise<void> {
    // Wird in Task 2.2 implementiert
  }

  private restoreUIState(graph: Graph): void {
    // Wird in Phase 5 implementiert
  }

  public getInitializationState(): string {
    return this.initializationState;
  }

  public isReady(): boolean {
    return this.initializationState === 'ready';
  }
}
```

**Akzeptanzkriterien:**
- [ ] Manager kann nur einmal initialisieren (State Guard)
- [ ] Async-Initialisierung wartet auf LayerLibrary
- [ ] Fehler in einer Phase stoppt den gesamten Prozess
- [ ] State ist von außen abfragbar (isReady())

---

#### Task 2.2: Canvas-Restore-Logik implementieren
**Datei:** `ServiceLifecycleManager.ts` (Erweiterung)  
**Aufwand:** 2h

```typescript
private async restoreCanvas(): Promise<void> {
  if (!this.services) throw new Error('Services not instantiated');

  const { layerLibrary, canvasSession } = this.services;

  // 4.1: Hierarchische Gruppen-Ladung (root → child)
  const rootGroups = this.getRootGroups(layerLibrary);
  console.log(`[ServiceLifecycleManager] Restoring ${rootGroups.length} root groups`);

  for (const group of rootGroups) {
    await this.loadGroupHierarchy(group.id, canvasSession, layerLibrary);
  }

  // 4.2: Standalone Nodes (mit Validierung - nur gültige nodeTypes!)
  const validStandaloneNodes = this.getValidStandaloneNodes(layerLibrary);
  console.log(`[ServiceLifecycleManager] Restoring ${validStandaloneNodes.length} standalone nodes`);

  for (const node of validStandaloneNodes) {
    // Skip wenn bereits geladen (durch Gruppe)
    if (canvasSession.isLoaded(node.id)) continue;

    canvasSession.loadItem(node.id);
  }
}

private getRootGroups(layerLibrary: LayerLibraryService): LayerItem[] {
  return layerLibrary.getGroupItems().filter(g => {
    const parentId = (g.metadata as any)?.groupData?.parentId;
    return !parentId; // Keine Parent-ID = Root Group
  });
}

private async loadGroupHierarchy(
  groupId: string,
  canvasSession: CanvasSessionService,
  layerLibrary: LayerLibraryService
): Promise<void> {
  // Skip wenn bereits geladen
  if (canvasSession.isLoaded(groupId)) {
    console.log(`[ServiceLifecycleManager] Group ${groupId} already loaded, skipping`);
    return;
  }

  // Gruppe laden (lädt automatisch Member-Nodes)
  const group = canvasSession.loadItem(groupId);
  if (!group) {
    console.warn(`[ServiceLifecycleManager] Failed to load group ${groupId}`);
    return;
  }

  // Child-Groups rekursiv laden
  const groupItem = layerLibrary.getItem(groupId);
  if (!groupItem) return;

  const childGroupIds = this.getChildGroupIds(groupItem, layerLibrary);
  
  for (const childId of childGroupIds) {
    await this.loadGroupHierarchy(childId, canvasSession, layerLibrary);
  }
}

private getChildGroupIds(
  parentGroupItem: LayerItem,
  layerLibrary: LayerLibraryService
): string[] {
  // Finde alle Gruppen die diese Gruppe als Parent haben
  return layerLibrary.getGroupItems()
    .filter(g => {
      const parentId = (g.metadata as any)?.groupData?.parentId;
      return parentId === parentGroupItem.id;
    })
    .map(g => g.id);
}

private getValidStandaloneNodes(layerLibrary: LayerLibraryService): LayerItem[] {
  const allNodes = layerLibrary.getNodeItems();
  const allGroups = layerLibrary.getGroupItems();

  // Sammle alle Node-IDs die in Gruppen sind
  const nodeIdsInGroups = new Set<string>();
  allGroups.forEach(g => {
    const nodeIds = (g.metadata as any)?.groupData?.nodeIds || [];
    nodeIds.forEach((id: string) => nodeIdsInGroups.add(id));
  });

  // Filtere Standalone Nodes + validiere nodeType
  return allNodes.filter(n => {
    // 1. Nicht in Gruppe
    if (nodeIdsInGroups.has(n.id)) return false;

    // 2. Gültiger nodeType (KEIN UUID-Prefix!)
    const nodeType = (n.metadata as any)?.nodeType;
    if (!nodeType) return false;

    // KRITISCH: Filtere korrupte "Migrated" Nodes
    if (nodeType.match(/^[0-9a-f]{8}$/)) {
      console.warn(`[ServiceLifecycleManager] Skipping corrupted node ${n.id} with invalid nodeType: ${nodeType}`);
      return false;
    }

    return true;
  });
}
```

**Akzeptanzkriterien:**
- [ ] Root-Groups werden zuerst geladen
- [ ] Child-Groups werden rekursiv geladen
- [ ] Standalone Nodes werden nach Gruppen geladen
- [ ] Korrupte "Migrated" Nodes werden übersprungen
- [ ] Doppel-Ladung wird verhindert (isLoaded Check)

---

#### Task 2.3: useLogicGraphLifecycle Migration
**Datei:** `src/core/ui/logic-graph/hooks/useLogicGraphLifecycle.ts`  
**Aufwand:** 1h

**VORHER:**
```typescript
useEffect(() => {
  const projectId = 'default-project';
  let isCancelled = false;
  
  const layerLibrary = LayerLibraryService.getInstance();
  layerLibrary.initialize(projectId).then(() => {
    if (isCancelled) return;
    
    const canvasSession = CanvasSessionService.getInstance();
    setTimeout(() => {
      // HACK: 50ms delay
      groupItems.forEach(item => canvasSession.loadItem(item.id));
    }, 50);
  });
  
  return () => { isCancelled = true; };
}, [graph, groupService]);
```

**NACHHER:**
```typescript
const [initState, setInitState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');

useEffect(() => {
  let cancelled = false;
  const projectId = 'default-project';
  const eventBus = EventBus.getInstance();

  ServiceLifecycleManager.getInstance()
    .initializeForProject(projectId, graph, eventBus)
    .then(() => {
      if (!cancelled) {
        setInitState('ready');
        console.log('[useLogicGraphLifecycle] Services ready');
      }
    })
    .catch(error => {
      if (!cancelled) {
        setInitState('error');
        console.error('[useLogicGraphLifecycle] Init failed:', error);
      }
    });

  return () => { cancelled = true; };
}, [graph]);
```

**Akzeptanzkriterien:**
- [ ] Keine setTimeout-Hacks mehr
- [ ] Keine doppelte Initialisierung bei React StrictMode
- [ ] State-basierte Aktivierung von Event-Subscriptions
- [ ] Cleanup verhindert State-Updates nach Unmount

---

### Validierung Phase 2
- [ ] Keine "Item already loaded" Warnings
- [ ] Keine "getNode is not a function" Errors
- [ ] Keine Race Conditions zwischen Services
- [ ] Console zeigt klare Phase-Logs (Phase 1...6)

### Nächste Schritte
➡️ **Weiter zu Phase 3** (nur wenn Phase 2 abgeschlossen)

---

## 📋 Phase 3: Service-Abhängigkeiten Registrieren

**Status:** ✅ Funktioniert bereits (wird in Phase 2 integriert)  
**Aufwand:** 0h  
**Dependencies:** Phase 2

### Aktueller Stand
```typescript
// Services bekommen ihre Dependencies
canvasSession.initialize(graph, groupService);
groupService.setProjectId(projectId);
nodeCreationService.initialize(graph);
persistenceService.initialize(graph, eventBus, projectId);
```

### Validierung
- [x] Alle Services haben initialize() Methode
- [x] Reihenfolge ist korrekt (CanvasSession benötigt GroupService)
- [x] Keine zirkulären Dependencies

### Integration
Diese Phase ist bereits in `ServiceLifecycleManager.registerDependencies()` implementiert (Task 2.1).

---

## 📋 Phase 4: Canvas-Wiederherstellung

**Status:** 🟡 Teilweise implementiert (Task 2.2)  
**Aufwand:** 4h (zusätzlich)  
**Dependencies:** Phase 2, Phase 3

### Zusätzliche Aufgaben

#### Task 4.1: Legacy Migration Cleanup
**Datei:** `src/core/services/logicgraph/NodeCreationService.ts`  
**Aufwand:** 1h

**Problem:** Korrupte "Migrated" Nodes mit UUID als nodeType

```typescript
// VORHER - Migration erstellt ungültige Nodes:
private migrateNode(legacyNode: any): LayerItem {
  return {
    id: `layer-node-${generateId()}`,
    type: 'node',
    name: `Migrated: ${legacyNode.id.substring(0, 8)}`, // ❌ UUID als Name
    metadata: {
      nodeType: legacyNode.id.substring(0, 8), // ❌ UUID als nodeType!
      properties: legacyNode.properties,
    }
  };
}

// NACHHER - Migration überspringt Nodes ohne Type:
private migrateNode(legacyNode: any): LayerItem | null {
  // KRITISCH: Legacy Nodes MÜSSEN nodeType haben
  if (!legacyNode.type) {
    console.warn(`[NodeCreationService] Skipping legacy node ${legacyNode.id} - no type`);
    return null; // ❌ Nicht migrieren
  }

  return {
    id: `layer-node-${generateId()}`,
    type: 'node',
    name: `Migrated: ${legacyNode.type}`,
    metadata: {
      nodeType: legacyNode.type, // ✅ Korrekter Type
      properties: legacyNode.properties || {},
      legacyId: legacyNode.id, // Original-ID für Debugging
    }
  };
}

public migrateFromLegacyStorage(projectId: string): number {
  // ... existing code ...
  
  legacyNodes.forEach(node => {
    const migratedNode = this.migrateNode(node);
    if (migratedNode) { // ✅ Nur gültige Nodes
      this.layerLibrary.addItem(migratedNode);
      migratedCount++;
    }
  });
  
  return migratedCount;
}
```

**Akzeptanzkriterien:**
- [ ] Keine neuen "Migrated" Nodes mit UUID-nodeType
- [ ] Bestehende korrupte Nodes werden beim Load übersprungen
- [ ] Migration-Log zeigt übersprungene Nodes

---

#### Task 4.2: LocalStorage Cleanup Tool
**Datei:** `src/core/services/debug/LocalStorageCleanupService.ts`  
**Aufwand:** 2h

```typescript
/**
 * LocalStorageCleanupService
 * Werkzeug zum Bereinigen von korrupten LayerLibrary-Daten
 */
export class LocalStorageCleanupService {
  private static instance: LocalStorageCleanupService;

  public static getInstance(): LocalStorageCleanupService {
    if (!this.instance) {
      this.instance = new LocalStorageCleanupService();
    }
    return this.instance;
  }

  /**
   * Analysiert LayerLibrary und findet korrupte Nodes
   */
  public analyzeCorruptedData(projectId: string): {
    totalNodes: number;
    corruptedNodes: number;
    corruptedNodeIds: string[];
  } {
    const key = `layerLibrary_${projectId}`;
    const data = localStorage.getItem(key);
    
    if (!data) {
      return { totalNodes: 0, corruptedNodes: 0, corruptedNodeIds: [] };
    }

    const library = JSON.parse(data);
    const nodes = library.items.filter((i: any) => i.type === 'node');
    
    const corruptedNodeIds: string[] = [];
    nodes.forEach((node: any) => {
      const nodeType = node.metadata?.nodeType;
      if (!nodeType || nodeType.match(/^[0-9a-f]{8}$/)) {
        corruptedNodeIds.push(node.id);
      }
    });

    return {
      totalNodes: nodes.length,
      corruptedNodes: corruptedNodeIds.length,
      corruptedNodeIds,
    };
  }

  /**
   * Entfernt korrupte Nodes aus LayerLibrary
   */
  public removeCorruptedNodes(projectId: string): number {
    const analysis = this.analyzeCorruptedData(projectId);
    
    if (analysis.corruptedNodes === 0) {
      console.log('[LocalStorageCleanup] No corrupted nodes found');
      return 0;
    }

    const key = `layerLibrary_${projectId}`;
    const data = localStorage.getItem(key);
    if (!data) return 0;

    const library = JSON.parse(data);
    library.items = library.items.filter((item: any) => {
      return !analysis.corruptedNodeIds.includes(item.id);
    });

    localStorage.setItem(key, JSON.stringify(library));
    console.log(`[LocalStorageCleanup] Removed ${analysis.corruptedNodes} corrupted nodes`);
    
    return analysis.corruptedNodes;
  }

  /**
   * UI-Action für Debug Panel
   */
  public cleanupUI(projectId: string): void {
    const analysis = this.analyzeCorruptedData(projectId);
    
    if (analysis.corruptedNodes === 0) {
      alert('✓ No corrupted nodes found. LayerLibrary is clean.');
      return;
    }

    const confirmed = confirm(
      `Found ${analysis.corruptedNodes} corrupted nodes (total: ${analysis.totalNodes}).\n\n` +
      `These nodes have invalid nodeTypes (UUIDs) and cannot be loaded.\n\n` +
      `Remove them from LayerLibrary?`
    );

    if (confirmed) {
      const removed = this.removeCorruptedNodes(projectId);
      alert(`✓ Removed ${removed} corrupted nodes. Please reload (F5) to apply changes.`);
    }
  }
}
```

**Integration ins Debug Panel:**
```typescript
// src/core/services/debug/LogicGraphDebugService.ts
{
  label: '🧹 Cleanup Corrupted Nodes',
  action: () => {
    LocalStorageCleanupService.getInstance().cleanupUI('default-project');
  }
}
```

**Akzeptanzkriterien:**
- [ ] Analyse zeigt Anzahl korrupter Nodes
- [ ] Cleanup entfernt nur korrupte Nodes
- [ ] UI-Confirmation vor Löschen
- [ ] Reload-Hinweis nach Cleanup

---

#### Task 4.3: Position-Sync für Editor-Switch
**Datei:** `src/core/services/logicgraph/CanvasSessionService.ts`  
**Aufwand:** 1h

**Problem:** Editor-Switch (UI/Windows) verwendet nicht LayerLibrary-Positionen

```typescript
/**
 * Synchronisiert aktuelle Canvas-Positionen zurück zur LayerLibrary
 * Wird aufgerufen bei Editor-Switch oder vor Save
 */
public syncPositionsToLayerLibrary(): void {
  console.log('[CanvasSessionService] Syncing positions to LayerLibrary...');
  
  this.layerToCanvasMap.forEach((canvasId, layerItemId) => {
    const layerItem = this.layerLibrary.getItem(layerItemId);
    if (!layerItem) return;

    if (layerItem.type === 'node') {
      const node = this.graph?.getNode(canvasId);
      if (node) {
        this.layerLibrary.updateItem(layerItemId, {
          metadata: {
            ...layerItem.metadata,
            properties: {
              ...layerItem.metadata.properties,
              x: node.x,
              y: node.y,
            }
          }
        });
      }
    } else if (layerItem.type === 'group') {
      const group = this.groupService?.getGroup(canvasId);
      if (group) {
        this.layerLibrary.updateItem(layerItemId, {
          metadata: {
            ...layerItem.metadata,
            groupData: {
              ...layerItem.metadata.groupData,
              x: group.x,
              y: group.y,
              width: group.width,
              height: group.height,
            }
          }
        });
      }
    }
  });
  
  console.log('[CanvasSessionService] Position sync complete');
}
```

**EventBus Integration:**
```typescript
// Bei Editor-Switch Event
eventBus.subscribe('editor:switch', () => {
  CanvasSessionService.getInstance().syncPositionsToLayerLibrary();
});

// Bei Node Drag End
eventBus.subscribe('logicgraph:drag:end', () => {
  CanvasSessionService.getInstance().syncPositionsToLayerLibrary();
});
```

**Akzeptanzkriterien:**
- [ ] Positionen werden nach jedem Drag synchronisiert
- [ ] Editor-Switch behält Positionen bei
- [ ] Keine Position-Duplikation (Graph → LayerLibrary, nicht umgekehrt)

---

### Validierung Phase 4
- [ ] Alle Gruppen laden an korrekten Positionen
- [ ] Hierarchie wird korrekt wiederhergestellt (Parent → Child)
- [ ] Standalone Nodes laden ohne Fehler
- [ ] Keine korrupten "Migrated" Nodes mehr
- [ ] Editor-Switch behält Positionen

### Nächste Schritte
➡️ **Weiter zu Phase 5** (UI-State Collapsed Groups)

---

## 📋 Phase 5: UI-State-Wiederherstellung

**Status:** 🔴 FEHLT KOMPLETT  
**Aufwand:** 4h  
**Dependencies:** Phase 4

### Problem
**AKTUELL:**
- Collapsed Groups werden geladen
- `groupData.collapsed = true` wird gespeichert
- ❌ ABER: Member-Nodes werden trotzdem angezeigt

**SOLL:**
- Collapsed Groups: Member-Nodes werden versteckt (`node.hidden = true`)
- Expand: Nodes werden wieder sichtbar (`node.hidden = false`)

---

### Aufgaben

#### Task 5.1: GroupCollapseService erstellen
**Datei:** `src/core/services/logicgraph/GroupCollapseService.ts`  
**Aufwand:** 2h

```typescript
import { Graph } from '../../graph/Graph';
import { LogicGraphGroupService } from './LogicGraphGroupService';
import { LayerLibraryService } from './LayerLibraryService';
import { CanvasSessionService } from './CanvasSessionService';
import { EventBus } from '../../ecs/EventBus';

/**
 * GroupCollapseService
 * Verwaltet Collapsed-State von Gruppen und versteckt/zeigt Member-Nodes
 */
export class GroupCollapseService {
  private static instance: GroupCollapseService;
  private graph: Graph | null = null;
  private groupService: LogicGraphGroupService | null = null;
  private canvasSession: CanvasSessionService | null = null;
  private eventBus: EventBus;

  private constructor() {
    this.eventBus = EventBus.getInstance();
  }

  public static getInstance(): GroupCollapseService {
    if (!this.instance) {
      this.instance = new GroupCollapseService();
    }
    return this.instance;
  }

  public initialize(
    graph: Graph,
    groupService: LogicGraphGroupService,
    canvasSession: CanvasSessionService
  ): void {
    this.graph = graph;
    this.groupService = groupService;
    this.canvasSession = canvasSession;
    console.log('[GroupCollapseService] Initialized');
  }

  /**
   * Wendet Collapsed-State auf Gruppe an (versteckt Member-Nodes)
   */
  public applyCollapsedState(groupId: string): void {
    if (!this.graph || !this.groupService) {
      console.warn('[GroupCollapseService] Not initialized');
      return;
    }

    const group = this.groupService.getGroup(groupId);
    if (!group) {
      console.warn(`[GroupCollapseService] Group ${groupId} not found`);
      return;
    }

    if (!group.collapsed) {
      // Gruppe ist nicht collapsed, nichts zu tun
      return;
    }

    console.log(`[GroupCollapseService] Applying collapsed state to group ${group.name}`);

    // Alle Member-Nodes verstecken
    group.nodeIds.forEach(canvasNodeId => {
      const node = this.graph!.getNode(canvasNodeId);
      if (node) {
        node.hidden = true;
        console.log(`[GroupCollapseService]   - Hidden node ${canvasNodeId}`);
      }
    });

    // Rekursiv: Child-Groups auch verstecken
    const childGroups = this.groupService.getChildGroups(groupId);
    childGroups.forEach(child => {
      this.applyCollapsedState(child.id);
    });

    // EventBus: UI Update
    this.eventBus.publish('logicgraph:nodes-updated', {
      nodeCount: this.graph!.nodes.size,
      action: 'visibility-changed',
    });
  }

  /**
   * Entfernt Collapsed-State (zeigt Member-Nodes wieder)
   */
  public removeCollapsedState(groupId: string): void {
    if (!this.graph || !this.groupService) return;

    const group = this.groupService.getGroup(groupId);
    if (!group) return;

    console.log(`[GroupCollapseService] Removing collapsed state from group ${group.name}`);

    // Alle Member-Nodes zeigen
    group.nodeIds.forEach(canvasNodeId => {
      const node = this.graph!.getNode(canvasNodeId);
      if (node) {
        node.hidden = false;
      }
    });

    // Rekursiv: Child-Groups auch zeigen (wenn sie nicht selbst collapsed sind)
    const childGroups = this.groupService.getChildGroups(groupId);
    childGroups.forEach(child => {
      if (!child.collapsed) {
        this.removeCollapsedState(child.id);
      }
    });

    // EventBus: UI Update
    this.eventBus.publish('logicgraph:nodes-updated', {
      nodeCount: this.graph!.nodes.size,
      action: 'visibility-changed',
    });
  }

  /**
   * Stellt Collapsed-State aller Gruppen nach Load wieder her
   */
  public restoreCollapsedState(): void {
    if (!this.groupService || !this.canvasSession) {
      console.warn('[GroupCollapseService] Cannot restore - not initialized');
      return;
    }

    console.log('[GroupCollapseService] Restoring collapsed state for all groups...');

    const layerLibrary = LayerLibraryService.getInstance();
    const groups = layerLibrary.getGroupItems();

    let collapsedCount = 0;
    groups.forEach(groupItem => {
      const isCollapsed = (groupItem.metadata as any)?.groupData?.collapsed;
      
      if (isCollapsed && this.canvasSession!.isLoaded(groupItem.id)) {
        const canvasGroupId = this.canvasSession!.getCanvasIdForLayerItem(groupItem.id);
        if (canvasGroupId) {
          this.applyCollapsedState(canvasGroupId);
          collapsedCount++;
        }
      }
    });

    console.log(`[GroupCollapseService] Restored collapsed state for ${collapsedCount} groups`);
  }

  /**
   * Toggle Collapsed-State (UI Action)
   */
  public toggleCollapsed(groupId: string): void {
    if (!this.groupService) return;

    const group = this.groupService.getGroup(groupId);
    if (!group) return;

    const newCollapsedState = !group.collapsed;

    // Update Group
    this.groupService.updateGroup(groupId, {
      collapsed: newCollapsedState,
    });

    // Apply/Remove Collapsed-State
    if (newCollapsedState) {
      this.applyCollapsedState(groupId);
    } else {
      this.removeCollapsedState(groupId);
    }

    console.log(`[GroupCollapseService] Toggled collapsed for ${group.name}: ${newCollapsedState}`);
  }
}
```

**Akzeptanzkriterien:**
- [ ] Collapsed Groups verstecken Member-Nodes
- [ ] Expand zeigt Member-Nodes wieder
- [ ] Rekursiv: Child-Groups werden auch versteckt/gezeigt
- [ ] EventBus triggert UI-Updates

---

#### Task 5.2: Integration in ServiceLifecycleManager
**Datei:** `ServiceLifecycleManager.ts` (Erweiterung)  
**Aufwand:** 1h

```typescript
private services: {
  // ... existing services
  collapse: GroupCollapseService; // NEU
} | null = null;

private instantiateServices() {
  return {
    // ... existing
    collapse: GroupCollapseService.getInstance(), // NEU
  };
}

private registerDependencies(
  graph: Graph,
  eventBus: EventBus,
  projectId: string
): void {
  // ... existing dependencies
  
  // NEU: GroupCollapseService initialisieren
  this.services!.collapse.initialize(
    graph,
    this.services!.groupService,
    this.services!.canvasSession
  );
}

private restoreUIState(graph: Graph): void {
  if (!this.services) throw new Error('Services not instantiated');

  // Collapsed-State wiederherstellen
  this.services.collapse.restoreCollapsedState();
  
  console.log('[ServiceLifecycleManager] UI State restored');
}
```

**Akzeptanzkriterien:**
- [ ] GroupCollapseService wird in Phase 3 initialisiert
- [ ] Phase 5 ruft restoreCollapsedState() auf
- [ ] Collapsed Nodes sind nach F5 versteckt

---

#### Task 5.3: UI-Integration (Collapse Toggle)
**Datei:** `src/core/ui/LayersPanel.tsx`  
**Aufwand:** 1h

```typescript
// Collapse-Icon Click Handler
const handleCollapseToggle = (groupId: string) => {
  GroupCollapseService.getInstance().toggleCollapsed(groupId);
  forceUpdate(); // Re-render LayersPanel
};

// In Group-Rendering:
<div 
  className="layer-group-header"
  onClick={() => handleCollapseToggle(group.id)}
>
  <span className="collapse-icon">
    {group.collapsed ? '▶' : '▼'}
  </span>
  <span>{group.name}</span>
</div>

{!group.collapsed && (
  <div className="layer-group-content">
    {/* Member Nodes */}
  </div>
)}
```

**Akzeptanzkriterien:**
- [ ] Collapse-Icon zeigt aktuellen State (▶/▼)
- [ ] Click togglet Collapsed-State
- [ ] Canvas-Nodes werden sofort versteckt/gezeigt
- [ ] LayersPanel re-rendered nach Toggle

---

### Validierung Phase 5
- [ ] Collapsed Groups: Nodes sind im Canvas versteckt
- [ ] Expand: Nodes werden sofort sichtbar
- [ ] Nach F5: Collapsed-State bleibt erhalten
- [ ] Child-Groups werden korrekt behandelt (rekursiv)

### Nächste Schritte
➡️ **Weiter zu Phase 6** (Event-Subscriptions optimieren)

---

## 📋 Phase 6: Event-Subscriptions

**Status:** ✅ Funktioniert bereits (keine Änderung nötig)  
**Aufwand:** 0h  
**Dependencies:** Phase 5

### Aktueller Stand
```typescript
// NACH dem Laden → Events aktivieren
eventBus.subscribe('logicgraph:groups-updated', handleGroupsUpdated);
eventBus.subscribe('viewbox:changed', handleViewBoxChanged);
eventBus.subscribe('canvas:selection-changed', handleSelectionChanged);
// ... etc
```

### Validierung
- [x] Events werden erst NACH Phase 5 aktiviert
- [x] Keine Event-Duplikation (React StrictMode)
- [x] Cleanup entfernt alle Subscriptions

### Integration
Event-Subscriptions bleiben in `useLogicGraphLifecycle` Hook, werden aber erst aktiviert wenn `initState === 'ready'`:

```typescript
// Conditional Event Hook
useServiceEvents({ 
  enabled: initState === 'ready', 
  ...props 
});
```

---

## 🐛 Bekannte Bugs (Integration in Phasen)

### Bug #1: Collapsed Groups zeigen Nodes
**Phase:** 5 (UI-State)  
**Status:** 🔴 Wird in Task 5.1 behoben  
**Beschreibung:**
- Collapsed Groups speichern `collapsed: true`
- Aber Member-Nodes werden trotzdem angezeigt
- Keine Logik versteckt die Nodes

**Lösung:** GroupCollapseService (Task 5.1-5.3)

---

### Bug #2: Editor-Switch Position-Inkonsistenz
**Phase:** 4 (Canvas-Restore)  
**Status:** 🔴 Wird in Task 4.3 behoben  
**Beschreibung:**
- LayerLibrary speichert Positionen
- Editor-Switch (UI/Windows) verwendet andere Quelle
- Nodes erscheinen durcheinander

**Lösung:** Position-Sync bei Editor-Switch (Task 4.3)

---

### Bug #3: Race Condition Service-Init
**Phase:** 2 (Async Init)  
**Status:** 🟡 Teilweise behoben, wird in Task 2.1 vollständig gelöst  
**Beschreibung:**
- `setTimeout(50ms)` ist ein Hack
- Graph nicht immer bereit wenn Gruppen laden
- "getNode is not a function" Errors

**Lösung:** ServiceLifecycleManager mit sequenzieller Async-Init (Task 2.1)

---

### Bug #4: Korrupte "Migrated" Nodes
**Phase:** 4 (Canvas-Restore)  
**Status:** 🔴 Wird in Task 4.1 und 4.2 behoben  
**Beschreibung:**
- Legacy-Migration erstellt Nodes mit UUID als nodeType
- `nodeType: '4315f92a'` statt `nodeType: 'Add'`
- Node Factory kann diese nicht laden

**Lösung:**
- Task 4.1: Migration-Fix (keine neuen korrupten Nodes)
- Task 4.2: Cleanup-Tool (bestehende korrupte Nodes entfernen)

---

### Bug #5: React StrictMode Double-Mount
**Phase:** 2 (Async Init)  
**Status:** 🟡 Teilweise behoben, wird in Task 2.3 vollständig gelöst  
**Beschreibung:**
- useEffect läuft 2x in Development
- Gruppen werden doppelt geladen
- "Item already loaded" Warnings

**Lösung:**
- Cancellation Flag (`let cancelled = false`)
- State Guard im ServiceLifecycleManager
- Task 2.3 Integration

---

## 📊 Fortschritt Tracking

### Gesamt-Status
- [ ] Phase 1: Service-Singleton-Instanzierung ✅
- [ ] Phase 2: Async Daten-Initialisierung 🔴
  - [ ] Task 2.1: ServiceLifecycleManager
  - [ ] Task 2.2: Canvas-Restore-Logik
  - [ ] Task 2.3: useLogicGraphLifecycle Migration
- [ ] Phase 3: Service-Abhängigkeiten ✅ (in Phase 2 integriert)
- [ ] Phase 4: Canvas-Wiederherstellung 🟡
  - [ ] Task 4.1: Legacy Migration Fix
  - [ ] Task 4.2: LocalStorage Cleanup Tool
  - [ ] Task 4.3: Position-Sync für Editor-Switch
- [ ] Phase 5: UI-State-Wiederherstellung 🔴
  - [ ] Task 5.1: GroupCollapseService
  - [ ] Task 5.2: Integration in ServiceLifecycleManager
  - [ ] Task 5.3: UI-Integration (Collapse Toggle)
- [ ] Phase 6: Event-Subscriptions ✅

### Bug-Status
- [ ] Bug #1: Collapsed Groups zeigen Nodes → Task 5.1-5.3
- [ ] Bug #2: Editor-Switch Position-Inkonsistenz → Task 4.3
- [ ] Bug #3: Race Condition Service-Init → Task 2.1
- [ ] Bug #4: Korrupte "Migrated" Nodes → Task 4.1, 4.2
- [ ] Bug #5: React StrictMode Double-Mount → Task 2.3

### Aufwand-Schätzung
| Phase | Tasks | Aufwand | Status |
|-------|-------|---------|--------|
| Phase 1 | - | 0h | ✅ |
| Phase 2 | 3 | 6h | 🔴 |
| Phase 3 | - | 0h | ✅ |
| Phase 4 | 3 | 4h | 🟡 |
| Phase 5 | 3 | 4h | 🔴 |
| Phase 6 | - | 0h | ✅ |
| **GESAMT** | **9** | **14h** | **20% Complete** |

---

## 🚀 Start: Phase 1 Durchführung

**Phase 1 ist bereits abgeschlossen** ✅

### Validierungs-Checkliste

#### Service-Singleton Pattern
- [x] LayerLibraryService hat getInstance()
- [x] CanvasSessionService hat getInstance()
- [x] LogicGraphGroupService hat getInstance()
- [x] NodeCreationService hat getInstance()
- [x] LogicGraphPersistenceService hat getInstance()

#### Konstruktor Idempotenz
- [x] Services können mehrfach instanziert werden (Singleton verhindert Duplikate)
- [x] Keine Side-Effects in Konstruktoren
- [x] EventBus.getInstance() in Konstruktor ist sicher

#### Keine Konstruktor-Dependencies
- [x] Services benötigen keine anderen Services im Konstruktor
- [x] Dependencies werden in initialize() gesetzt

### Test-Schritte
```typescript
// Test 1: Singleton funktioniert
const instance1 = LayerLibraryService.getInstance();
const instance2 = LayerLibraryService.getInstance();
console.assert(instance1 === instance2, 'Singleton failed');

// Test 2: Mehrfache getInstance()-Calls sind sicher
for (let i = 0; i < 100; i++) {
  LayerLibraryService.getInstance();
}
console.log('✓ Singleton ist idempotent');

// Test 3: Services sind instanziert aber nicht initialisiert
const canvasSession = CanvasSessionService.getInstance();
try {
  canvasSession.loadItem('test-id');
  console.error('✗ Should throw - not initialized');
} catch (e) {
  console.log('✓ Service Guard funktioniert');
}
```

### Ergebnis
✅ **Phase 1 ist READY**  
➡️ **Nächster Schritt:** Phase 2 starten (Task 2.1: ServiceLifecycleManager)

---

## 📝 Notizen

### Design-Entscheidungen
1. **ServiceLifecycleManager als Singleton**
   - Zentrale Orchestrierung
   - State-Management für Init-Prozess
   - Kann von außen abgefragt werden (isReady())

2. **Async/Await statt Promises**
   - Bessere Lesbarkeit
   - Sequenzielle Ausführung garantiert
   - Error-Handling mit try/catch

3. **GroupCollapseService als eigenständiger Service**
   - Single Responsibility
   - Wiederverwendbar
   - Testbar isoliert

### Offene Fragen
- [ ] Soll ServiceLifecycleManager auch Undo/Redo initialisieren?
- [ ] Brauchen wir Progress-Reporting für UI? (Phase 1...6 Indicator)
- [ ] LocalStorage Cleanup: Automatisch oder nur manuell?

### Testing-Strategie
- Unit-Tests für ServiceLifecycleManager (Phasen-Reihenfolge)
- Integration-Tests für Canvas-Restore (Hierarchie)
- E2E-Tests für Collapsed Groups (UI → Canvas → LayerLibrary)

---

## 🔗 Verweise

**Haupt-Architektur:**
- `docs/LOGIC_GRAPH_2_LAYER_ARCHITECTURE.md`

**Betroffene Dateien:**
- `src/core/ui/logic-graph/hooks/useLogicGraphLifecycle.ts`
- `src/core/services/logicgraph/CanvasSessionService.ts`
- `src/core/services/logicgraph/LayerLibraryService.ts`
- `src/core/services/logicgraph/LogicGraphGroupService.ts`
- `src/core/services/logicgraph/NodeCreationService.ts`

**Neue Dateien:**
- `src/core/services/logicgraph/ServiceLifecycleManager.ts` (Task 2.1)
- `src/core/services/logicgraph/GroupCollapseService.ts` (Task 5.1)
- `src/core/services/debug/LocalStorageCleanupService.ts` (Task 4.2)

---

## 🚧 Phase 7: Gruppen-Hierarchie System (GEPLANT)

**Status:** 🔴 Planung erforderlich  
**Priorität:** 🟠 MITTEL  
**Erstellt:** 2025-11-27  
**Ziel:** Verschachtelte Gruppen mit automatischer "Main Group" Erstellung bei Multi-Select

### Problem-Analyse
Aktueller Zustand:
1. **Hierarchie-Verlust nach Reload:** Verschachtelte Gruppen (Gruppe1 + Gruppe2 in "Main") werden beim Reload aufgelöst
2. **Fehlende "Main Group" Auto-Creation:** Multi-Select von Gruppen (Canvas/LayerPanel) sollte automatisch "Main Group" mit Frame erstellen
3. **Keine Collision Prevention:** Keine automatische Verschiebung bei Überlappung von nicht-hierarchischen Gruppen

### Anforderungen (User Spec)
Erlaubte Struktur:
```
Gruppe "Main"
├─ Gruppe1
│  ├─ Node 1.1
│  └─ Node 1.2
└─ Gruppe 2
   ├─ Node 2.1
   └─ Node 2.2
```

**WICHTIG:** Gruppen können KEINE Gruppen haben! Nur eine Hierarchie-Ebene erlaubt:
- ✅ Main Group → Sub Groups → Nodes
- ❌ Main Group → Sub Group → Sub-Sub Group (VERBOTEN)

**Trigger für "Main Group" Erstellung:**
1. Multi-Select im Canvas → STRG + G
2. Multi-Select im Layer Panel → STRG + G
3. Drag & Drop von Gruppe1 auf Gruppe2 im Layer Panel

**Collision Prevention:**
- Beim Erstellen/Verschieben von "Main Group" automatisch Platz suchen
- Keine Überlappung mit anderen Top-Level Groups
- Verschiebung an Canvas-Rand mit minimalem Offset

### Atomare Sub-Tasks

#### Task 7.1: Group Interface erweitern
**Aufwand:** 0.5h  
**Dateien:** `src/core/services/logicgraph/LogicGraphGroupService.ts`, `src/types/LayerLibrary.types.ts`

**Änderungen:**
```typescript
// Group Interface erweitern
interface Group {
  // ...existing
  parentGroupId?: string;      // Reference to parent "Main Group"
  childGroupIds?: string[];    // IDs of child groups (only for Main Groups)
  depth: number;               // 0 = Main Group, 1 = Sub Group, 2+ = INVALID
}

// GroupMetadata erweitern
interface GroupMetadata {
  groupData: {
    // ...existing
    parentGroupId?: string;
    childGroupIds?: string[];
    depth: number;
  }
}
```

**Validierung:**
- `depth > 1` → Error werfen
- `childGroupIds.length > 0 && depth > 0` → Error werfen (Sub-Groups können keine Children haben)

#### Task 7.2: Auto-Create "Main Group" Logic
**Aufwand:** 2h  
**Dateien:** `src/core/services/logicgraph/LogicGraphGroupService.ts`, `src/core/ui/logic-graph/hooks/useLogicGraphKeyboard.ts`

**Implementierung:**
1. Neue Methode `createMainGroupFromSelection(groupIds: string[], nodeIds: string[])`
2. Validierung: Mindestens 2 Groups ODER 1 Group + Nodes
3. Berechne BoundingBox um alle Selected Items
4. Collision Check mit allen Top-Level Groups
5. Falls Collision: `computeCollisionFreePosition()` mit expanded BoundingBox
6. Erstelle "Main Group" mit `depth=0`, `childGroupIds=[...]`
7. Update alle Child Groups mit `parentGroupId=mainGroupId`, `depth=1`
8. Emit Event `logicgraph:main-group-created`

**STRG+G Handler:**
```typescript
const selectedGroups = selectionService.getSelectedGroups();
const selectedNodes = selectionService.getSelectedNodes();

if (selectedGroups.size >= 2 || (selectedGroups.size >= 1 && selectedNodes.size > 0)) {
  groupService.createMainGroupFromSelection(
    Array.from(selectedGroups),
    Array.from(selectedNodes)
  );
}
```

#### Task 7.3: LayerLibrary Sync für Hierarchie
**Aufwand:** 1h  
**Dateien:** `src/core/services/logicgraph/LogicGraphGroupService.ts`, `src/core/services/logicgraph/CanvasSessionService.ts`

**Änderungen in `syncGroupToLayerLibrary()`:**
```typescript
metadata.groupData = {
  // ...existing
  parentGroupId: group.parentGroupId,
  childGroupIds: group.childGroupIds,
  depth: group.depth
};
```

**Änderungen in `loadGroupItem()`:**
```typescript
// Hierarchische Ladung: Erst Main Groups, dann Sub Groups
const sortedGroups = layerItems
  .filter(i => i.type === 'group')
  .sort((a, b) => {
    const depthA = a.metadata?.groupData?.depth ?? 0;
    const depthB = b.metadata?.groupData?.depth ?? 0;
    return depthA - depthB; // 0 (Main) vor 1 (Sub)
  });

for (const item of sortedGroups) {
  await this.loadGroupItem(item);
}
```

#### Task 7.4: Drag & Drop Layer Panel Integration
**Aufwand:** 1.5h  
**Dateien:** `src/core/ui/layers/LayersPanel.tsx`

**Implementierung:**
1. Drop-Handler für Group-auf-Group
2. Validierung: Depth-Check (keine Sub-Sub-Groups)
3. Falls Target keine Main Group: Erstelle neue Main Group
4. Falls Target Main Group: Add Child
5. Update LayerPanel Tree-View (eingerückte Children)

#### Task 7.5: Expand/Collapse für Main Groups
**Aufwand:** 1h  
**Dateien:** `src/core/services/logicgraph/LogicGraphGroupService.ts`, `src/core/ui/logic-graph/LogicGraphGroups.tsx`

**Implementierung:**
1. `toggleCollapse()` für Main Group: Collapse auch alle Child Groups
2. Rendering: Verstecke Child Group Frames wenn Main collapsed
3. originalWidth/Height berechnen mit Child Groups BoundingBox

#### Task 7.6: Unit Tests & Browser Validation
**Aufwand:** 1h  
**Test-Cases:**
1. ✅ STRG+G mit 2 Groups → Main Group erstellt
2. ✅ Reload → Hierarchie bleibt erhalten
3. ✅ Collision → Main Group an freien Platz verschoben
4. ✅ Depth Validation → Error bei Sub-Sub-Group Versuch
5. ✅ Expand/Collapse Main → Child Groups verborgen

### Geschätzter Gesamtaufwand
**7.5 Stunden** (ca. 1 Arbeitstag)

---

---

## 📋 Phase 4.5: Group Collapse/Expand Bug-Fixes (2025-11-27)

**Status:** ✅ GELÖST  
**Aufwand:** 8h  
**Dependencies:** Phase 4.1-4.4

### Problem-Analyse
1. **Collapsed Frame Position:** Nach F5 Reload war collapsed Frame Y-Position falsch (unterhalb Titelbar statt zentriert)
2. **Expand Frame Size:** Expand vergrößerte Frame nicht korrekt nach Reload (originalWidth/Height Fallback fehlte)
3. **Titlebar Horizontal Movement:** Bei collapsed Gruppe Drag bewegte sich Titelbar nur vertikal (originalX nicht aktualisiert)
4. **Double Node Shift:** Nodes wurden bei collapsed Gruppe Drag doppelt verschoben (Frame + Nodes)

### Implementierte Fixes

#### FIX 20: Frame Y-Position Pixel-Perfect
**Datei:** `src/core/services/logicgraph/GroupBoundsService.ts` Line 90  
**Problem:** Frame-Top war bei `minY - TOP_PADDING` statt `minY - 10`  
**Lösung:** Explizite Berechnung `y: minY - 10` für Titelbar-Frame Verbindung  
**Mathematik:** Titelbar SVG bottom bei `(y-20) + 10 = y-10` → Frame top muss auch bei `y-10` sein

#### FIX 21: Cumulative Node Drift Prevention
**Datei:** `src/core/services/logicgraph/LogicGraphGroupService.ts` Line 657-663  
**Problem:** Nodes drifteten inkrementell bei jedem Collapse/Expand Zyklus  
**Lösung:** `deltaX = 0, deltaY = 0` beim Expand (Nodes bleiben fix, Frame passt sich an)  
**Reason:** GroupBoundsService berechnet Frame um fixe Node-Positionen herum

#### FIX 22: originalX Update bei Collapsed Drag
**Datei:** `src/core/ui/logic-graph/LogicGraphGroups.tsx` Line 267-279  
**Problem:** Titelbar bewegte sich nur vertikal bei collapsed Gruppe Drag  
**Lösung:** `originalX` wird mit `deltaX` aktualisiert bei collapsed Gruppe  
**Code:**
```typescript
if ((currentGroup as any).collapsed && (currentGroup as any).originalX !== undefined) {
    updates.originalX = (currentGroup as any).originalX + deltaX;
}
```

#### FIX 23: Conditional Node Movement
**Datei:** `src/core/ui/logic-graph/LogicGraphGroups.tsx` Line 282-284  
**Problem:** Nodes wurden bei collapsed Gruppe Drag mit-verschoben → doppelte Verschiebung  
**Lösung:** Nodes NUR bei expanded Gruppe verschieben  
**Code:**
```typescript
if (currentGroup && !(currentGroup as any).collapsed) {
    nodesInGroup.forEach(node => { node.x += deltaX; node.y += deltaY; });
}
```

### Validierung
- ✅ TypeScript Compilation: 0 Errors
- ✅ Console-Ninja: No Runtime Errors
- ✅ Collapse: Titelbar position konstant, Frame zentriert
- ✅ F5 Persistence: Collapsed state erhalten
- ✅ Expand Fallback: originalWidth/Height wenn Graph leer
- ✅ Node Drag: Bounds korrekt mit variablen Höhen (getNodeDimensions)
- ✅ Multiple Collapse/Expand: Keine kumulative Drift
- ✅ Collapsed Drag: Titelbar horizontal + vertikal bewegbar
- ✅ Collapsed Drag: Nodes bleiben relativ zum Frame fix
- ✅ Expanded Drag: Nodes verschieben sich synchron mit Frame

### Gesamtaufwand
**21 Fixes in 8 Stunden** (FIX 1-23, davon FIX 20-23 kritisch)

---

**Erstellt:** 2025-11-26  
**Letztes Update:** 2025-11-27 (Phase 4.5 Collapse/Expand Fixes hinzugefügt)  
**Version:** 1.2  
**Status:** Phase 1-5 ✅ Complete, Phase 6 🔴 In Progress, Phase 7 🔴 Geplant

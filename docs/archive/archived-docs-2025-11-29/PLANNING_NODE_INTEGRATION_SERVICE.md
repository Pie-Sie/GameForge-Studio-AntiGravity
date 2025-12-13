# PLANUNG: Node Integration Service

## 🎯 Ziel
Auslagern wiederkehrender Node-Integration Properties und Logic in einen wiederverwendbaren Service.

## 📋 Was wird ausgelagert?

### 1. Node Mode Properties (Core)
```typescript
interface NodeConnectionConfig {
    nodeMode: 'manual' | 'combined' | 'separate';
    combinedNodeId?: string;
    currentValueNodeId?: string;
    maxValueNodeId?: string;
    // Manual Mode Fallbacks
    currentValue?: number;
    maxValue?: number;
}
```

### 2. Node Integration Service
```typescript
class NodeIntegrationService {
    /**
     * Get active node ID based on mode
     */
    getActiveNodeId(config: NodeConnectionConfig): string | null;
    
    /**
     * Subscribe to node value updates
     */
    subscribeToNode<T>(
        nodeId: string, 
        callback: (data: T) => void,
        eventBus: EventBus
    ): () => void; // Returns unsubscribe function
    
    /**
     * Get manual fallback value
     */
    getManualValue(config: NodeConnectionConfig): { current: number, max: number };
    
    /**
     * Validate node connection
     */
    validateConnection(config: NodeConnectionConfig): { isValid: boolean, error?: string };
}
```

### 3. Property Template Generator
```typescript
class NodePropertyTemplateService {
    /**
     * Get standard node mode properties for widget manifest
     */
    getNodeModeProperties(): PropertyDefinition[];
    
    /**
     * Get calculation method properties (for percentage/ratio widgets)
     */
    getCalculationMethodProperties(): PropertyDefinition[];
    
    /**
     * Get threshold properties (for color-coded widgets)
     */
    getThresholdProperties(): PropertyDefinition[];
}
```

---

## 🏗️ Architektur

### Service Files:
1. `src/core/services/NodeIntegrationService.ts` - Runtime logic
2. `src/core/services/NodePropertyTemplateService.ts` - Manifest templates
3. `src/core/services/NodeValidationService.ts` - Validation rules

### Widget Integration Pattern:
```typescript
// ✅ NEW: Widgets use NodeIntegrationService
import { NodeIntegrationService } from '../../services/NodeIntegrationService';

const MyWidget: React.FC<MyWidgetProps> = (props) => {
    const nodeService = NodeIntegrationService.getInstance();
    const [data, setData] = useState(null);
    
    useEffect(() => {
        // 1. Get active node ID
        const nodeId = nodeService.getActiveNodeId(props);
        
        if (!nodeId) {
            // Use manual values
            const manual = nodeService.getManualValue(props);
            setData(manual);
            return;
        }
        
        // 2. Subscribe to node
        const unsubscribe = nodeService.subscribeToNode(
            nodeId,
            setData,
            EventBus.getInstance()
        );
        
        return unsubscribe;
    }, [props.nodeMode, props.combinedNodeId, props.currentValueNodeId]);
    
    // Render logic...
};
```

---

## 📦 Betroffene Widgets

Folgende Widgets müssen migriert werden:

### Phase 1 (Immediate):
- ✅ **StatDisplayWidget** (bereits teilweise implementiert)
- ✅ **ProgressBarWidget** (nutzt 3-Mode System)
- ✅ **PercentageDisplayWidget** (nutzt 3-Mode System)

### Phase 2 (Später):
- ⏳ **IconButtonWidget** (geplant mit TriggerActionNode)
- ⏳ **EntityListWidget** (geplant mit QueryEntitiesNode)
- ⏳ **CharacterSheetWidget** (geplant mit StatCalculationNode)

---

## 🔄 Migration Steps

### Step 1: Create Services
- [ ] `NodeIntegrationService.ts` implementieren
- [ ] `NodePropertyTemplateService.ts` implementieren
- [ ] `NodeValidationService.ts` implementieren
- [ ] Unit Tests für alle Services schreiben

### Step 2: Update WidgetManifestService
- [ ] Replace hardcoded nodeMode properties mit `NodePropertyTemplateService.getNodeModeProperties()`
- [ ] Verify alle Widgets haben korrekte Properties

### Step 3: Migrate Widgets (One by One)
- [ ] **StatDisplayWidget** migrieren & testen
- [ ] **ProgressBarWidget** migrieren & testen
- [ ] **PercentageDisplayWidget** migrieren & testen

### Step 4: Documentation
- [ ] `docs/services/NODE_INTEGRATION_SERVICE.md` erstellen
- [ ] GEMINI.md aktualisieren (Rule hinzufügen)
- [ ] `WIDGET_DEVELOPMENT_GUIDELINES.md` aktualisieren
- [ ] Template Admin Dokumentation erstellen

### Step 5: Anwendungsarchitektur.json
- [ ] Eintrag für NodeIntegrationService
- [ ] Eintrag für NodePropertyTemplateService
- [ ] Eintrag für NodeValidationService

---

## 📝 Neue Regel für GEMINI.md

**RULE 20: Node Integration Service (PFLICHT ab Phase 1.2)**

Alle Widgets mit Node-Verbindung MÜSSEN den `NodeIntegrationService` verwenden:

```typescript
// ❌ FALSCH: Manuelle Node-Integration in jedem Widget
useEffect(() => {
    if (!nodeId) return;
    eventBus.subscribe(`node:value:${nodeId}`, handleUpdate);
    // ...
}, [nodeId]);

// ✅ RICHTIG: NodeIntegrationService verwenden
useEffect(() => {
    const nodeId = NodeIntegrationService.getInstance().getActiveNodeId(props);
    if (!nodeId) return;
    const unsubscribe = NodeIntegrationService.getInstance().subscribeToNode(
        nodeId, handleUpdate, eventBus
    );
    return unsubscribe;
}, [props.nodeMode, props.combinedNodeId]);
```

**Warum:**
- DRY Principle: Keine Code-Duplikation
- Consistency: Einheitliches Verhalten
- Testing: Zentrale Test-Suite
- Maintenance: Bugfixes an EINER Stelle

**Widget Manifest:**
```typescript
// ❌ FALSCH: Hardcoded Properties
properties: [
    { name: 'nodeMode', type: 'select', ... },
    { name: 'combinedNodeId', type: 'string', ... },
    // ...
]

// ✅ RICHTIG: Template Service verwenden
properties: [
    ...NodePropertyTemplateService.getInstance().getNodeModeProperties(),
    // Widget-spezifische Properties
    { name: 'label', type: 'string', ... }
]
```

---

## 🎯 Success Criteria

- [ ] Alle Widgets verwenden NodeIntegrationService
- [ ] Keine Node-Integration-Logic in Widget-Components (nur Service-Calls)
- [ ] WidgetManifestService nutzt NodePropertyTemplateService
- [ ] Documentation für Template Admins vorhanden
- [ ] Unit Tests für alle Services (>90% Coverage)
- [ ] Anwendungsarchitektur.json vollständig aktualisiert
- [ ] GEMINI.md enthält Rule 20

---

## 📚 Weitere Service-Kandidaten

Nach erfolgreichem Node Integration Service analysieren:

1. **Style Management Service:**
   - Standard color schemes (dark/light theme)
   - Standard sizing presets (small/medium/large)
   - Standard spacing presets

2. **Validation Service:**
   - Input validation für Widget Properties
   - Type checking
   - Range validation

3. **Event Handling Service:**
   - Standard onClick/onChange Patterns
   - Keyboard shortcuts
   - Touch gestures

---

**Status:** 📋 PLANNED  
**Priorität:** 🔥 HIGH (nach StatDisplayWidget W1.1 completion)  
**Aufwand:** ~8h (Implementation + Migration + Testing + Documentation)

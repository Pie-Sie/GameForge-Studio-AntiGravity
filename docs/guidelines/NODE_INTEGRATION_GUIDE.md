# Widget Development: Node Integration Guide

**ERSTELLT:** 2025-01-12  
**STATUS:** PFLICHT für alle Widgets mit Logic Graph Node-Verbindung  
**ZWECK:** Definiert Standards für Widget Properties, die Node IDs referenzieren

---

## 🎯 REGEL: Node-Selector für alle `*NodeId` Properties

**PFLICHT bei Widget-Erstellung:**
- **JEDE** Property, die eine Node-ID referenziert, MUSS mit `nodeid` enden (case-insensitive: `nodeId`, `nodeID`, `combinedNodeId`, etc.)
- **Property Type:** `type: 'string'` (NICHT `'node-selector'` - das erkennt der Inspector automatisch!)
- **Auto-Detection:** `WidgetInspector.tsx` erkennt `*nodeid` Pattern (case-insensitive) und rendert automatisch `<NodeSelector>` Dropdown

**⚠️ CASE-INSENSITIVE:** Inspector prüft `key.toLowerCase().endsWith('nodeid')` → funktioniert mit `nodeId`, `nodeID`, `combinedNodeId`, etc.

---

## 📋 Widget-Typen mit Node-Integration

### **1. SIMPLE NODE CONNECTION (Empfohlen für neue Widgets)**

**Use Case:** Widget zeigt Output von EINEM Node an  
**Beispiel:** `DisplayNodeValueWidget`

```typescript
export const WIDGET_MANIFEST: WidgetManifest = {
    id: 'display-node-value',
    name: 'Display Node Value',
    properties: [
        { 
            name: 'nodeId',  // ✅ Endet mit 'NodeId' → NodeSelector wird automatisch gerendert!
            type: 'string',  // ✅ Type 'string' (NICHT 'node-selector')
            label: 'Node ID', 
            defaultValue: '', 
            description: 'ID of the Logic Graph node providing the value to display.' 
        },
        // ... weitere Properties
    ]
};
```

**Widget Component:**
```typescript
const DisplayNodeValueWidget: React.FC<Props> = ({ nodeId, label, unit, ... }) => {
    const [value, setValue] = useState<number | string>(0);
    const [isConnected, setIsConnected] = useState(false);

    useEffect(() => {
        if (!nodeId) {
            setIsConnected(false);
            return;
        }

        setIsConnected(true);
        const eventBus = EventBus.getInstance();

        const handleUpdate = (data: any) => {
            setValue(data.value);
        };

        eventBus.subscribe(`node:value:${nodeId}`, handleUpdate);
        return () => eventBus.unsubscribe(`node:value:${nodeId}`, handleUpdate);
    }, [nodeId]);

    return (
        <div>
            {isConnected ? <span>{value}</span> : <p>⚠️ No Node connected</p>}
        </div>
    );
};
```

---

### **2. 3-MODE SYSTEM (Komplex, für fortgeschrittene Widgets)**

**Use Case:** Widget kann mit 0, 1 oder 2 Nodes arbeiten  
**Beispiel:** `ProgressBarWidget`, `PercentageDisplayWidget`

**Modi:**
- **manual:** Static values (keine Node-Verbindung)
- **combined:** EINE Node liefert current + max (z.B. `CalculateStatNode`)
- **separate:** ZWEI Nodes (current-Node + max-Node)

```typescript
export const WIDGET_MANIFEST: WidgetManifest = {
    id: 'progress-bar',
    name: 'Progress Bar',
    properties: [
        { 
            name: 'nodeMode', 
            type: 'select', 
            label: 'Node Mode', 
            defaultValue: 'manual', 
            options: ['manual', 'combined', 'separate'],
            description: 'How the progress bar connects to Logic Graph nodes.' 
        },
        { 
            name: 'combinedNodeId',  // ✅ Wird nur bei nodeMode='combined' angezeigt
            type: 'string', 
            label: 'Combined Node ID', 
            defaultValue: '', 
            description: 'ID of the node providing both current and max (e.g., CalculateStatNode).' 
        },
        { 
            name: 'currentValueNodeId',  // ✅ Wird nur bei nodeMode='separate' angezeigt
            type: 'string', 
            label: 'Current Value Node ID', 
            defaultValue: '', 
            description: 'ID of the node providing current value.' 
        },
        { 
            name: 'maxValueNodeId',  // ✅ Wird nur bei nodeMode='separate' angezeigt
            type: 'string', 
            label: 'Max Value Node ID', 
            defaultValue: '', 
            description: 'ID of the node providing max value.' 
        },
        // ... weitere Properties
    ]
};
```

**Widget Component:**
```typescript
const ProgressBarWidget: React.FC<Props> = ({ 
    nodeMode, 
    combinedNodeId, 
    currentValueNodeId, 
    maxValueNodeId,
    currentValue,  // Fallback für manual mode
    maxValue,      // Fallback für manual mode
    ...
}) => {
    const [current, setCurrent] = useState(currentValue);
    const [max, setMax] = useState(maxValue);

    useEffect(() => {
        const eventBus = EventBus.getInstance();

        if (nodeMode === 'combined' && combinedNodeId) {
            const handleUpdate = (data: any) => {
                setCurrent(data.currentValue);
                setMax(data.maxValue);
            };
            eventBus.subscribe(`node:state:${combinedNodeId}`, handleUpdate);
            return () => eventBus.unsubscribe(`node:state:${combinedNodeId}`, handleUpdate);
        }

        if (nodeMode === 'separate' && currentValueNodeId && maxValueNodeId) {
            const handleCurrentUpdate = (data: any) => setCurrent(data.value);
            const handleMaxUpdate = (data: any) => setMax(data.value);
            
            eventBus.subscribe(`node:value:${currentValueNodeId}`, handleCurrentUpdate);
            eventBus.subscribe(`node:value:${maxValueNodeId}`, handleMaxUpdate);
            
            return () => {
                eventBus.unsubscribe(`node:value:${currentValueNodeId}`, handleCurrentUpdate);
                eventBus.unsubscribe(`node:value:${maxValueNodeId}`, handleMaxUpdate);
            };
        }
    }, [nodeMode, combinedNodeId, currentValueNodeId, maxValueNodeId]);

    const percentage = (current / max) * 100;

    return <div>...</div>;
};
```

---

## 🔍 WidgetInspector Auto-Detection Logik

**Location:** `src/core/ui/WidgetInspector.tsx` (Lines 81-128)

**Ablauf:**
1. **Property Check:** `prop.type === 'string' && key.toLowerCase().endsWith('nodeid')` ← **CASE-INSENSITIVE!**
2. **nodeMode Detection:**
   - **Kein `nodeMode` Property?** → NodeSelector IMMER anzeigen (Simple Connection)
   - **Hat `nodeMode` Property?** → Visibility based on `nodeMode` value:
     - `nodeMode='combined'` → Nur `combinedNodeId` anzeigen
     - `nodeMode='separate'` → Nur `currentValueNodeId` + `maxValueNodeId` anzeigen
     - `nodeMode='manual'` → Keine Node-Properties anzeigen
3. **Filter Nodes (optional):**
   - `combinedNodeId` → Nur `CalculateStatNode` Typ anzeigen
   - `currentValueNodeId`/`maxValueNodeId` → Alle Nodes anzeigen

---

## ✅ CHECKLISTE: Neues Widget mit Node-Integration

### **PFLICHT-SCHRITTE:**

1. **Widget Manifest:**
   - [ ] Property name endet mit `nodeid` (case-insensitive: `nodeId`, `nodeID`, `combinedNodeId`, etc.)
   - [ ] Property type = `'string'` (NICHT `'node-selector'`)
   - [ ] Label + Description klar definiert
   - [ ] DefaultValue = `''` (leerer String)

2. **Widget Component:**
   - [ ] useState für `isConnected` Status (zeige Warning wenn keine Node)
   - [ ] useEffect mit EventBus Subscription (`node:value:${nodeId}`)
   - [ ] Cleanup-Function: `eventBus.unsubscribe()` im useEffect return
   - [ ] Warning-UI: `⚠️ No Node connected` wenn `nodeId` leer oder ungültig

3. **Testing:**
   - [ ] Inspector öffnen → Node ID Property hat Dropdown (nicht Text-Input!)
   - [ ] Dropdown zeigt verfügbare Nodes aus Logic Graph
   - [ ] Node auswählen → Widget aktualisiert Wert automatisch
   - [ ] Node löschen/ändern → Widget zeigt Warning

4. **Dokumentation:**
   - [ ] `docs/widgets/WIDGET_NAME.md` erstellen
   - [ ] Node Integration Section mit EventBus Topics dokumentieren
   - [ ] Beispiel-Screenshot: Inspector mit Node Selector Dropdown

---

## 🚫 HÄUFIGE FEHLER

### **❌ FALSCH: Property Type 'node-selector'**
```typescript
{ name: 'nodeId', type: 'node-selector', ... } // ❌ Type existiert nicht!
```
**RICHTIG:**
```typescript
{ name: 'nodeId', type: 'string', ... } // ✅ Inspector erkennt Pattern automatisch
```

---

### **❌ FALSCH: Property name endet NICHT mit 'nodeid'**
```typescript
{ name: 'node', type: 'string', ... } // ❌ Inspector rendert Text-Input
{ name: 'nodeID', type: 'number', ... } // ❌ Type muss 'string' sein!
```
**RICHTIG:**
```typescript
{ name: 'nodeId', type: 'string', ... } // ✅ Endet mit 'nodeid' (case-insensitive) → NodeSelector
{ name: 'nodeID', type: 'string', ... } // ✅ Auch OK (case-insensitive)
{ name: 'combinedNodeId', type: 'string', ... } // ✅ camelCase mit 'NodeId'
```

---

### **❌ FALSCH: Kein EventBus Cleanup**
```typescript
useEffect(() => {
    eventBus.subscribe(`node:value:${nodeId}`, handleUpdate);
    // ❌ Kein return! Memory Leak!
}, [nodeId]);
```
**RICHTIG:**
```typescript
useEffect(() => {
    eventBus.subscribe(`node:value:${nodeId}`, handleUpdate);
    return () => eventBus.unsubscribe(`node:value:${nodeId}`, handleUpdate); // ✅
}, [nodeId]);
```

---

### **❌ FALSCH: Keine 'No Node connected' Warning**
```typescript
return <div>{value}</div>; // ❌ User sieht nicht, dass Node fehlt
```
**RICHTIG:**
```typescript
return (
    <div>
        {isConnected ? <span>{value}</span> : <p style={{ color: '#ff6b6b' }}>⚠️ No Node connected</p>}
    </div>
);
```

---

## 📚 Beispiel-Widgets

### **Simple Connection:**
- ✅ `DisplayNodeValueWidget` - Generic node value display
- ✅ Zeigt ANY node output (number/string)
- ✅ Nur 1 Property: `nodeId`

### **3-Mode System:**
- ✅ `ProgressBarWidget` - HP/XP Bar mit 3 Modi
- ✅ `PercentageDisplayWidget` - Text-only Percentage
- ✅ Properties: `nodeMode`, `combinedNodeId`, `currentValueNodeId`, `maxValueNodeId`

---

## 🔗 Verwandte Dokumentation

- **Node Output Categories:** `docs/NODE_OUTPUT_CATEGORIES.md` - Welche Node-Typen existieren?
- **EventBus Topics:** `docs/EVENT_BUS_TOPICS.md` - Alle verfügbaren Events
- **Widget Development Guidelines:** `WIDGET_DEVELOPMENT_GUIDELINES.md` - Allgemeine Widget-Regeln
- **Self-Manifest System:** `docs/SELF_MANIFEST_MIGRATION.md` - Widget Manifest Struktur

---

## 📝 FAZIT

**EINFACHE REGEL:**
1. Property name endet mit `nodeid` (case-insensitive) → Auto-NodeSelector ✅
2. Property type = `'string'` → Inspector erkennt automatisch ✅
3. EventBus Subscription + Cleanup → Widget reaktiv ✅
4. Warning UI → User weiß, dass Node fehlt ✅

**KEIN manueller Code nötig!** Inspector handhabt alles automatisch wenn Property-Name korrekt ist (endet mit `nodeid`, egal ob `nodeId`, `nodeID`, `combinedNodeId`, etc.).

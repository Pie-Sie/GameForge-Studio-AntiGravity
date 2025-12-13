# Phase 5: Inspector Integration für LayersPanel & Canvas Selection

**Status:** ✅ COMPLETED  
**Start:** 2025-11-26  
**Ende:** 2025-11-27  
**Aufwand:** 2h (tatsächlich)  

---

## 🎯 ZIEL

Inspector zeigt Properties für LayersPanel- UND Canvas-Selektionen.

**Features:**
1. **Selection Source Tracking:** Unterscheide LayersPanel vs. Canvas Selektion
2. **LayersPanel Selection:** Inspector zeigt Layer Item Properties (editierbar)
3. **Canvas Selection:** Inspector zeigt Canvas Node Properties (editierbar)
4. **Property Sync:** Änderungen an Layer Properties propagieren zu Canvas (falls geladen)

---

## 📋 TASKS

### ✅ Task 5.1: LayersPanel Selection Events (BEREITS VORHANDEN)

**Status:** ✅ COMPLETED (bereits implementiert)

LayersPanel sendet bereits:
- `layer:node-selected` mit `{ nodeId, ctrlKey, shiftKey }`
- `layer:group-selected` mit `{ groupId, ctrlKey, shiftKey }`

**Location:** `src/core/ui/LayersPanel.tsx` Line 306-311

---

### 🔄 Task 5.2: Inspector Event Subscriptions

**Status:** 🔄 IN PROGRESS

**Änderungen:**
- NodeInspectorPanel (oder neuer LayerInspectorPanel) subscribed zu:
  - `layer:node-selected`
  - `layer:group-selected`
  - `logicgraph:node-selected` (Canvas Selection)

**Implementation:**
```typescript
useEffect(() => {
    const eventBus = EventBus.getInstance();
    
    const unsubNodeSelected = eventBus.subscribe('layer:node-selected', (payload) => {
        const layerItem = layerLibrary.getItem(payload.nodeId);
        if (layerItem) {
            setSelectedLayerItem(layerItem);
            setSelectionSource('layers-panel');
        }
    });
    
    const unsubGroupSelected = eventBus.subscribe('layer:group-selected', (payload) => {
        const layerItem = layerLibrary.getItem(payload.groupId);
        if (layerItem) {
            setSelectedLayerItem(layerItem);
            setSelectionSource('layers-panel');
        }
    });
    
    return () => {
        unsubNodeSelected();
        unsubGroupSelected();
    };
}, []);
```

---

### 📋 Task 5.3: Layer Item Property Display

**Status:** 📋 PLANNED

**UI Layout:**
```
┌─ Inspector ─────────────────┐
│ Layer Item Properties       │
│ ─────────────────────────── │
│ Name: [Add Node #1       ]  │
│ Type: Node                  │
│ Status: ✓ ON / ○ LIB        │
│                             │
│ Metadata:                   │
│ ├─ nodeType: AddNode        │
│ ├─ x: 100                   │
│ ├─ y: 200                   │
│ └─ properties: {...}        │
│                             │
│ Canvas ID: node-xyz789      │
│ Layer ID: layer-node-abc123 │
└─────────────────────────────┘
```

**Editable Fields:**
- Name (Text Input)
- Metadata Properties (JSON Editor oder Key-Value Liste)

---

### 📋 Task 5.4: Property Sync zu Canvas

**Status:** 📋 PLANNED

**Flow:**
```typescript
// User ändert Layer Item Name
const handleNameChange = (newName: string) => {
    layerLibrary.updateItem(layerItemId, { name: newName });
    
    // Wenn Node auf Canvas ist → Canvas Node updaten
    const canvasId = canvasSession.getCanvasIdForLayerItem(layerItemId);
    if (canvasId) {
        const canvasNode = graph.nodes.get(canvasId);
        if (canvasNode) {
            // Update Canvas Node Property (falls vorhanden)
            // z.B. canvasNode.label = newName;
        }
    }
};
```

---

### 📋 Task 5.5: Canvas Selection zu Inspector

**Status:** 📋 PLANNED

**Änderungen:**
- LogicGraphPanel sendet `logicgraph:node-selected` bei Canvas-Klick
- Inspector zeigt Canvas Node + Layer Item Properties

**Event Schema:**
```typescript
eventBus.publish('logicgraph:node-selected', {
    canvasId: 'node-xyz789',
    layerItemId: 'layer-node-abc123', // Mapping von CanvasSession
    source: 'canvas'
});
```

---

## 📁 FILES TO CHANGE

1. **src/core/ui/debug/NodeInspectorPanel.tsx**
   - Add EventBus subscriptions
   - Display Layer Item Properties
   - Property edit handlers

2. **src/core/ui/LogicGraphPanel.tsx** (oder LogicGraphNodes.tsx)
   - Send `logicgraph:node-selected` bei Node Click
   - Include layerItemId mapping

3. **src/core/services/logicgraph/LayerLibraryService.ts**
   - Add `updateMetadata()` method (falls nicht vorhanden)

---

## ✅ VALIDATION

**Test-Schritte:**
1. LayersPanel → Node klicken → Inspector zeigt Layer Item Properties
2. Inspector → Name ändern → LayerLibrary updated
3. Canvas → Node klicken → Inspector zeigt Canvas + Layer Properties
4. Inspector → Property ändern → Canvas Node updates (falls geladen)
5. Multi-Select → Inspector zeigt "Multiple items selected"

---

## 🎉 MILESTONE

**Completion Criteria:**
- ✅ LayersPanel Selection → Inspector zeigt Properties
- ✅ Canvas Selection → Inspector zeigt Properties
- ✅ Property Sync funktioniert bidirektional
- ✅ Keine Console Errors
- ✅ User kann Layer Item Namen editieren
- ✅ Canvas→LayersPanel Highlight-Sync implementiert (beide IDs im Selection-Set)
- ✅ Crash-Fix: Verwaiste Handler-Referenzen entfernt
- ✅ Output-Protokoll in GEMINI.md präzisiert

---

## 📝 NOTES

- NodeInspectorPanel ist aktuell nur für Debug (Node Execution Monitoring)
- Eventuell neues Panel: `LayerInspectorPanel.tsx` für Layer Item Properties
- Oder NodeInspectorPanel umbenennen zu `PropertiesInspectorPanel.tsx`

**Empfehlung:** Neues Panel `LayerInspectorPanel.tsx` erstellen (Separation of Concerns)

# Logic Graph Connection System - Tutorial

## 📋 Überblick

Das Logic Graph Connection System ermöglicht Template Admins, Nodes visuell zu verbinden und komplexe Logik zu erstellen. Dieses Tutorial erklärt Schritt-für-Schritt wie das System funktioniert.

---

## 🎯 Wichtige Konzepte

### 1. **Nodes**
Nodes sind Funktions-Bausteine (z.B. AddNode, GetStatNode, IfElseNode).
- **Input Ports** (links): Empfangen Daten
- **Output Ports** (rechts): Senden Daten

### 2. **Connections**
Connections sind Verbindungen zwischen Nodes (Output → Input).
- Blau gerenderte Linien zwischen Nodes
- Transportieren Daten von einem Node zum nächsten

### 3. **+ Symbol (Connection Menu)**
Erscheint auf Connection-Linien, ermöglicht das Einfügen neuer Nodes ZWISCHEN bestehenden Connections.

---

## 🚀 DEMO: Wie man Connections erstellt

### **AKTUELLER STATUS (Phase 1.6):**
❌ **KEINE automatische Connection beim Drag & Drop!**
✅ **Connections müssen MANUELL erstellt werden** (kommt in Phase 1.7+)

### **Warum keine Auto-Connections?**
In Phase 1.6 fokussieren wir uns auf:
1. ✅ Node Palette (Drag & Drop Nodes)
2. ✅ Connection Menu (+ Symbol System)
3. ⏳ Connection Validator (Port Type Checking) - Task 5
4. ⏳ Connection Dragging (Manuelles Verbinden) - Task 6

**Connection Creation kommt in Task 6: LogicGraphViewport Erweiterungen**

---

## 📖 TUTORIAL: Connection Menu (+ Symbol System)

### **Schritt 1: Test-Setup (TEMPORÄR für Demo)**

Da wir noch keine manuellen Connections erstellen können, erstellen wir **temporär** ein Test-Setup mit Code:

```typescript
// TEMPORÄRER TEST-CODE (wird in Phase 1.7 durch UI ersetzt)
// Füge das in LogicGraphPanel.tsx nach dem useState hinzu:

useEffect(() => {
    // Create two AddNodes for testing
    const node1 = createNode('AddNode', 100, 100);
    const node2 = createNode('AddNode', 400, 100);
    
    if (node1 && node2) {
        graph.addNode(node1);
        graph.addNode(node2);
        
        // Get ports
        const node1Output = Array.from(node1.outputs.values())[0];
        const node2Input = Array.from(node2.inputs.values())[0];
        
        // Create connection
        const connection = new Connection(
            node1.id,
            node1Output.id,
            node2.id,
            node2Input.id
        );
        
        graph.addConnection(connection);
        setNodeCount(graph.nodes.size);
        setConnectionCount(graph.connections.size);
    }
}, []);
```

### **Schritt 2: + Symbol finden**

1. **Logic Graph Tab** öffnen
2. Du siehst:
   - ✅ Zwei AddNodes (blau/grau Rechtecke)
   - ✅ Blaue Linie zwischen den Nodes (Connection)
   - ✅ **+ Symbol** (blauer Kreis mit weißem +) an der **Mitte der Linie**

### **Schritt 3: + Symbol klicken**

1. Klicke auf das **+ Symbol**
2. **Context Menu** öffnet sich:
   ```
   Insert Node
   ───────────────
   Math
     Add
     Subtract
     Multiply
     Divide
   Stat
     Get Stat
     Set Stat
     Calculate Stat
   Logic
     If/Else
     Compare
   Value
     Single Value
     Multi Value
   ```

### **Schritt 4: Node einfügen**

1. Wähle **"Multiply"** aus dem Math-Menü
2. **Erwartetes Ergebnis:**
   - MultiplyNode erscheint **zwischen** den beiden AddNodes
   - **Alte Connection verschwindet**
   - **Zwei neue Connections:**
     - AddNode1 → MultiplyNode
     - MultiplyNode → AddNode2
   - **Console Log:**
     ```
     [ConnectionMenu] Inserted MultiplyNode between [id1] and [id2]
     ```

### **Schritt 5: Weitere Nodes einfügen**

1. Klicke + Symbol auf **neuer Connection** (AddNode1 → Multiply)
2. Wähle **"Get Stat"**
3. **Ergebnis:**
   - GetStatNode wird eingefügt
   - Kette: AddNode1 → GetStatNode → MultiplyNode → AddNode2

---

## 🔍 Visuelles Debugging

### **Was du SEHEN solltest:**

```
┌─────────┐          ┌─────────┐          ┌─────────┐
│ AddNode │─────[+]──│ Multiply│─────[+]──│ AddNode │
│    1    │          │  Node   │          │    2    │
└─────────┘          └─────────┘          └─────────┘
     ↑                     ↑                     ↑
   Node             + Symbol               Connection
  (grau/blau)     (blauer Kreis)          (blaue Linie)
```

### **Browser DevTools Console:**

1. **F12** → Console öffnen
2. **Erwartete Logs:**
   ```
   [NodePalette] Drag started: AddNode
   [ConnectionMenu] Inserted MultiplyNode between [uuid1] and [uuid2]
   ```

---

## ❌ BEKANNTE LIMITATIONEN (Phase 1.6)

### **1. Keine manuelle Connection Creation**
- ❌ Kann NICHT mit Maus Ports verbinden
- ❌ Keine Drag & Drop zwischen Ports
- ⏳ Kommt in **Task 6: LogicGraphViewport Erweiterungen**

### **2. Einige Nodes existieren nicht**
Diese Nodes sind im Menu, aber **nicht implementiert**:
- ❌ SubtractNode
- ❌ MultiplyNode
- ❌ DivideNode
- ❌ GetStatNode
- ❌ SetStatNode (existiert, aber nicht in nodeFactory.ts registriert)
- ❌ CompareNode
- ❌ SingleValueNode
- ❌ MultiValueNode

**Wenn du diese auswählst → Error in Console:**
```
[ConnectionMenu] Failed to create node type: MultiplyNode
```

### **3. Connection Rendering ist simpel**
- Nur straight lines (keine Bezier-Kurven)
- Hardcoded Port-Positionen
- Keine Hover-States

### **4. Keine Port-Type-Validation**
- ⏳ Kommt in **Task 5: Connection Validator**
- Aktuell: ALLE Connections erlaubt (auch invalide)

---

## 🎯 WAS FUNKTIONIERT (Phase 1.6)

✅ **Node Palette Tab** (Sidebar "Nodes")
✅ **Drag & Drop Nodes** auf Viewport
✅ **Connection Rendering** (blaue Linien)
✅ **+ Symbol System** (Connection Menu)
✅ **Auto-Insert Logic** (Node zwischen Connections einfügen)
✅ **Context Menu** (Kategorisierte Node-Auswahl)
✅ **Graph Management** (addNode, removeConnection, addConnection)

---

## 🚀 NÄCHSTE SCHRITTE (Phase 1.6 Remaining)

### **Task 5: Connection Validator** (NEXT)
- Port Type Checking (number/exec/string)
- Visual Feedback (rote Linie = invalid, grüne = valid)
- Error Messages im Inspector

### **Task 6: LogicGraphViewport Erweiterungen**
- **Connection Dragging** (Manuell Ports verbinden!)
- Snap-to-Port Logic
- Zoom & Pan Controls
- Live Node Updates (EventBus)
- Bezier-Kurven für Connections

---

## 🐛 TROUBLESHOOTING

### **Problem: + Symbol nicht sichtbar**

**Ursache:** Keine Connections vorhanden
**Lösung:** Temporären Test-Code hinzufügen (siehe Schritt 1)

### **Problem: "Failed to create node type"**

**Ursache:** Node nicht in nodeFactory.ts registriert
**Lösung:** Wähle nur diese Nodes:
- ✅ AddNode
- ✅ IfElseNode
- ✅ CalculateStatNode
- ✅ OnCollisionEventNode
- ✅ OnKeyPressEventNode
- ✅ ModifyHealthActionNode
- ✅ CreateEntityActionNode
- ✅ DestroyEntityActionNode
- ✅ GetComponentValueNode
- ✅ SetComponentValueNode
- ✅ CounterNode

### **Problem: Connections nicht sichtbar**

**Ursache:** Keine Connections im Graph
**Lösung:**
1. Check Console: `graph.connections.size` sollte > 0 sein
2. Falls 0: Temporären Test-Code hinzufügen

### **Problem: Node wird nicht eingefügt**

**Check Console Errors:**
```javascript
// Expected:
[ConnectionMenu] Inserted AddNode between [id1] and [id2]

// Error:
[ConnectionMenu] Failed to create node type: XYZ
[ConnectionMenu] New node XYZ has no input/output ports
```

**Lösung:**
- Node hat keine Ports → Bug im Node-Code
- Node existiert nicht → Wähle anderen Node

---

## 📚 CODE-REFERENZ

**Relevante Files:**
- `src/core/ui/graph/ConnectionMenu.tsx` - + Symbol & Context Menu
- `src/core/ui/LogicGraphPanel.tsx` - Connection Rendering
- `src/core/ui/LogicGraphNodePalette.tsx` - Node Palette
- `src/core/graph/Connection.ts` - Connection Model
- `src/core/graph/Graph.ts` - Graph Management
- `src/core/graph/nodeFactory.ts` - Node Registry

**Tests:**
- `tests/unit/ConnectionMenu.test.tsx` - 8/8 passing

---

## ✅ VALIDIERUNG

**Erfolgs-Kriterien:**
1. ✅ + Symbol sichtbar auf Connection-Linie
2. ✅ Click öffnet Context Menu
3. ✅ Menu zeigt Kategorien (Math, Stat, Logic, Value)
4. ✅ Node-Auswahl fügt Node zwischen Connections ein
5. ✅ Alte Connection verschwindet, zwei neue erscheinen
6. ✅ Console Log bestätigt Insertion

**Test-Checklist:**
- [ ] Node Palette Tab sichtbar in Sidebar
- [ ] Nodes per Drag & Drop auf Viewport ziehbar
- [ ] Connection-Linie zwischen Nodes sichtbar (blau, 2px)
- [ ] + Symbol auf Connection-Linie sichtbar (blauer Kreis)
- [ ] + Click öffnet Context Menu
- [ ] AddNode aus Menu auswählbar
- [ ] Node wird zwischen Connections eingefügt
- [ ] Console zeigt Success-Log

---

## 🎓 ZUSAMMENFASSUNG

**Phase 1.6 Status:**
- ✅ Node Palette als Sidebar Tab
- ✅ Connection Menu (+ Symbol System)
- ⏳ Connection Validator (Task 5)
- ⏳ Manual Connection Creation (Task 6)

**Template Admin Workflow (aktuell möglich):**
1. Nodes aus Palette ziehen
2. (Temporär) Test-Code für Connections verwenden
3. + Symbol auf Connection klicken
4. Node aus Menu auswählen
5. Node wird automatisch eingefügt

**Template Admin Workflow (zukünftig - Task 6):**
1. Nodes aus Palette ziehen
2. **Output Port eines Nodes klicken & ziehen**
3. **Input Port eines anderen Nodes anklicken**
4. **Connection wird erstellt**
5. + Symbol für weitere Einfügungen nutzen

# FIX 58: Grupprahmen nach Collapse > F5 > Expand

## 🐛 BUG BESCHREIBUNG

**Symptom:**
1. Gruppe kollabieren (Collapse)
2. F5 (Page Reload)
3. Gruppe expandieren (Expand)
4. **PROBLEM:** Rahmen hat falsche Höhe (50px zu viel)
5. Nach Refresh-Button → Rahmen korrekt

**Root Cause:**
- Beim Collapse werden `nodeOffsets` mit **aktuellen Node-Dimensionen** gespeichert
- Nach F5 laden sich Nodes neu aus localStorage
- Beim Expand berechnet `toggleCollapse()` Bounds aus **gespeicherten nodeOffsets**
- **ABER:** nodeOffsets können veraltetes BOTTOM_PADDING haben (30px statt 80px)
- Differenz: 80 - 30 = **50px zu viel**

## 🔧 LÖSUNG: FIX 58

### Implementierung

**Datei:** `src/core/services/logicgraph/LogicGraphGroupService.ts`

**Zeile 708-732:** `toggleCollapse()` Expand-Branch

**VORHER (FALSCH):**
```typescript
// Berechne aus localStorage nodeOffsets (veraltete Dimensionen!)
const descriptors = allNodes.map(nodeData => {
    const storedHeight = offsetData?.height ?? 80;
    const estimatedPorts = Math.round((storedHeight - 30) / 36);
    return { x, y, inputsCount: estimatedPorts, outputsCount: estimatedPorts };
});
const calculatedBounds = boundsService.calculateBoundsFromDescriptors(descriptors, 30);
```

**NACHHER (KORREKT):**
```typescript
// FIX 58: Hole Nodes aus LIVE Graph für aktuelle Dimensionen
if (graph?.nodes && group.nodeIds) {
    const liveNodes = Array.from(graph.nodes.values()) as NodeBase[];
    const calculatedBounds = boundsService.calculateBoundsFromNodes(
        group.nodeIds,
        liveNodes,
        30
    );
    console.log('[FIX 58] Expand: Bounds from LIVE nodes', {
        groupName: group.name,
        bounds: calculatedBounds
    });
    finalBounds = calculatedBounds;
}
```

### Warum funktioniert das?

1. **Nach F5:** Nodes sind im Graph geladen (durch FIX 57)
2. **Bei Expand:** Holen wir Nodes aus `graph.nodes.values()`
3. **Berechnung:** `calculateBoundsFromNodes()` nutzt `getNodeDimensions()` für **aktuelle** Höhen
4. **Ergebnis:** Bounds mit korrektem BOTTOM_PADDING = 80px

## 📊 ZUSAMMENHANG MIT ANDEREN FIXES

### FIX 57 (Voraussetzung)
- Korrigiert Bounds **NACH** `restoreCanvas()` in ServiceLifecycleManager
- Stellt sicher dass Nodes im Graph geladen sind
- **OHNE FIX 57:** FIX 58 würde leere Nodes finden

### FIX 55 (Deaktiviert)
- Versuchte Bounds VOR createGroup() zu korrigieren
- **Problem:** Nodes noch nicht vollständig geladen
- **Ersetzt durch:** FIX 57 + FIX 58

### FIX 47 (Ursprung)
- BOTTOM_PADDING von 30 auf 80 erhöht
- **Problem:** Alte Groups in localStorage haben 30px gespeichert
- **Lösung:** FIX 57 (Reload) + FIX 58 (Expand)

## 🧪 TESTING

### Manueller Test

**Szenario 1: Expanded Group nach F5**
1. Öffne Logic Graph mit expanded Group
2. F5 (Reload)
3. ✅ **ERWARTUNG:** Rahmen sofort korrekt (FIX 57)

**Szenario 2: Collapsed Group nach F5 > Expand**
1. Kollabiere Gruppe (Click on Title)
2. F5 (Reload)
3. Expandiere Gruppe (Click on Title)
4. ✅ **ERWARTUNG:** Rahmen sofort korrekt (FIX 58)

**Szenario 3: Refresh Button**
1. Beliebiger Zustand
2. Click Refresh Button
3. ✅ **ERWARTUNG:** Immer korrekt (bereits getestet)

### Automatischer Test

**Console Log Check:**
```javascript
// Nach Expand sollte erscheinen:
[FIX 58] Expand: Bounds from LIVE nodes {groupName: "Group 1", bounds: {...}}
```

**Test-Function:**
```javascript
window.GameForge.testExpandBounds()
// Output:
// ✅ Height korrekt! (kein HEIGHT MISMATCH)
```

## 📝 HINWEISE FÜR ENTWICKLER

### localStorage vs Datenbank

**WICHTIG:** GameForge Studio nutzt **localStorage**, KEINE Datenbank!

**Speicher-Struktur:**
```typescript
// Groups
localStorage['gfs-groups:default-project'] = JSON.stringify([
    {
        id: "group-123",
        x: 100, y: 50,
        width: 400, height: 429,  // <- Kann veraltetes BOTTOM_PADDING haben!
        collapsed: false,
        nodeIds: ["node-1", "node-2"],
        nodeOffsets: {
            "node-1": { absX: 120, absY: 80, height: 102 }  // <- Veraltete Höhe!
        }
    }
])

// Nodes
localStorage['gfs-nodes:default-project'] = JSON.stringify([
    { id: "node-1", x: 120, y: 80, type: "Add" }
])
```

**Problem:**
- Groups mit altem BOTTOM_PADDING = 30 gespeichert
- Nach Update (BOTTOM_PADDING = 80) haben sie 50px zu viel

**Lösung:**
- FIX 57: Korrigiert beim Laden
- FIX 58: Korrigiert beim Expand

### Browser Simple Refresh

**Statt PowerShell Script:**
```typescript
// In VS Code Copilot:
open_simple_browser("http://localhost:3000/")
// → Öffnet/Refreshed automatisch
```

**Vorteile:**
- Kein PS1-File nötig
- Kein Prozess läuft weiter
- Integriert in VS Code

## 🎯 ABSCHLUSS-STATUS

### ✅ Gelöste Probleme
1. Rahmen nach F5 korrekt (FIX 57)
2. Rahmen nach Collapse > F5 > Expand korrekt (FIX 58)
3. Refresh Button funktioniert (FIX 54)
4. Test verwendet korrektes BOTTOM_PADDING = 80
5. Logger-System funktioniert

### ⚠️ Bekannte Einschränkungen
- Alte Groups in localStorage behalten falsche Werte bis nächster Reload/Expand
- Migration auf BOTTOM_PADDING = 80 erfolgt lazy (on-demand)

### 🔮 Zukünftige Verbesserungen
- Optionale Migration: localStorage-Scan + Batch-Update aller Groups
- Versionierung: `gfs-version` Key für Breaking Changes
- Validation: Startup-Check für inkonsistente Bounds

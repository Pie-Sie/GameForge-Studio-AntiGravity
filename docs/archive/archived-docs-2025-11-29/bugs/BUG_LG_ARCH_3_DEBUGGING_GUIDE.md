# BUG-LG-ARCH-3 Debugging Guide

**Datum:** 2025-11-24  
**Status:** 🟡 DEBUGGING IN PROGRESS  
**Bugs:** BUG-LG-ARCH-3-1 (Status Badge) + BUG-LG-ARCH-3-2 (RMB Menu)

---

## 📋 ÜBERBLICK

Zwei User Testing Bugs in LayersPanel (Phase LG-ARCH-3):

1. **BUG-LG-ARCH-3-1:** Status-Badge nicht sichtbar
2. **BUG-LG-ARCH-3-2:** RMB Context Menu funktioniert nicht

---

## 🔧 IMPLEMENTIERTE DEBUG-MASSNAHMEN

### 1. Console.log Debugging (LayersPanel.tsx)

**Component Mount Logging:**
```typescript
React.useEffect(() => {
    console.log('[LayersPanel] Component mounted');
    console.log('[LayersPanel] - LayerLibrary items:', layerLibrary.getAllItems().length);
    console.log('[LayersPanel] - Canvas loaded items:', canvasSession.getLoadedItems().length);
    console.log('[LayersPanel] - Groups:', groups.length);
    console.log('[LayersPanel] - Nodes:', nodes.length);
}, []);
```

**renderStatusBadge Logging:**
```typescript
const renderStatusBadge = (layerItemId: string) => {
    const isLoaded = canvasSession.isLoaded(layerItemId);
    
    // DEBUG LOG
    console.log(`[LayersPanel] renderStatusBadge(${layerItemId}): isLoaded=${isLoaded}`);
    
    return <span>...</span>;
};
```

**Load/Unload Handler Logging:**
```typescript
const handleLoadToCanvas = (layerItemId: string) => {
    console.log(`[LayersPanel] handleLoadToCanvas called: ${layerItemId}`);
    // ... rest
};

const handleUnloadFromCanvas = (layerItemId: string) => {
    console.log(`[LayersPanel] handleUnloadFromCanvas called: ${layerItemId}`);
    // ... rest
};
```

### 2. Visual Fixes (BUG-LG-ARCH-3-1)

**BEFORE:**
```typescript
fontSize: 9,           // Too small!
padding: '2px 6px',    // Too small!
marginLeft: 4
```

**AFTER:**
```typescript
fontSize: 11,                                  // Increased for visibility
padding: '3px 8px',                            // Larger badge
borderRadius: 4,
marginLeft: 6,
boxShadow: '0 1px 3px rgba(0,0,0,0.3)',       // Shadow for depth
display: 'inline-block'                        // Force rendering
```

### 3. SystemTestPanel Integration

**Neuer Tab:** SystemTestPanel → "🐛 BUG Tests"

**Features:**
- Test-Anleitung (Step-by-Step)
- Expected Console Logs (Code-Beispiele)
- Visual Check Buttons:
  - "🔍 Check Status Badges (DOM Inspection)"
  - "🐛 Test RMB Context Menu"
- DOM Inspection Tools

---

## 🧪 TEST-ANLEITUNG

### Schritt 1: Browser öffnen
```bash
# Browser Simple Browser öffnet sich automatisch
http://localhost:3000
```

### Schritt 2: DevTools öffnen
- **F12** drücken
- Tab: **Console**

### Schritt 3: Logic Graph Editor öffnen
- Öffne GameForge Studio
- Navigiere zu Logic Graph Editor
- LayersPanel sollte links sichtbar sein

### Schritt 4: Console Logs prüfen

**Expected Logs:**
```
[LayersPanel] Component mounted
[LayersPanel] - LayerLibrary items: 0 (oder X)
[LayersPanel] - Canvas loaded items: 0 (oder Y)
[LayersPanel] - Groups: Z
[LayersPanel] - Nodes: N
```

**Wenn Items vorhanden:**
```
[LayersPanel] renderStatusBadge(layer-node-abc123): isLoaded=true
[LayersPanel] renderStatusBadge(layer-group-def456): isLoaded=false
```

### Schritt 5: BUG-LG-ARCH-3-1 Test (Status Badge)

**Visual Check:**
1. Schaue nach 🟢/📚 Badges neben Gruppen/Nodes
2. Badge sollte **sichtbar** sein (11px fontSize, nicht zu klein)
3. Badge sollte **Box Shadow** haben (besser erkennbar)
4. Badge Color: 🟢 = #4caf50 (grün), 📚 = #666 (grau)

**DOM Inspection (SystemTestPanel):**
1. Öffne Admin Dashboard → System Test Panel
2. Tab: "🐛 BUG Tests"
3. Button: "🔍 Check Status Badges (DOM Inspection)"
4. Check Console für Badge Details (fontSize, color, display, etc.)

**Possible Issues:**
- ❌ No badges rendered → `renderStatusBadge()` not called
- ❌ Badge too small → fontSize < 10px
- ❌ Badge hidden → display: none, visibility: hidden
- ❌ Items array empty → No items to render badges for

### Schritt 6: BUG-LG-ARCH-3-2 Test (RMB Context Menu)

**Manual Test:**
1. Right-Click auf Gruppe im LayersPanel
2. **Expected:** Custom Context Menu mit "Load to Canvas" / "Unload from Canvas"
3. **Actual (if bug):** Browser Standard Menu (Copy, Inspect, etc.)

**Console Check:**
```
Expected Console Logs:
[LayersPanel] handleLoadToCanvas called: layer-group-xxx
[LayersPanel] ✓ Loaded item layer-group-xxx to canvas

OR (if bug):
(No logs → Handler not triggered)
```

**SystemTestPanel Test:**
1. Tab: "🐛 BUG Tests"
2. Button: "🐛 Test RMB Context Menu"
3. Alert erscheint mit Anleitung
4. Right-Click auf Gruppe
5. Check Console für Handler-Logs

**KRITISCHE ERKENNTNIS:**
⚠️ **ROOT CAUSE:** LayersPanel.tsx hat **KEINE onContextMenu Handler** implementiert!
- Handler-Funktionen existieren (Line 230-245)
- ABER: Kein JSX mit `onContextMenu` Property
- **LÖSUNG:** RMB Handler im Group Item JSX hinzufügen

---

## 🔍 DIAGNOSETOOL: SystemTestPanel

### Zugriff:
1. Admin Dashboard öffnen
2. Tab: "System Test Panel"
3. Subtab: "🐛 BUG Tests"

### Features:

#### 1. Test Anleitung
- Step-by-Step Guide
- Expected Console Logs
- Visual Check Kriterien

#### 2. DOM Inspection Buttons

**"Check Status Badges":**
- Findet alle Badge-Elemente im DOM
- Logged Style-Properties (fontSize, color, etc.)
- Identifiziert Visibility-Issues

**"Test RMB Context Menu":**
- Manuelle Test-Anleitung
- Alert mit Instructions
- Console Logging Guide

---

## 📊 EXPECTED VS. ACTUAL

### BUG-LG-ARCH-3-1 (Status Badge)

| Expected | Actual (if bug) |
|----------|-----------------|
| 🟢/📚 Badge sichtbar | Badge nicht sichtbar |
| fontSize: 11px | fontSize: 9px (zu klein) |
| Box Shadow vorhanden | Kein Shadow |
| Console: renderStatusBadge() logs | Keine Logs |

### BUG-LG-ARCH-3-2 (RMB Context Menu)

| Expected | Actual (if bug) |
|----------|-----------------|
| Custom Context Menu | Browser Standard Menu |
| "Load to Canvas" Option | Copy, Inspect, etc. |
| Console: handleLoadToCanvas() logs | Keine Logs |
| `e.preventDefault()` called | Browser Menu erscheint |

---

## 🛠️ NEXT STEPS (FIX IMPLEMENTATION)

### BUG-LG-ARCH-3-1 Fix Status:
✅ **PARTIALLY FIXED**
- Badge Size erhöht (9px → 11px)
- Padding erhöht (2px 6px → 3px 8px)
- Box Shadow hinzugefügt
- display: inline-block erzwungen

⏳ **PENDING USER VALIDATION**
- User muss bestätigen dass Badge jetzt sichtbar ist
- Möglicherweise weitere Adjustments nötig

### BUG-LG-ARCH-3-2 Fix Required:
❌ **NOT FIXED YET**
- Root Cause identifiziert: onContextMenu Handler fehlt in JSX
- **TODO:** Implementiere RMB Handler auf Group Items

**Implementation Plan:**
```tsx
// In Group Item JSX (LayersPanel.tsx):
<div 
    style={...styles.groupItem}
    onContextMenu={(e) => {
        e.preventDefault(); // Block browser menu
        e.stopPropagation();
        
        console.log(`[LayersPanel] RMB clicked on group ${g.id}`);
        
        // Show custom context menu
        const isLoaded = canvasSession.isLoaded(g.id);
        
        if (isLoaded) {
            handleUnloadFromCanvas(g.id);
        } else {
            handleLoadToCanvas(g.id);
        }
    }}
>
    {/* Group content */}
</div>
```

---

## 📝 CHANGELOG

**2025-11-24:**
- ✅ Console.log Debugging implementiert (LayersPanel.tsx)
- ✅ Badge Visual Fixes (fontSize, padding, shadow)
- ✅ SystemTestPanel BUG Tests Tab erstellt
- ✅ DOM Inspection Tools hinzugefügt
- ✅ Root Cause für BUG-LG-ARCH-3-2 identifiziert
- ⏳ User Testing ausstehend

---

## 🔗 RELATED FILES

- `src/core/ui/LayersPanel.tsx` - Main Component (Debugging implementiert)
- `src/core/services/logicgraph/LayerLibraryService.ts` - Persistent Layer Items
- `src/core/services/logicgraph/CanvasSessionService.ts` - Runtime Canvas State
- `src/core/ui/admin/SystemTestPanel.tsx` - BUG Tests Tab
- `src/core/services/debug/tests/BugLGArch3Test.ts` - Automated Test Suite
- `sup-todo.md` - Bug Tracking (Status Updates)
- `LOGIC_GRAPH_2_LAYER_ARCHITECTURE.md` - Architecture Overview

---

**Status:** 🟡 DEBUGGING PHASE  
**Next:** User Validation + BUG-LG-ARCH-3-2 onContextMenu Implementation

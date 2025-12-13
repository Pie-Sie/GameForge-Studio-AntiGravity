# 🐛 BUG-LG-ARCH-3: Status-Badge & RMB Context Menu (Phase LG-ARCH-3)

**Created:** 2025-11-23  
**Status:** 🔴 OPEN - User Testing Required  
**Priorität:** HIGH 🔥  
**Phase:** LG-ARCH-3 (LayersPanel Refactoring - 2-Layer Logic Graph Architecture)

---

## 📋 PROBLEM DESCRIPTION

Nach Implementation von Phase LG-ARCH-3 Part 1 (Status-Badge + Context Menu System) wurden **2 kritische Bugs** vom User gemeldet:

### Bug 1: Status-Badge nicht sichtbar
**User Report:** "kein Status-Badge prüfen zu sehen (Waurm library oder meintest du layer panel?)"  
**Expected:** Sichtbarer Badge mit 🟢 Canvas (grün) oder 📚 Library (grau) neben jedem Item  
**Actual:** Badge möglicherweise nicht gerendert ODER nicht visuell erkennbar

**CRITICAL DETAIL:** User-Formulierung deutet auf Verwirrung hin: "library" vs "layer panel"  
→ Vermutlich Badge wird gerendert, aber nicht verstanden WO/WIE der Status gezeigt wird

### Bug 2: RMB Context Menu funktioniert nicht
**User Report:** "RMB in Layerpanel keine Wirkung es wid nur Browser Optionen angezeigt (untersuchen ...)"  
**Expected:** Right-Mouse-Button (RMB) auf Item → Toggle Load/Unload (ohne Browser-Menü)  
**Actual:** Browser Standard-Kontextmenü erscheint (kein Custom-Handler)

**CRITICAL:** `e.preventDefault()` fehlt möglicherweise ODER Event-Handler nicht registriert

---

## 🔍 ROOT CAUSE ANALYSIS

### Bug 1: Status-Badge Visibility

#### Hypothesis 1: Badge wird gerendert, aber zu klein/unsichtbar
**Evidence:**
- `renderStatusBadge()` implementiert (LayersPanel.tsx Line 251-265)
- Badge Style: `fontSize: 9px, padding: 2px 6px, borderRadius: 3px`
- Farben: Green (#4caf50) für Canvas, Gray (#666) für Library
**Possible Cause:** `fontSize: 9px` zu klein bei High-DPI Displays

#### Hypothesis 2: Badge Position falsch (außerhalb Viewport)
**Evidence:**
- Badge wird mit `marginLeft: 4` rechts neben Item-Name platziert
- Container Style: `display: flex, alignItems: center, justifyContent: space-between`
**Possible Cause:** `justifyContent: space-between` drückt Badge ans Ende, möglicherweise außerhalb sichtbaren Bereichs bei schmalen Panels

#### Hypothesis 3: Badge wird nicht aufgerufen (Code-Path Issue)
**Evidence:**
- Implementierung vorhanden, aber User sieht NICHTS
**Test:** Console.log im `renderStatusBadge()` hinzufügen

#### Hypothesis 4: User erwartet Badge an anderer Stelle
**Evidence:** User-Frage "Waurm library oder meintest du layer panel?"  
**Interpretation:** User erwartet möglicherweise Badge:
1. Im Logic Graph Canvas (nicht nur LayersPanel)
2. Als SEPARATE Layer Library Ansicht (nicht integriert)
**Tatsächlich:** Badge ist NUR im LayersPanel (LeftSidebar) sichtbar

### Bug 2: RMB Context Menu

#### Hypothesis 1: `e.preventDefault()` fehlt
**Evidence:**
```tsx
// Current Implementation (LayersPanel.tsx Line ~280-290)
onContextMenu={(e) => {
    e.preventDefault();
    e.stopPropagation();
    const isLoaded = canvasSession.isLoaded(id);
    if (isLoaded) {
        handleUnloadFromCanvas(id);
    } else {
        handleLoadToCanvas(id);
    }
}}
```
**Status:** ✅ `e.preventDefault()` IS PRESENT in code

#### Hypothesis 2: Event-Handler nicht registriert (JSX Rendering Issue)
**Possible Cause:**
- React Component Update nicht triggered nach LayerLibrary Changes
- `onContextMenu` prop überschrieben durch Parent-Component
- Event Bubbling verhindert Custom-Handler

#### Hypothesis 3: Browser Security Policy blockiert Custom Context Menu
**Evidence:** Modern Browsers (Chrome 100+) können Custom Context Menus blockieren  
**Test:** Console.error in Browser DevTools checken

#### Hypothesis 4: CanvasSessionService.isLoaded() returns immer false
**Evidence:**
- Wenn `isLoaded()` false → handleLoadToCanvas()
- Wenn `isLoaded()` true → handleUnloadFromCanvas()
**Possible Cause:** LayerLibrary nicht initialisiert, ProjectId fehlt

---

## 🧪 DEBUGGING STEPS

### Phase 1: Badge Visibility Testing (Browser)
1. **Visual Inspection:**
   - Open http://localhost:3001
   - Navigate to Logic Graph Tab
   - Open LayersPanel (LeftSidebar)
   - Create 1 Node
   - **Expected:** Badge 📚 Library (grau) rechts neben Node-Name
   - **Actual:** [USER TO REPORT]

2. **Console.log Debugging:**
   ```tsx
   const renderStatusBadge = (layerItemId: string) => {
       const isLoaded = canvasSession.isLoaded(layerItemId);
       console.log('[LayersPanel] renderStatusBadge', { layerItemId, isLoaded }); // ADD THIS
       const badgeStyle = { ... };
       return <span style={badgeStyle}>...</span>;
   };
   ```

3. **DOM Inspection:**
   - Browser DevTools → Elements Tab
   - Search for `badge` or `🟢` Emoji
   - Check if element exists but hidden (CSS `display: none`, `visibility: hidden`)

### Phase 2: RMB Context Menu Testing (Browser)
1. **Manual Test:**
   - Create Node in LayersPanel
   - Right-click on Node
   - **Expected:** No Browser Menu, Node loads to Canvas
   - **Actual:** [USER TO REPORT]

2. **Console.log Debugging:**
   ```tsx
   onContextMenu={(e) => {
       console.log('[LayersPanel] onContextMenu triggered', { e, target: e.target }); // ADD THIS
       e.preventDefault();
       e.stopPropagation();
       const isLoaded = canvasSession.isLoaded(id);
       console.log('[LayersPanel] isLoaded', isLoaded); // ADD THIS
       if (isLoaded) {
           handleUnloadFromCanvas(id);
       } else {
           handleLoadToCanvas(id);
       }
   }}
   ```

3. **Service State Check:**
   ```tsx
   const handleLoadToCanvas = (layerItemId: string) => {
       console.log('[LayersPanel] handleLoadToCanvas', layerItemId); // ADD THIS
       const item = canvasSession.loadItem(layerItemId);
       console.log('[LayersPanel] loadItem result', item); // ADD THIS
       if (item) {
           console.log(`Loaded item ${layerItemId} to canvas`);
       } else {
           console.warn(`Failed to load item ${layerItemId} to canvas`);
       }
   };
   ```

---

## 🛠️ POTENTIAL FIXES

### Fix 1: Badge Visibility Improvements
```tsx
const renderStatusBadge = (layerItemId: string) => {
    const isLoaded = canvasSession.isLoaded(layerItemId);
    const badgeStyle: React.CSSProperties = {
        fontSize: 11, // INCREASED from 9px
        padding: '3px 8px', // INCREASED padding
        borderRadius: 4,
        fontWeight: 'bold',
        backgroundColor: isLoaded ? '#4caf50' : '#666',
        color: '#fff',
        marginLeft: 8, // INCREASED spacing
        boxShadow: '0 1px 3px rgba(0,0,0,0.3)', // ADDED shadow for visibility
    };
    
    return (
        <span 
            style={badgeStyle} 
            title={isLoaded ? 'Loaded in Canvas (🟢)' : 'Only in Library (📚)'} // ADDED tooltip
        >
            {isLoaded ? '🟢' : '📚'}
        </span>
    );
};
```

### Fix 2: RMB Context Menu Debugging
```tsx
onContextMenu={(e) => {
    console.log('[DEBUG] RMB Context Menu triggered', { 
        target: e.target, 
        currentTarget: e.currentTarget,
        layerItemId: id 
    });
    
    e.preventDefault(); // Prevent default browser menu
    e.stopPropagation(); // Prevent event bubbling
    
    const isLoaded = canvasSession.isLoaded(id);
    console.log('[DEBUG] isLoaded status:', isLoaded);
    
    if (isLoaded) {
        console.log('[DEBUG] Unloading from Canvas...');
        handleUnloadFromCanvas(id);
    } else {
        console.log('[DEBUG] Loading to Canvas...');
        handleLoadToCanvas(id);
    }
}}
```

### Fix 3: Ensure Services Initialized
```tsx
// LayersPanel.tsx - Check services on mount
React.useEffect(() => {
    console.log('[LayersPanel] Services initialized:', {
        layerLibrary: !!layerLibrary,
        canvasSession: !!canvasSession,
        projectId: projectId
    });
    
    if (!projectId) {
        console.error('[LayersPanel] ❌ ProjectId missing! Services not initialized!');
    }
}, [layerLibrary, canvasSession, projectId]);
```

---

## 📝 USER VALIDATION CHECKLIST

**Nach Browser-Test:**
- [ ] Badge sichtbar bei JEDEM Node/Group in LayersPanel?
- [ ] Badge zeigt korrekten Status (📚 initial, 🟢 nach Load)?
- [ ] Badge-Text lesbar (Größe/Kontrast OK)?
- [ ] RMB öffnet KEIN Browser-Menü?
- [ ] RMB wechselt Status (📚 → 🟢 → 📚)?
- [ ] Console-Logs zeigen Event-Handler Aufrufe?
- [ ] Keine Console-Errors im Browser?

---

## 🔗 RELATED FILES

**Implementation:**
- `src/core/ui/LayersPanel.tsx` (Line 30-35: Services Init, Line 251-265: renderStatusBadge, Line ~280-290: onContextMenu)
- `src/core/services/logicgraph/CanvasSessionService.ts` (loadItem, unloadItem, isLoaded)
- `src/core/services/logicgraph/LayerLibraryService.ts` (getAllItems, markAsLoaded, markAsUnloaded)

**Tests:**
- `tests/unit/CanvasSessionService.test.ts` (18/18 tests passing)
- `tests/unit/LayerLibraryService.test.ts` (23/23 tests passing)

**Documentation:**
- `docs/architecture/2_LAYER_LOGIC_GRAPH_ARCHITECTURE.md`
- `docs/workflows/TASK_EXECUTION_PROTOCOL.md` (Browser Testing Section)

---

## 🎯 NEXT STEPS

1. **User Testing (CRITICAL):**
   - User öffnet http://localhost:3001
   - User testet Badge Visibility + RMB Context Menu
   - User reportet Findings (Screenshot + Console-Logs)

2. **If Bug 1 (Badge) persists:**
   - Add Console.log in `renderStatusBadge()`
   - DOM Inspection (DevTools Elements Tab)
   - Implement Fix 1 (Increased Size + Shadow)

3. **If Bug 2 (RMB) persists:**
   - Add Console.log in `onContextMenu` handler
   - Check Browser Security Settings (allow Custom Context Menus)
   - Verify `e.preventDefault()` executes

4. **If BOTH bugs persist:**
   - Hypothesis: LayersPanel Component NOT re-rendering after Service Changes
   - Fix: Force re-render mit `setLayoutRevision(prev => prev + 1)` nach Load/Unload

---

## 📊 STATUS TRACKING

| Phase | Status | Notes |
|-------|--------|-------|
| LG-ARCH-1: LayerLibraryService | ✅ Complete | 23/23 tests passing |
| LG-ARCH-2: CanvasSessionService | ✅ Complete | 18/18 tests passing |
| LG-ARCH-3 Part 1: Status-Badge + Context Menu | 🔴 BUGS REPORTED | User Testing Required |
| LG-ARCH-3 Part 2: Data Source Migration | ⏳ Paused | Waiting for Part 1 Fix |

**Estimated Fix Time:** 30-60 minutes (after User Testing completes)  
**Risk Level:** LOW (Isolated UI Issue, no Service Logic Changes required)

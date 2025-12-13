# 🔄 Task Continuation Guide: Phase LG-ARCH-3 Debugging

**Session:** 2025-11-23 (Late Evening)  
**Status:** Implementation Complete / User Testing Pending  
**Bugs:** 2 Critical Issues Reported  
**Next Session:** Debugging + User Validation

---

## 📋 QUICK START (Next Session)

### Step 1: Status Check
```bash
# Terminal
cd C:\Users\GF-Laptop\OneDrive\Apps\GameForge-Studio
npm run dev  # Should start on Port 3001
```

### Step 2: Open Browser
```typescript
// VS Code: Ctrl+Shift+P → "Simple Browser: Show"
// URL: http://localhost:3001
```

### Step 3: Navigate to Logic Graph
- Click "Logic Graph" Tab (Main UI)
- Open LayersPanel (LeftSidebar - Should be visible by default)

---

## 🐛 BUGS TO INVESTIGATE

### Bug 1: Status-Badge Nicht Sichtbar
**User Quote:** "kein Status-Badge prüfen zu sehen (Waurm library oder meintest du layer panel?)"

**Test Steps:**
1. Create 1 Node (any type) in Logic Graph Canvas
2. Look at LayersPanel (LeftSidebar) - Node should appear
3. **Expected:** Badge 📚 Library (gray) RECHTS NEBEN Node-Name
4. **Actual:** [USER TO REPORT]

**Debugging Code (Add to LayersPanel.tsx Line 252):**
```tsx
const renderStatusBadge = (layerItemId: string) => {
    const isLoaded = canvasSession.isLoaded(layerItemId);
    console.log('[DEBUG] renderStatusBadge', { layerItemId, isLoaded }); // ADD THIS
    const badgeStyle: React.CSSProperties = { ... };
    return <span style={badgeStyle}>...</span>;
};
```

**Console.log Expected Output:**
```
[DEBUG] renderStatusBadge { layerItemId: "layer-node-123", isLoaded: false }
```

### Bug 2: RMB Context Menu Funktioniert Nicht
**User Quote:** "RMB in Layerpanel keine Wirkung es wid nur Browser Optionen angezeigt"

**Test Steps:**
1. Right-click on Node in LayersPanel
2. **Expected:** NO Browser Context Menu, Node loads to Canvas (Badge → 🟢 Canvas)
3. **Actual:** Browser Standard Context Menu appears

**Debugging Code (Add to LayersPanel.tsx Line ~282):**
```tsx
onContextMenu={(e) => {
    console.log('[DEBUG] onContextMenu triggered', { target: e.target, layerItemId: id }); // ADD THIS
    e.preventDefault(); // Should prevent browser menu
    e.stopPropagation();
    const isLoaded = canvasSession.isLoaded(id);
    console.log('[DEBUG] isLoaded status:', isLoaded); // ADD THIS
    if (isLoaded) {
        console.log('[DEBUG] Unloading from Canvas...'); // ADD THIS
        handleUnloadFromCanvas(id);
    } else {
        console.log('[DEBUG] Loading to Canvas...'); // ADD THIS
        handleLoadToCanvas(id);
    }
}}
```

**Console.log Expected Output:**
```
[DEBUG] onContextMenu triggered { target: HTMLDivElement, layerItemId: "layer-node-123" }
[DEBUG] isLoaded status: false
[DEBUG] Loading to Canvas...
[LayersPanel] Loaded item layer-node-123 to canvas
```

---

## 🔍 ROOT CAUSE HYPOTHESES

### Bug 1: Badge Visibility
1. **Too Small:** fontSize: 9px → Increase to 11px
2. **Outside Viewport:** justifyContent: space-between → Badge pushed out of view
3. **Not Rendered:** Code-Path Issue → Check if renderStatusBadge() is called
4. **Wrong Location:** User expects Badge in Canvas, NOT LayersPanel

### Bug 2: RMB Context Menu
1. **e.preventDefault() Not Executing:** Code-Path Issue
2. **Event-Handler Not Registered:** JSX Rendering Issue (Component not re-rendering)
3. **Browser Security:** Chrome/Edge blocks Custom Context Menus
4. **Services Not Initialized:** CanvasSessionService.isLoaded() returns false

---

## 🛠️ FIXES TO APPLY (After Debugging)

### Fix 1: Badge Size + Shadow (If Badge Invisible)
```tsx
// LayersPanel.tsx Line 252-265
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
        boxShadow: '0 1px 3px rgba(0,0,0,0.3)', // ADDED shadow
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

### Fix 2: RMB Handler Verification (If RMB Not Working)
```tsx
// LayersPanel.tsx - Service Init Check on Mount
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

### Fix 3: Force Re-Render After Load/Unload
```tsx
// LayersPanel.tsx Line 235-249
const handleLoadToCanvas = (layerItemId: string) => {
    console.log('[LayersPanel] handleLoadToCanvas', layerItemId);
    const item = canvasSession.loadItem(layerItemId);
    if (item) {
        console.log(`Loaded item ${layerItemId} to canvas`);
        setLayoutRevision(prev => prev + 1); // FORCE RE-RENDER
    } else {
        console.warn(`Failed to load item ${layerItemId} to canvas`);
    }
};

const handleUnloadFromCanvas = (layerItemId: string) => {
    console.log('[LayersPanel] handleUnloadFromCanvas', layerItemId);
    const canvasItemId = canvasSession.getCanvasIdForLayerItem(layerItemId);
    if (canvasItemId) {
        const success = canvasSession.unloadItem(canvasItemId);
        if (success) {
            console.log(`Unloaded item ${layerItemId} from canvas`);
            setLayoutRevision(prev => prev + 1); // FORCE RE-RENDER
        }
    }
};
```

---

## 📂 FILE LOCATIONS (Quick Reference)

### Primary Files
- **LayersPanel:** `src/core/ui/LayersPanel.tsx` (Line 30-35: Services, Line 235-265: Badge + Load/Unload)
- **LeftSidebar:** `src/core/ui/LeftSidebar.tsx` (Line 58: projectId prop passing)

### Service Files
- **LayerLibraryService:** `src/core/services/logicgraph/LayerLibraryService.ts`
- **CanvasSessionService:** `src/core/services/logicgraph/CanvasSessionService.ts`

### Documentation
- **Bug Analysis:** `docs/bugs/BUG_LG_ARCH_3_STATUS_BADGE_RMB.md` (Complete Debugging Guide)
- **Phase Status:** `docs/phases/PHASE_LG_ARCH_3_LAYERSPANEL_REFACTORING.md`
- **Repository Status:** `docs/repository/REPOSITORY_STATUS_2025_11_23.md`

---

## ✅ VALIDATION CHECKLIST

**After Applying Fixes:**
- [ ] Badge sichtbar? (Size, Placement, Color)
- [ ] Badge zeigt korrekten Status? (📚 → 🟢 → 📚)
- [ ] RMB öffnet KEIN Browser-Menü?
- [ ] RMB wechselt Status? (Load/Unload Toggle)
- [ ] Console-Logs zeigen Event-Handler Aufrufe?
- [ ] Keine Console-Errors?
- [ ] Services korrekt initialisiert? (projectId vorhanden)

---

## 🔄 WORKFLOW (Step-by-Step)

### Phase 1: User Testing (Browser)
1. Start Dev Server: `npm run dev`
2. Open Browser: http://localhost:3001
3. Navigate to Logic Graph Tab
4. Create 1 Node
5. **TEST:** Badge sichtbar? RMB funktioniert?
6. **REPORT:** Screenshot + Console-Logs

### Phase 2: Console.log Debugging (VS Code)
1. Add Console.log to `renderStatusBadge()` (Line 252)
2. Add Console.log to `onContextMenu` handler (Line ~282)
3. Add Console.log to `handleLoadToCanvas` / `handleUnloadFromCanvas` (Line 235-249)
4. Save File (Vite HMR should reload)
5. Repeat Test in Browser
6. **ANALYZE:** Console Output in Browser DevTools

### Phase 3: Fix Implementation
1. If Badge invisible → Apply Fix 1 (Size + Shadow)
2. If RMB not working → Apply Fix 2 (Service Init Check) + Fix 3 (Force Re-Render)
3. Save Files
4. Test in Browser
5. **VALIDATE:** All Checklist Items

### Phase 4: Git Commit (After Validation)
```bash
git add .
git commit -m "feat(logic-graph): Phase LG-ARCH-3 Part 1 - Status-Badge + RMB Context Menu

- Added Status-Badge System to LayersPanel (🟢 Canvas / 📚 Library)
- Implemented RMB Context Menu for Load/Unload Toggle
- Integrated LayerLibraryService + CanvasSessionService
- Bugfix: Increased Badge Size (9px → 11px) + Added Shadow
- Bugfix: Force Re-Render after Load/Unload

Tests: 41/41 Unit Tests passing
Browser: Validated (Badge Visible + RMB Working)
"

git push origin main
```

---

## 🎯 SUCCESS CRITERIA

**Phase LG-ARCH-3 Part 1 Complete When:**
- [x] Services Implemented (LayerLibrary + CanvasSession)
- [x] Unit Tests Passing (41/41)
- [x] TypeScript Compilation Clean
- [ ] Badge Visible in Browser ← **PENDING**
- [ ] RMB Context Menu Working ← **PENDING**
- [ ] No Console Errors ← **PENDING**
- [ ] User Validates Functionality ← **PENDING**

**Estimated Remaining Time:** 1-2h (Debugging + Testing + Validation)

---

## 📞 CONTACT POINTS

**If Stuck:**
1. Check `docs/bugs/BUG_LG_ARCH_3_STATUS_BADGE_RMB.md` (Complete Debugging Guide)
2. Review `docs/phases/PHASE_LG_ARCH_3_LAYERSPANEL_REFACTORING.md` (Implementation Details)
3. Re-read Service Tests: `tests/unit/CanvasSessionService.test.ts` (18/18 passing)
4. Consult TASK_EXECUTION_PROTOCOL.md (Browser Testing Section)

**Emergency Rollback:**
```bash
git restore src/core/ui/LayersPanel.tsx src/core/ui/LeftSidebar.tsx
npm run dev
```

---

**Prepared For:** Next Development Session  
**Status:** Ready for User Testing + Debugging  
**Priority:** HIGH 🔥 (Blocking Part 2 Implementation)

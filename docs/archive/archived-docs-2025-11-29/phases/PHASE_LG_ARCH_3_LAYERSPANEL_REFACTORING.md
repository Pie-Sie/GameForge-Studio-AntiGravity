# 🏗️ Phase LG-ARCH-3: LayersPanel Refactoring (2-Layer Architecture)

**Created:** 2025-11-23  
**Status:** 🟡 IN PROGRESS - Part 1 Complete / User Testing Required  
**Phase:** LG-ARCH-3 (LayersPanel UI Integration)  
**Duration:** ~8h (4h Implementation + 2h Testing + 2h Bug Fixing)

---

## 📋 PHASE OVERVIEW

**Ziel:** LayersPanel als UI für 2-Layer Logic Graph Architecture (LayerLibrary + CanvasSession)

**2 Sub-Phases (Incremental Approach):**
1. **Part 1 (COMPLETE):** Status-Badge + RMB Context Menu (Load/Unload Toggle)
2. **Part 2 (PAUSED):** Complete Data Source Migration (Props → LayerLibraryService)

**Status:** Part 1 Implementation Complete, User Testing Pending  
**Blocker:** 2 Bugs reported by User (Status-Badge not visible + RMB not working)

---

## 🎯 REQUIREMENTS

### Part 1: Status-Badge + Context Menu System
**Purpose:** Minimal UI Integration ohne Breaking Changes (Props bleiben aktiv)

**Features:**
1. **Status-Badge:** Zeigt Canvas-Status neben jedem Item
   - 🟢 Canvas (grün #4caf50) = Item ist im Canvas geladen
   - 📚 Library (grau #666) = Item nur in LayerLibrary

2. **RMB Context Menu:** Right-Mouse-Button zum Toggle Load/Unload
   - Click auf ungeladenes Item → Load to Canvas
   - Click auf geladenes Item → Unload from Canvas
   - `e.preventDefault()` verhindert Browser Context Menu

3. **Service Integration:**
   - LayerLibraryService: `getAllItems()`, `getItem()`, `markAsLoaded()`, `markAsUnloaded()`
   - CanvasSessionService: `loadItem()`, `unloadItem()`, `isLoaded()`, `getCanvasIdForLayerItem()`

### Part 2: Complete Data Source Migration (PAUSED)
**Purpose:** LayerLibraryService as PRIMARY data source (replace Props)

**Changes:**
- **Current:** Groups/Nodes from LeftSidebar Props → LayersPanel
- **Target:** LayerLibraryService.getAllItems() → LayersPanel
- **Blocker:** Requires LeftSidebar refactoring + LogicGraphPanel integration
- **Risk:** High (Breaking Changes for LayersPanel rendering)
- **Decision:** User chose incremental approach (Part 1 first, validate before Part 2)

---

## 🏗️ ARCHITECTURE

### Service Layer (Backend)
```
LayerLibraryService (Persistent)
├── addItem(node/group)
├── removeItem(id)
├── markAsLoaded(id)
└── markAsUnloaded(id)

CanvasSessionService (Runtime)
├── loadItem(layerItemId) → canvasNode/Group
├── unloadItem(canvasItemId) → boolean
├── isLoaded(layerItemId) → boolean
└── getCanvasIdForLayerItem(layerItemId) → string | null
```

### UI Layer (Frontend)
```
LayersPanel.tsx
├── Services Init: layerLibrary, canvasSession, groupService
├── renderStatusBadge(layerItemId) → <span>🟢/📚</span>
├── handleLoadToCanvas(layerItemId) → canvasSession.loadItem()
├── handleUnloadFromCanvas(layerItemId) → canvasSession.unloadItem()
└── onContextMenu → Toggle Load/Unload
```

### Data Flow
```
User Action (RMB on Item)
  ↓
onContextMenu Event Handler
  ↓
isLoaded(layerItemId)? → Unload : Load
  ↓
CanvasSessionService.loadItem() / unloadItem()
  ↓
LayerLibraryService.markAsLoaded() / markAsUnloaded()
  ↓
EventBus: layer:status-changed
  ↓
LayersPanel Re-Render (Badge Update)
```

---

## 📝 IMPLEMENTATION STATUS

### ✅ Phase LG-ARCH-1: LayerLibraryService
**Status:** ✅ COMPLETE  
**Tests:** 23/23 Unit Tests passing  
**Duration:** 3h  
**Files:**
- `src/core/services/logicgraph/LayerLibraryService.ts` (350 LOC)
- `src/core/services/logicgraph/types/LayerLibrary.types.ts` (200 LOC)
- `src/core/services/logicgraph/validation/LayerItemValidator.ts` (180 LOC)
- `tests/unit/LayerLibraryService.test.ts` (450 LOC)

### ✅ Phase LG-ARCH-2: CanvasSessionService
**Status:** ✅ COMPLETE  
**Tests:** 18/18 Unit Tests passing  
**Duration:** 2.5h  
**Files:**
- `src/core/services/logicgraph/CanvasSessionService.ts` (380 LOC)
- `tests/unit/CanvasSessionService.test.ts` (400 LOC)

### 🟡 Phase LG-ARCH-3 Part 1: Status-Badge + Context Menu
**Status:** 🟡 IMPLEMENTATION COMPLETE / USER TESTING PENDING  
**Duration:** 3h (Implementation) + Debugging PENDING  
**Changes:**
1. **LayersPanel.tsx:**
   - Added Service Initialization (Line 30-35)
   - Added `renderStatusBadge()` function (Line 251-265)
   - Added `handleLoadToCanvas()` / `handleUnloadFromCanvas()` (Line 235-249)
   - Added `onContextMenu` handlers to all Items (Groups + Nodes)

2. **LeftSidebar.tsx:**
   - Passed `projectId` prop to LayersPanel (required for LayerLibraryService)

**Bugs Reported:**
- 🔴 BUG-LG-ARCH-3-1: Status-Badge nicht sichtbar
- 🔴 BUG-LG-ARCH-3-2: RMB Context Menu funktioniert nicht

### ⏳ Phase LG-ARCH-3 Part 2: Data Source Migration
**Status:** ⏳ PAUSED - Waiting for Part 1 Validation  
**Reason:** Part 1 revealed Bugs, User Testing required before Part 2  
**Risk:** HIGH (Breaking Changes to LayersPanel Props system)

---

## 🐛 KNOWN ISSUES

### Bug 1: Status-Badge Not Visible
**Symptom:** User cannot see Status-Badge in LayersPanel  
**Possible Causes:**
1. Badge too small (9px fontSize)
2. Badge outside viewport (justifyContent: space-between)
3. Badge not rendered (Code-Path Issue)
4. User expects Badge elsewhere (Canvas instead of LayersPanel)

**Debugging Steps:**
- Add `console.log('[LayersPanel] renderStatusBadge', { layerItemId, isLoaded })` in renderStatusBadge()
- Browser DevTools → Elements Tab → Search for `🟢` or `📚` Emoji
- Check CSS: `display`, `visibility`, `opacity`, `width`, `height`

**Potential Fix:**
```tsx
fontSize: 11, // Increase from 9px
padding: '3px 8px', // Increase padding
boxShadow: '0 1px 3px rgba(0,0,0,0.3)', // Add shadow for visibility
```

### Bug 2: RMB Context Menu Not Working
**Symptom:** Right-click shows Browser Context Menu, no Custom Handler  
**Possible Causes:**
1. `e.preventDefault()` not executed (Code-Path Issue)
2. Event-Handler not registered (JSX Rendering Issue)
3. Browser Security Policy blocks Custom Context Menu
4. CanvasSessionService.isLoaded() returns always false (Services not initialized)

**Debugging Steps:**
- Add `console.log('[LayersPanel] onContextMenu triggered', { e, target: e.target })` in onContextMenu handler
- Add `console.log('[LayersPanel] isLoaded status:', isLoaded)` after isLoaded() call
- Add `console.log('[LayersPanel] handleLoadToCanvas', layerItemId)` in Load/Unload handlers
- Check Service Initialization on mount:
  ```tsx
  React.useEffect(() => {
      console.log('[LayersPanel] Services initialized:', {
          layerLibrary: !!layerLibrary,
          canvasSession: !!canvasSession,
          projectId: projectId
      });
  }, [layerLibrary, canvasSession, projectId]);
  ```

**Potential Fix:**
- Verify `e.preventDefault()` executes: Add console.log BEFORE and AFTER
- Check Browser Console for Security Errors
- Force Re-Render after Load/Unload: `setLayoutRevision(prev => prev + 1)`

---

## 🧪 TESTING PROTOCOL

### Manual Browser Testing (Required)
1. **Setup:**
   - Dev Server running: `npm run dev` (Port 3001)
   - Browser: `open_simple_browser("http://localhost:3001")`
   - Navigate to Logic Graph Tab
   - Open LayersPanel (LeftSidebar)

2. **Test 1: Status-Badge Visibility**
   - Create 1 Node (any type)
   - **Expected:** Badge 📚 Library (grau) appears rechts neben Node-Name
   - **Test:** Badge sichtbar? Farbe korrekt? Lesbar?
   - **User Reports:** [PENDING]

3. **Test 2: RMB Context Menu**
   - Right-click on Node
   - **Expected:** NO Browser Context Menu, Node loads to Canvas (Badge → 🟢 Canvas)
   - Right-click again
   - **Expected:** Node unloads from Canvas (Badge → 📚 Library)
   - **User Reports:** [PENDING]

4. **Test 3: Console Logs**
   - Browser DevTools → Console Tab
   - Check for Event-Handler Logs: `[LayersPanel] onContextMenu triggered`
   - Check for Load/Unload Logs: `[LayersPanel] Loaded item ... to canvas`
   - **Expected:** No Console Errors
   - **User Reports:** [PENDING]

### Automated Unit Tests
**Status:** ✅ 41/41 Tests passing  
- LayerLibraryService: 23/23 ✅
- CanvasSessionService: 18/18 ✅

---

## 📊 METRICS

| Metric | Value |
|--------|-------|
| **Services Implemented** | 2/2 (LayerLibrary + CanvasSession) |
| **Unit Tests** | 41/41 passing (100%) |
| **Code Coverage** | ~85% (Services Layer) |
| **UI Integration** | 60% (Part 1 complete, Part 2 paused) |
| **TypeScript Compilation** | ✅ No Errors |
| **Browser Testing** | 🟡 PENDING (Bugs reported) |

---

## 🎯 NEXT STEPS

### Immediate (Critical)
1. **User Testing:** Browser Test for Bug 1 + Bug 2 (siehe oben)
2. **Console.log Debugging:** Add Logs to renderStatusBadge() + onContextMenu handlers
3. **Bug Fix:** Implement Potential Fixes (Badge Size + Shadow, e.preventDefault() verification)
4. **Validation:** Re-Test im Browser nach Fix

### Part 2 (After Part 1 Validation)
1. **Data Source Migration:**
   - Replace `groups` Prop → `layerLibrary.getGroupItems()`
   - Replace `nodes` Prop → `layerLibrary.getNodeItems()`
   - Remove EventBus dependency from LeftSidebar
   - Update LogicGraphPanel to use LayerLibraryService

2. **Breaking Changes:**
   - LayersPanel Props interface ändern (remove groups/nodes)
   - LeftSidebar Refactoring (EventBus → LayerLibraryService)
   - Tests updaten

---

## 🔗 RELATED DOCUMENTATION

**Architecture:**
- `docs/architecture/2_LAYER_LOGIC_GRAPH_ARCHITECTURE.md` - Overall Architecture
- `docs/bugs/BUG_LG_ARCH_3_STATUS_BADGE_RMB.md` - Bug Analysis + Debugging

**Services:**
- `docs/services/LAYER_LIBRARY_SERVICE.md` - LayerLibraryService API Reference
- `docs/services/CANVAS_SESSION_SERVICE.md` - CanvasSessionService API Reference

**Testing:**
- `tests/unit/LayerLibraryService.test.ts` - 23 Unit Tests
- `tests/unit/CanvasSessionService.test.ts` - 18 Unit Tests

**Implementation:**
- `src/core/ui/LayersPanel.tsx` - UI Integration
- `src/core/ui/LeftSidebar.tsx` - Props Passing
- `src/core/services/logicgraph/LayerLibraryService.ts` - Persistent Storage
- `src/core/services/logicgraph/CanvasSessionService.ts` - Runtime Management

---

## 📝 LESSONS LEARNED

### What Went Well ✅
1. **Incremental Approach:** User chose Part 1 (Status-Badge + Context Menu) first → Risks minimiert
2. **Service Layer Solid:** 41/41 Unit Tests passing → Services funktionieren korrekt
3. **TypeScript Compilation:** No Errors → Code syntaktisch korrekt

### What Needs Improvement 🔄
1. **Browser Testing Earlier:** Bugs wurden erst NACH Implementation entdeckt (hätten früher mit Console.log gefunden werden können)
2. **Visual Design:** Badge möglicherweise zu klein (9px) → UX Testing fehlt
3. **User Communication:** "Waurm library oder meintest du layer panel?" → User-Erwartung nicht klar kommuniziert

### Blockers Identified 🚧
1. **Part 2 Complexity:** Data Source Migration requires extensive refactoring → PAUSED bis Part 1 validiert
2. **Browser Security:** Custom Context Menus might be blocked by Browser Policy → Need Fallback (Ctrl+Click?)
3. **Service Initialization:** ProjectId must be passed correctly → Check LeftSidebar → LayersPanel Props chain

---

## ✅ COMPLETION CRITERIA

### Part 1 (Status-Badge + Context Menu)
- [x] LayerLibraryService implemented & tested
- [x] CanvasSessionService implemented & tested
- [x] renderStatusBadge() function implemented
- [x] handleLoadToCanvas() / handleUnloadFromCanvas() implemented
- [x] onContextMenu handlers added to all Items
- [ ] Status-Badge visible in Browser (BUG REPORTED)
- [ ] RMB Context Menu working (BUG REPORTED)
- [ ] No Console Errors
- [ ] User validates functionality

### Part 2 (Data Source Migration) - PAUSED
- [ ] Replace Props → LayerLibraryService in LayersPanel
- [ ] Remove EventBus dependency from LeftSidebar
- [ ] Update LogicGraphPanel to use LayerLibraryService
- [ ] All Tests passing after migration
- [ ] User validates no regressions

---

**Phase Status:** 🟡 60% Complete (Part 1 done, Part 2 paused, Bugs blocking progress)  
**Estimated Remaining Time:** 2h Debugging + 4h Part 2 Implementation + 2h Testing = 8h total

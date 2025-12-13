# ProgressBar Widget - Complete Documentation

**Status:** ✅ FIXED - All 11 properties visible in Inspector (Verified 2025-11-11)

**UPDATE (2025-11-11 - ECHTER ROOT CAUSE GEFUNDEN + FIXED):**
- ❌ **JSON Manifest** (`ui-widget-manifest.json`) wird NICHT geladen! (deprecated)
- ✅ **WidgetManifestService.ts** ist SINGLE SOURCE OF TRUTH (hardcoded TypeScript)
- ❌ **Service war nicht aktualisiert** (hatte noch alte 5 Properties statt 11)
- ✅ **Fix:** WidgetManifestService.ts updated + dev server restarted
- ✅ **User Verified:** Screenshot zeigt alle 11 Properties (Node Mode + Calculation Method dropdowns sichtbar!)

**Root Cause:** WidgetManifestService nicht in `Anwendungsarchitektur.json` dokumentiert → KI wusste nicht dass TypeScript Service benutzt wird statt JSON → 2h debugging für simplen Bug!

**New Rules:**
- **Rule 18:** 📋 ANWENDUNGSARCHITEKTUR.json PFLICHT - Alle Services MÜSSEN dokumentiert werden
- **Rule 19:** 📝 WIDGET DOKUMENTATION STRIKT - 3-File-Sync (Service + Component + Docs) bei jedem Update

See full analysis in `changelog.md` (Bug 1c section).

---

## 📋 Übersicht

Das **ProgressBar Widget** ist ein visueller Fortschrittsbalken mit flexibler Node-Integration. Es unterstützt 3 Betriebsmodi für unterschiedliche Use Cases:

1. **MANUAL Mode:** Statische Werte (keine Node-Verbindung)
2. **COMBINED Mode:** Ein CalculateStatNode liefert current + max + percentage
3. **SEPARATE Mode:** Zwei separate Nodes liefern current + max (mit Calculation Method)

---

## 🏗️ Architektur

### 1. **Database Schema (Appwrite)**

**Collection:** `WIDGETS`  
**Entry ID:** `progress-bar`

```json
{
  "id": "progress-bar",
  "name": "Progress Bar",
  "description": "A visual progress bar with flexible node integration (combined, separate, or manual).",
  "category": "Layout",
  "config": "{ ... JSON String mit properties + styles ... }"
}
```

**Seeding:**
- File: `src/core/data/db-seed.json` (lines 127-180)
- Script: `scripts/seed-widgets.ts`
- Command: `npx tsx scripts/seed-widgets.ts`

---

### 2. **Manifest Definition (UI Editor)**

**File:** `src/core/assets/ui-widget-manifest.json`

**Properties (11 total):**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `nodeMode` | select | "manual" | Options: manual, combined, separate |
| `combinedNodeId` | string | "" | ID of CalculateStatNode (combined mode) |
| `currentValueNodeId` | string | "" | ID of current value node (separate mode) |
| `maxValueNodeId` | string | "" | ID of max value node (separate mode) |
| `calculationMethod` | select | "percentage" | Options: percentage, division, ratio (separate mode) |
| `currentValue` | number | 50 | Static current value (manual mode) |
| `minValue` | number | 0 | Minimum value for progress range |
| `maxValue` | number | 100 | Maximum value for progress range (manual mode) |
| `label` | string | "" | Optional text label |
| `showPercentage` | boolean | true | Display percentage value |
| `barHeight` | string | "20px" | Height of progress bar (container auto-sized) |

**Styles (3 categories):**

1. **sizing:** width ("100%") - **NO height** (auto-calculated from content)
2. **colors:** barColor ("#4caf50"), backgroundColor ("#2a2a2a"), textColor ("#ffffff")
3. **spacing:** padding ("0px"), margin ("0px")
4. **borders:** borderRadius ("4px"), border ("1px solid #444")

---

### 3. **TypeScript Component**

**File:** `src/core/ui/widgets/ProgressBarWidget.tsx`

**Key Features:**
- EventBus subscription to node updates
- React.memo for performance optimization
- Dynamic calculation based on nodeMode
- CSS-in-JS styling with dynamic colors

**EventBus Topics:**
- Subscribe: `node:data-changed:${nodeId}` (current/max values from nodes)
- Publish: `widget:progress-update:${widgetId}` (progress change notifications)

**Node Integration Logic:**

---

## 🛠️ Template Admin Workflow

### **Phase 1: Design (Windows Editor)**
Template Admin öffnet Windows Editor und designed das ProgressBar Widget:

1. **Farben auswählen:**
   - Bar Color: #4caf50 (Grün)
   - Background Color: #2a2a2a (Dunkelgrau)
   - Text Color: #ffffff (Weiß)

2. **Größen definieren:**
   - Width: 100% (responsive)
   - Bar Height: 20px
   - Border Radius: 4px

3. **Spacing einstellen:**
   - Padding: 8px
   - Margin: 4px 0

**Ergebnis:** Widget-Design ist fertig (gespeichert per Widget-ID)

---

### **Phase 2: Komposition (UI Editor)**
Template Admin öffnet UI Editor und komponiert das Layout:

1. **Section erstellen** (Character Stats Panel)
2. **Column hinzufügen** (Stats Column)
3. **ProgressBar Widget platzieren** (aus Library drag & drop)
4. **Node verbinden:**
   - Inspector öffnen
   - Node Mode: "combined" auswählen
   - Combined Node ID: "health-stat-node" eingeben
5. **Funktionale Properties setzen:**
   - Label: "Health"
   - Show Percentage: true

**Ergebnis:** Funktionsfertiges HP-Bar Widget im Layout integriert

---

```typescript
// MANUAL Mode
if (nodeMode === 'manual') {
  percentage = (currentValue / maxValue) * 100;
}

// COMBINED Mode
else if (nodeMode === 'combined' && combinedNodeId) {
  // Subscribe to: node:data-changed:${combinedNodeId}
  // Expect: { currentValue, maxValue, percentage }
}

// SEPARATE Mode
else if (nodeMode === 'separate' && currentValueNodeId && maxValueNodeId) {
  // Subscribe to: node:data-changed:${currentValueNodeId}
  // Subscribe to: node:data-changed:${maxValueNodeId}
  // Calculate percentage based on calculationMethod
}
```

---

## 🐛 Current Issues

### **Bug 1: Inspector zeigt Manifest Properties NICHT** → ✅ FIXED

**Problem (Original):**
- WidgetInspector.tsx hatte **HARDCODED** Sections:
  - "⚡ Node Configuration" → Shows generic "Connected Node" dropdown
  - "🔗 Event Bindings" → Shows generic onClick/onChange
- Manifest Properties aus `ui-widget-manifest.json` wurden **NICHT** angezeigt
- HTML zeigte: "Connected Node ID", "Label Text", "Show Percentage", "Min/Max Value"
- HTML zeigte **NICHT:** nodeMode dropdown, combinedNodeId, currentValueNodeId, maxValueNodeId, calculationMethod

**Root Cause:**
- `WidgetInspector.tsx` lines 144-197: Hardcoded sections überschreiben Manifest
- Line 209-218: `widgetDefinition.properties` wird gerendert, ABER hardcoded sections kommen VORHER

**Fix Applied (2025-11-11):**
- ✅ Added conditional rendering to `WidgetInspector.tsx`
- ✅ Skip hardcoded sections if widget has `nodeMode` property: `!widgetDefinition.properties?.some((p: any) => p.name === 'nodeMode')`
- ✅ ProgressBar (and future 3-mode widgets) now use manifest properties ONLY
- ✅ Other widgets (without nodeMode) still use generic hardcoded sections (backward compatible)

**Expected Result (After App Restart):**
- Inspector zeigt ALLE 11 manifest properties
- Template Admin kann 3 Modi konfigurieren (manual, combined, separate)
- Keine hardcoded "Connected Node" dropdown mehr für ProgressBar
- **Widget Height auto-calculated** (Label + Bar + Warning/Error messages)

---

### **Bug 2: Widget Height zu klein berechnet** → ✅ FIXED

**Problem:**
- Manifest hatte `height: "30px"` in sizing styles
- Aber Widget rendert: Label (22px) + Bar (20px) + Warning (16px) + Padding (16px) = **74px total**
- Screenshot zeigte: Widget zu klein, Content overflows

**Root Cause:**
- `height` in `sizing` styles setzte Container-Height fest
- Widget hat dynamischen Content (Label optional, Warning conditional)
- Fixed Height machte Design fehleranfällig

**Fix Applied (2025-11-11):**
- ✅ Removed `height` from `sizing` styles (container is now auto-sized)
- ✅ Added `barHeight` property (type: string, default "20px")
- ✅ `barHeight` steuert nur die Bar selbst, nicht den Container
- ✅ Container height = Label + Bar + Warning + Padding (auto-calculated)

**Files Modified:**
- `src/core/assets/ui-widget-manifest.json` - Removed height from sizing, added barHeight property
- `src/core/ui/widgets/ProgressBarWidget.tsx` - Use barHeight prop instead of sizing.height
- `docs/widgets/PROGRESS_BAR_WIDGET.md` - Updated property table (11 properties now)

**Expected Result:**
- Widget height adapts to content automatically
- No overflow issues in UI Editor
- Template Admin kann Bar-Höhe über `barHeight` property anpassen

---

### **Bug 2: Logic Graph - Port Visualization missing**

See `changelog.md` section for details. Not specific to ProgressBar.

---

## 🎯 Test Plan (Nach Bug Fix)

### **Test 1: MANUAL Mode**
1. UI Editor öffnen → Library → Layout → Progress Bar drag
2. Inspector → Properties:
   - ✅ "Node Mode" dropdown → "Manual (Static)" wählen
   - ✅ "Current Value" → 75 setzen
   - ✅ "Max Value" → 100 setzen
3. **Expected:** Progress bar zeigt 75% filled, "75%" text

### **Test 2: COMBINED Mode**
1. Logic Graph öffnen
2. CalculateStatNode erstellen (entityId: "player", statName: "health")
3. Node ID kopieren (z.B. "calc-stat-123")
4. UI Editor → Progress Bar auswählen
5. Inspector → Properties:
   - ✅ "Node Mode" dropdown → "Combined Node" wählen
   - ✅ "Combined Node ID" → "calc-stat-123" eintragen
6. **Expected:** Progress bar updates live from CalculateStatNode
7. **Test Warning:** If node ID invalid → Warning anzeigen

### **Test 3: SEPARATE Mode**
1. Logic Graph öffnen
2. GetCurrentHealthNode erstellen (entityId: "player") → Node ID kopieren (z.B. "current-123")
3. GetMaxHealthNode erstellen (entityId: "player") → Node ID kopieren (z.B. "max-456")
4. UI Editor → Progress Bar auswählen
5. Inspector → Properties:
   - ✅ "Node Mode" dropdown → "Separate Nodes" wählen
   - ✅ "Current Value Node ID" → "current-123"
   - ✅ "Max Value Node ID" → "max-456"
   - ✅ "Calculation Method" → "Percentage (0-100)" wählen
6. **Expected:** Progress bar calculates: (current / max) * 100
7. **Test Calculation Methods:**
   - Percentage: (50/100)*100 = 50%
   - Division: (50/100)*100 = 50 (same as percentage)
   - Ratio: 50/100 = 0.5 (displayed as "0.5")

### **Test 4: Styling**
1. Inspector → Sizing:
   - ✅ Width → "300px" setzen
   - ✅ Height → "40px" setzen
2. Inspector → Colors:
   - ✅ Bar Color → "#ff5722" (orange)
   - ✅ Background Color → "#424242" (dark gray)
   - ✅ Text Color → "#ffeb3b" (yellow)
3. **Expected:** Progress bar style updates live

### **Test 5: EventBus Integration**
1. Manual Mode: Current Value ändern → EventBus publish: `widget:progress-update:${widgetId}`
2. Combined Mode: CalculateStatNode update → EventBus: `node:data-changed:${nodeId}` → Widget updates
3. Separate Mode: GetCurrentHealthNode update → Widget recalculates percentage

---

## 📂 Related Files

### **Database & Seeding:**
- `src/core/data/db-seed.json` - Widget definition (lines 127-180)
- `scripts/seed-widgets.ts` - Seed script to populate Appwrite
- `scripts/verify-database.ts` - Verify widget exists in database
- `scripts/cleanup-duplicates.ts` - Remove duplicate entries

### **Manifest & Configuration:**
- `src/core/assets/ui-widget-manifest.json` - Inspector properties definition
- `src/core/data/dataService.ts` - Data access layer for Appwrite

### **Component & Logic:**
- `src/core/ui/widgets/ProgressBarWidget.tsx` - React component
- `src/core/ui/WidgetInspector.tsx` - **BUG HERE** (hardcoded properties)
- `src/core/ui/UIEditorPanel.tsx` - Editor that uses WidgetInspector
- `src/core/ecs/EventBus.ts` - Event system for node-widget communication

### **Documentation:**
- `changelog.md` - Bug reports + fixes
- `GEMINI.md` - Rule 16 (Database & Seed-Scripts Workflow)
- `ToDo.md` - Task tracking (Todo 2: ProgressBar flexible Node-Integration)

---

## 🔄 Development Workflow (Rule 16 + 17)

**Für neue Widgets/Nodes IMMER:**

1. **TypeScript Component erstellen** (z.B. `ProgressBarWidget.tsx`)
2. **db-seed.json aktualisieren** (config als JSON-String!)
3. **Seed-Script ausführen:** `npx tsx scripts/seed-widgets.ts`
4. **Manifest aktualisieren:** `ui-widget-manifest.json` (Inspector Properties!)
5. **Verifizieren:** `npx tsx scripts/verify-database.ts`
6. **AUTOMATISCHER BROWSER-TEST:** 
   - `npm run dev` (isBackground: true)
   - `open_simple_browser http://localhost:XXXX`
   - HTML Attachment analysieren
   - Properties im Inspector vorhanden?
   - Widget Height korrekt berechnet?
   - Console auf Errors checken
7. **Cleanup (falls nötig):** `npx tsx scripts/cleanup-duplicates.ts`

**NIEMALS:**
- Direkt in Appwrite Collections einfügen
- Manifest-Updates vergessen
- db-seed.json ändern ohne Script-Ausführung
- **Manuelle Tests ohne Browser-Verifikation**

---

## 📚 Lessons Learned

### **3-File Synchronization erforderlich:**
1. **TypeScript Component** (`ProgressBarWidget.tsx`) - Rendering logic
2. **Database Entry** (`db-seed.json` → Appwrite WIDGETS collection) - Widget exists
3. **Manifest Entry** (`ui-widget-manifest.json`) - Inspector properties

**Wenn 1 File fehlt:**
- Kein TypeScript → Widget rendert nicht
- Kein Database Entry → Widget nicht in Library sichtbar
- Kein Manifest Entry → **Inspector zeigt keine Properties** ← CURRENT BUG

### **Inspector liest NICHT Database:**
- Inspector reads **ONLY** `ui-widget-manifest.json`
- Database is für Library Panel (Widget listing)
- Manifest is für Inspector Panel (Property editing)

### **Hardcoded Inspector Sections sind problematisch:**
- Generic "Connected Node" dropdown passt nicht für 3-Mode Architecture
- Hardcoded sections können nicht per Widget-Type deaktiviert werden
- **Lösung:** Use manifest as single source of truth, remove hardcoded sections

---

## 🚀 Next Steps

1. **FIX Inspector Bug:**
   - Remove hardcoded "Node Configuration" + "Event Bindings" sections
   - OR: Add conditional logic to skip for ProgressBar
   - OR: Add manifest flag `useGenericNodeConfig: false`

2. **User Testing:**
   - Restart app: `npm run dev`
   - Test all 3 modes (manual, combined, separate)
   - Verify Inspector shows ALL 10 properties

3. **Documentation:**
   - Update `changelog.md` with Inspector fix
   - Update `ToDo.md` status (Todo 2: ProgressBar → completed after testing)

4. **Future Enhancements:**
   - Animation effects (smooth fill transition)
   - Custom label position (top/inside/bottom)
   - Multiple progress segments (stacked bars)
   - Gradient support for bar color

---

**Last Updated:** 2025-11-11  
**Status:** ✅ Inspector bug fixed, awaiting user testing (`npm run dev` → verify all 10 properties visible)

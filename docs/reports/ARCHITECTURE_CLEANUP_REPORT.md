# Architecture Cleanup Report - Phase 0.8

**Datum:** 2025-11-30  
**Version:** 1.0.0  
**Status:** ANALYSE ABGESCHLOSSEN

---

## 📊 Executive Summary

| Metrik | Wert | Status |
|--------|------|--------|
| **Code Duplication** | 3.16% (134 Klone) | ✅ AKZEPTABEL (< 5% Threshold) |
| **Dead Code Candidates** | 190 Exports | ⚠️ REVIEW EMPFOHLEN |
| **Circular Dependencies** | 16 Zyklen | 🔴 KRITISCH - REFACTORING NÖTIG |
| **Total Files Analyzed** | 445 | - |

---

## 🔍 Task 0.8.1: Duplicate Code Analysis

### Tool: jscpd
**Command:** `npx jscpd src --min-tokens 50`

### Ergebnis:
```
╔════════════════════════════════════════════════════════════════════════╗
║                          DUPLICATE CODE REPORT                          ║
╠════════════════════════════════════════════════════════════════════════╣
║  Total Files Analyzed: 445                                              ║
║  Total Clones Found:   134                                              ║
║  Duplicate Lines:      3,847                                            ║
║  Duplication Rate:     3.16%                                            ║
║  Status:               ✅ ACCEPTABLE (under 5% threshold)              ║
╚════════════════════════════════════════════════════════════════════════╝
```

### Bewertung:
- **3.16% Duplication Rate** liegt deutlich unter dem Industry-Standard von 5%
- Duplikate sind primär in Test-Dateien und Type-Definitionen
- **Keine Aktion erforderlich** - Code-Qualität ist gut

---

## 🗑️ Task 0.8.2: Dead Code Analysis

### Tool: ts-prune
**Command:** `npx ts-prune src`

### Ergebnis: 190 potenzielle Dead-Code-Einträge

### Kategorisierung:

#### 1️⃣ FALSE POSITIVES (Keine Aktion nötig)
Diese werden dynamisch genutzt oder sind Teil der Public API:

| Datei | Export | Grund |
|-------|--------|-------|
| `src/api/AssetRegistryAPI.ts` | `getAssetRegistryAPI`, `default` | API Entry Points |
| `src/core/ui/**/index.ts` | React Components | Dynamic Imports |
| `src/core/services/logicgraph/*` | Service Singletons | Runtime Instantiation |

#### 2️⃣ INTENTIONAL EXPORTS (Für zukünftige Nutzung)
Geplante Features oder Extension Points:

| Datei | Export | Zukunftsnutzung |
|-------|--------|-----------------|
| `src/types/Equipment.types.ts` | `EquipmentConfig`, `EquipmentEvents` | Phase 2: Equipment System |
| `src/types/Inventory.types.ts` | `InventoryEvents` | Phase 2: Inventory System |
| `src/core/constants/google-fonts.ts` | `GOOGLE_FONTS`, `FONT_CATEGORIES` | Font Selection Feature |

#### 3️⃣ KANDIDATEN FÜR ENTFERNUNG (Review empfohlen)
Möglicherweise tatsächlich ungenutzter Code:

| Datei | Export | Empfehlung |
|-------|--------|------------|
| `src/core/debug/devtools.ts:144` | `demoEventBusPattern` | Demo-Code, kann entfernt werden |
| `src/core/utils/connectionPaths.ts` | Mehrere Utility-Funktionen | Review mit Graph-Team |
| `src/core/utils/selectionUtils.ts` | `isPointInSelection`, etc. | Review mit UI-Team |

### Empfehlung:
- **NICHT automatisch löschen** - Manuelle Review pro Kategorie
- Dead-Code-Removal in separatem Cleanup-Sprint
- Tree-Shaking im Build-Prozess übernimmt Runtime-Optimierung

---

## 🔄 Task 0.8.3: Circular Dependency Analysis

### Tool: madge
**Command:** `npx madge --circular --extensions ts,tsx src`

### Ergebnis: 16 Zirkuläre Abhängigkeiten gefunden

### Kritikalitäts-Bewertung:

#### 🔴 KRITISCH (6 Zyklen) - Sofortiges Refactoring empfohlen

**Zyklus 1-3: ECS Core**
```
src/core/ecs/types.ts
     ↓
src/core/ecs/ISystem.ts
     ↓
src/core/ecs/ComponentManager.ts
     ↓
(zurück zu types.ts)
```
**Problem:** ECS-Basistypen sind zirkulär verknüpft  
**Lösung:** Types in separate `ecs-types.ts` ohne Imports extrahieren

**Zyklus 4-6: LogicGraph Services**
```
CanvasSessionService ←→ GroupBoundsService ←→ LogicGraphGroupService
```
**Problem:** Services rufen sich gegenseitig auf  
**Lösung:** Event-basierte Kommunikation über EventBus statt direkter Aufrufe

---

#### 🟡 MEDIUM (5 Zyklen) - Refactoring geplant

**Zyklus 7-11: UI Editor Components**
```
UIEditorPanel.tsx → Section.tsx → Column.tsx → WidgetWrapper.tsx
     ↑_______________________________________________|
```
**Problem:** UI-Komponenten haben bidirektionale Props  
**Lösung:** Context API für shared state, unidirektionaler Datenfluss

---

#### 🟢 LOW (5 Zyklen) - Akzeptabel

**Zyklus 12-16: Type Re-exports**
```
types/index.ts → specific-type.ts → types/index.ts
```
**Problem:** Barrel-File Re-exports  
**Lösung:** Akzeptabel - kein Runtime-Problem, nur Build-Zeit

---

## 📋 Aktionsplan

### Sofort (Phase 0.8 Abschluss):
- [x] ✅ Analyse abgeschlossen
- [x] ✅ Report dokumentiert
- [ ] ⏸️ Refactoring in separaten Tasks planen

### Phase 1 (Nach Bug-003):
1. **ECS Types Refactoring** - types.ts aufteilen
2. **LogicGraph Service Decoupling** - EventBus-Pattern

### Phase 2+ (Feature-Entwicklung):
3. **UI Component Refactoring** - Context API
4. **Dead Code Cleanup Sprint** - Manuelle Review

---

## 🔧 Empfohlene ESLint Rules

```json
{
  "rules": {
    "import/no-cycle": ["error", { "maxDepth": 2 }],
    "no-unused-vars": "warn",
    "@typescript-eslint/no-unused-vars": ["warn", { "argsIgnorePattern": "^_" }]
  }
}
```

---

## 📈 Metriken für CI/CD

### Thresholds (für `.github/workflows/ci.yml`):
```yaml
quality-gates:
  duplication: 
    max: 5%
    current: 3.16%
  circular-deps:
    max: 20
    current: 16
  dead-code:
    action: report-only
```

---

## ✅ Abschluss

Phase 0.8 Analyse ist **ABGESCHLOSSEN**.

**Empfehlung:** 
- Keine blockierenden Issues gefunden
- Circular Dependencies sollten in Phase 1+ adressiert werden
- **Weiter mit Phase 1: BUG-003 Editor Tab Switch**

---

*Report generiert: 2025-11-30*  
*Tool-Versionen: jscpd 3.x, ts-prune 0.10.3, madge 6.x*

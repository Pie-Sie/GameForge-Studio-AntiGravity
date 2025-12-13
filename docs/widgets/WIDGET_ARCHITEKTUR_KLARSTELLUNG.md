# Widget-Architektur Klarstellung (2025-11-11)

## 🚨 Kritisches Systemverständnis-Problem identifiziert

### Problem:
Die Widget-Entwicklung berücksichtigte **NICHT** das fundamentale Node-basierte System und die strikte Trennung zwischen **Layout-Widgets** und **Funktions-Widgets**.

---

## ✅ KORREKTE Architektur

### **1. Layout-Widgets (Visuell/Design)**

**Zweck:** Visuelle Präsentation von Daten

**Eigenschaften:**
- ✅ **100% im Windows Editor designbar** (Farben, Größen, Fonts, etc.)
- ✅ **Inspector zeigt NUR funktionale Properties:** `nodeId`, `label`, `src`, `text`, etc.
- ✅ **KEINE Style-Properties im Inspector:** colorScheme, displayFormat, etc. gehören in den Windows Editor!
- ✅ **Manifest-Kategorie:** `'Layout'`, `'Content'`, `'widgets'`

**Beispiele:**
- ✅ Heading, Image, Spacer, Button
- ✅ **ProgressBar** (HP-Balken, XP-Balken, Loading-Bars)
- ✅ **Label Widget** (Statische Text-Labels: "Stärke:", "Leben:", "Verteidigung:")
- ✅ **StatDisplay** (MINIMAL Value Display: "450", "85", "62" - NUR Wert, KEIN Label!)
- ✅ IconButton (Action-Buttons mit Icons)

**Korrekte Implementation (ProgressBar Beispiel):**
```typescript
// ProgressBarWidget Manifest
{
  id: 'progress-bar',
  name: 'Progress Bar',
  category: 'widgets', // LAYOUT-WIDGET!
  properties: [
    // NUR funktionale Properties
    { name: 'nodeId', type: 'string', label: 'Connected Node' },
    { name: 'label', type: 'string', label: 'Label Text' },
    { name: 'showPercentage', type: 'boolean', label: 'Show %' }
  ],
  styles: {
    // ALLE Design-Properties für Windows Editor
    appearance: [
      { name: 'barColor', type: 'color', label: 'Bar Color' },
      { name: 'bgColor', type: 'color', label: 'Background Color' },
      { name: 'borderRadius', type: 'string', label: 'Border Radius' }
    ],
    sizing: [
      { name: 'width', type: 'string', label: 'Width' },
      { name: 'height', type: 'string', label: 'Height' }
    ],
    typography: [
      { name: 'fontSize', type: 'number', label: 'Font Size' },
      { name: 'fontWeight', type: 'select', label: 'Font Weight' }
    ]
  }
}
```

---

### **2. Funktions-Widgets (System/Steuerung)**

**Zweck:** System-Funktionalität (Tabs, Modals, Windows)

**Eigenschaften:**
- ✅ **NICHT designbar** (feste System-Styles)
- ✅ **Inspector zeigt System-Konfiguration:** `tabs[]`, `windowId`, `modalType`
- ✅ **KEINE Style-Einstellungen** (System-Widget hat feste Styles)
- ✅ **Manifest-Kategorie:** `'Windows'`, `'System'`

**Beispiele:**
- ✅ EmptyWindow, EmptyPopup
- ✅ SystemTabs, SystemModal
- ✅ WindowFrame

---

## 🚫 VERBOTENE Architektur-Fehler

### **FEHLER 1: StatDisplayWidget mit Style-Properties im Inspector**

❌ **FALSCH (aktuelle Implementation):**
```typescript
{
  id: 'stat-display',
  category: 'widgets',
  properties: [
    { name: 'nodeId', type: 'string' },
    { name: 'displayFormat', type: 'select' }, // FALSCH!
    { name: 'colorScheme', type: 'select' }    // FALSCH!
  ]
}
```

**Problem:**
- `displayFormat` und `colorScheme` sind **Design-Entscheidungen**
- Diese gehören in den **Windows Editor**, NICHT in den Inspector
- Template Admins sollen Widgets im Windows Editor designen können

✅ **RICHTIG:**
```typescript
{
  id: 'stat-display',
  category: 'widgets',
  properties: [
    { name: 'nodeId', type: 'string', label: 'Connected Node' },
    { name: 'label', type: 'string', label: 'Label Text' }
  ],
  styles: {
    appearance: [
      { name: 'valueColor', type: 'color', label: 'Value Color' },
      { name: 'labelColor', type: 'color', label: 'Label Color' },
      { name: 'backgroundColor', type: 'color', label: 'Background' }
    ],
    typography: [
      { name: 'fontSize', type: 'number', label: 'Font Size' },
      { name: 'fontWeight', type: 'select', label: 'Font Weight' }
    ]
  }
}
```

---

### **FEHLER 2: ProgressBar als "Funktions-Widget" behandelt**

❌ **FALSCH:**
> "ProgressBar hat Properties für HP-Werte"

✅ **RICHTIG:**
> "ProgressBar ist ein **LAYOUT-WIDGET** das Daten von einem **Node** (z.B. HPNode) anzeigt"

**Workflow:**
1. Template Admin erstellt **HPNode** im Logic Graph
2. Template Admin fügt **ProgressBarWidget** hinzu (aus Library)
3. Template Admin **verbindet** ProgressBar mit HPNode (Inspector: `nodeId`)
4. Template Admin **designt** ProgressBar im Windows Editor (Farben, Größe, etc.)

---

### **FEHLER 3: Node-Kategorie "Game Logic" nicht gemapped**

❌ **Problem:**
- CalculateStatNode hat Kategorie `"Game Logic"`
- LibraryPanel hatte kein Mapping für diese Kategorie
- Node war unsichtbar im NodeLibraryPanel

✅ **Lösung:**
```typescript
const categoryMapping: Record<string, string> = {
  // ... existing mappings
  'game logic': 'Nodes',  // ✅ HINZUGEFÜGT
};
```

---

## 📋 Checkliste für Widget-Entwicklung

### Vor der Implementation:

- [ ] **Ist es ein Layout-Widget oder Funktions-Widget?**
  - Layout → 100% Windows Editor designbar
  - Funktions → Feste System-Styles

- [ ] **Welche Properties sind funktional vs. design?**
  - Funktional → Inspector (`nodeId`, `label`, etc.)
  - Design → Windows Editor (`colors`, `fonts`, `sizes`)

- [ ] **Welche Node verwaltet die Logik?**
  - Widget = Display ONLY
  - Node = State & Logic

- [ ] **Korrekte Manifest-Kategorie?**
  - Layout-Widget → `'widgets'`, `'Layout'`, `'Content'`
  - Funktions-Widget → `'Windows'`, `'System'`

### Nach der Implementation:

- [ ] **Inspector Test:** Zeigt NUR funktionale Properties?
- [ ] **Windows Editor Test:** Sind ALLE Design-Optionen verfügbar?
- [ ] **Node-Integration Test:** Widget reagiert auf Node-Events?
- [ ] **LibraryPanel Test:** Widget erscheint in richtiger Kategorie?

---

## 🎯 Nächste Schritte

### Sofort (P0):
1. ✅ LibraryPanel: Node-Kategorie-Mapping aktualisiert
2. ⏳ StatDisplayWidget: Architektur-Korrektur (Properties → Styles)
3. ⏳ WIDGET_DEVELOPMENT_GUIDELINES.md: Klarstellung dokumentiert

### Phase 1 (P1):
4. ⏳ ProgressBarWidget: Als LAYOUT-WIDGET implementieren
5. ⏳ IconButtonWidget: Als LAYOUT-WIDGET implementieren
6. ⏳ Alle zukünftigen Widgets: Checkliste befolgen

---

## 📚 Referenz-Dokumente

- **Guidelines:** `WIDGET_DEVELOPMENT_GUIDELINES.md` (aktualisiert)
- **Masterplan:** `docs/MASTERPLAN.md`
- **Task-Tracking:** `ToDo.md` (Subtasks W1.1.0 hinzugefügt)

---

**Ergebnis:** Klare, unmissverständliche Architektur-Richtlinien ohne Interpretationsspielraum.

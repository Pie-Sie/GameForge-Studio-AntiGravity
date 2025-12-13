# StatDisplayWidget - Architektur-Korrektur Test Guide

**Task:** W1.1.0 KRITISCH - StatDisplayWidget Architektur-Korrektur  
**Datum:** 2025-11-12  
**Status:** ✅ Implementierung abgeschlossen

---

## 🎯 Was wurde korrigiert?

### Problem:
StatDisplayWidget war als **Funktions-Widget** mit Style-Properties im Inspector designt.

### Lösung:
StatDisplayWidget ist jetzt ein **LAYOUT-WIDGET** mit:
- ✅ **Inspector:** NUR funktionale Properties (nodeId, label, showModifier)
- ✅ **Windows Editor:** ALLE Design-Properties (Farben, Größen, Fonts, etc.)
- ✅ **Manifest-Kategorie:** `'widgets'` (nicht 'System')

---

## 📋 Durchgeführte Änderungen

### 1. ✅ ui-widget-manifest.json
**Datei:** `src/core/assets/ui-widget-manifest.json`

**Hinzugefügt:**
```json
{
  "id": "stat-display",
  "name": "Stat Display",
  "category": "widgets",
  "properties": [
    { "name": "nodeId", "type": "string", "label": "Connected Node ID" },
    { "name": "label", "type": "string", "label": "Stat Label" },
    { "name": "showModifier", "type": "boolean", "label": "Show Modifier" }
  ],
  "styles": {
    "sizing": ["width", "minWidth"],
    "colors": ["backgroundColor", "textColor", "labelColor", "modifierColor"],
    "typography": ["fontSize", "fontWeight", "labelFontSize"],
    "spacing": ["padding", "margin", "gap"],
    "borders": ["borderRadius", "border"]
  }
}
```

### 2. ✅ StatDisplayWidget.tsx
**Datei:** `src/core/ui/widgets/StatDisplayWidget.tsx`

**Architektur:**
- Liest Styles aus `styles.colors`, `styles.typography`, etc.
- KEINE Design-Properties als Props
- EventBus Integration: `node:value:${nodeId}` subscription
- Modifier-Farbe: Automatisch rot bei negativen Werten

**Interface:**
```typescript
interface StatDisplayWidgetProps {
    widgetId?: string;
    nodeId?: string;
    label?: string;
    showModifier?: boolean;
    styles?: {
        colors?: { backgroundColor, textColor, labelColor, modifierColor };
        typography?: { fontSize, fontWeight, labelFontSize };
        sizing?: { width, minWidth };
        spacing?: { padding, margin, gap };
        borders?: { borderRadius, border };
    };
}
```

### 3. ✅ WidgetManifestService.ts
**Datei:** `src/core/services/WidgetManifestService.ts`

**Korrigiert:** (Zeilen 330-365)
- Entfernt: `displayFormat`, `colorScheme`, `size`, `showPercentage` aus properties
- Hinzugefügt: Alle Design-Properties in `styles` sections
- Kategorie: `'widgets'` (bestätigt)

### 4. ✅ Anwendungsarchitektur.json
**Datei:** `Anwendungsarchitektur.json`

**Hinzugefügt:** Kompletter Eintrag mit:
- Domain: "UI-Editor (Widgets)"
- Architektur: "LAYOUT-WIDGET"
- Inspector Properties: nodeId, label, showModifier
- Windows Editor Styles: sizing, colors, typography, spacing, borders
- Critical Note: 3-File-Sync Rule

---

## 🧪 Test-Anleitung

### Test 1: Widget im UI Library Panel sichtbar
**Schritt 1:** Öffne GameForge Studio (http://localhost:3000)  
**Schritt 2:** Klicke auf "UI Library" Panel (links)  
**Schritt 3:** Suche nach "Stat Display"  

**✅ Erwartetes Ergebnis:**
- Widget erscheint in der "Widgets" Kategorie
- Name: "Stat Display"
- Beschreibung: "Displays a stat value with optional label and modifier..."

**❌ Fehler-Fall:**
- Widget nicht sichtbar → WidgetManifestService.ts nicht korrekt geladen
- Falsche Kategorie → Manifest-Kategorie prüfen

---

### Test 2: Inspector zeigt NUR funktionale Properties
**Schritt 1:** Drag & Drop "Stat Display" Widget in ein Section-Layout  
**Schritt 2:** Klicke auf das Widget im Canvas  
**Schritt 3:** Öffne Widget Inspector Panel (rechts)  

**✅ Erwartetes Ergebnis:**
- **3 Properties sichtbar:**
  1. ✅ Connected Node ID (string input)
  2. ✅ Stat Label (string input, default: "Stat")
  3. ✅ Show Modifier (boolean checkbox, default: false)

**❌ Fehler-Fall:**
- Mehr als 3 Properties → Alte Manifest-Definition wird geladen
- Style-Properties (fontSize, colors, etc.) im Inspector → FALSCHE Architektur!

---

### Test 3: Windows Editor zeigt ALLE Design-Properties
**Schritt 1:** Widget ausgewählt (siehe Test 2)  
**Schritt 2:** Wechsel zu "Windows Editor" Tab (rechts)  
**Schritt 3:** Expandiere Style-Kategorien  

**✅ Erwartetes Ergebnis:**
- **Sizing:** width, minWidth
- **Colors:** backgroundColor, textColor, labelColor, modifierColor
- **Typography:** fontSize, fontWeight, labelFontSize
- **Spacing:** padding, margin, gap
- **Borders:** borderRadius, border

**Interaktive Tests:**
1. Ändere `backgroundColor` → Widget-Hintergrund ändert sich
2. Ändere `fontSize` → Stat-Wert-Text wird größer/kleiner
3. Ändere `labelColor` → Label-Text ändert Farbe
4. Ändere `width` → Widget-Container wird breiter/schmaler

**❌ Fehler-Fall:**
- Styles nicht sichtbar → ui-widget-manifest.json nicht geladen
- Styles ändern Widget nicht → StatDisplayWidget.tsx liest Styles nicht korrekt

---

### Test 4: EventBus Integration (Node-Verbindung)
**Voraussetzung:** CalculateStatNode existiert in Database

**Schritt 1:** Erstelle CalculateStatNode im Logic Graph (falls nicht vorhanden)  
**Schritt 2:** Notiere die Node-ID (z.B. "calculate-stat-node-1")  
**Schritt 3:** Widget Inspector: Setze "Connected Node ID" auf diese Node-ID  
**Schritt 4:** Öffne Browser Console (F12)  

**✅ Erwartetes Ergebnis:**
- Console Log: `[StatDisplayWidget] Connected to node: calculate-stat-node-1`
- Widget zeigt Stat-Wert vom Node (nicht "0")
- Keine "⚠️ No Node connected" Warnung

**EventBus Kommunikation:**
```
Widget Mount → publish('node:get-value:${nodeId}')
Node → publish('node:value:${nodeId}', { value, baseValue, modifier })
Widget → Updates display with new values
```

**❌ Fehler-Fall:**
- Widget zeigt "0" trotz Node → EventBus subscription fehlt
- Warnung bleibt sichtbar → nodeId nicht korrekt übergeben
- Console Error → Node existiert nicht in Database

---

### Test 5: Modifier-Anzeige
**Schritt 1:** Widget Inspector: Aktiviere "Show Modifier" Checkbox  
**Schritt 2:** CalculateStatNode: Setze `modifier: 15`  

**✅ Erwartetes Ergebnis:**
- Widget zeigt: **"75 +15"** (value + modifier)
- Modifier-Farbe: **Grün** (#51cf66)

**Schritt 3:** CalculateStatNode: Setze `modifier: -10`  

**✅ Erwartetes Ergebnis:**
- Widget zeigt: **"75 -10"**
- Modifier-Farbe: **Rot** (#ff6b6b) - automatisch!

**❌ Fehler-Fall:**
- Modifier nicht sichtbar → showModifier Property nicht funktional
- Farbe falsch → Conditional Logic in StatDisplayWidget.tsx fehlt

---

## 🚨 Bekannte Probleme & Workarounds

### Problem 1: Widget nicht in Library sichtbar
**Ursache:** WidgetManifestService cache  
**Lösung:** Server neu starten (`npm run dev`)

### Problem 2: Alte Properties im Inspector
**Ursache:** Browser-Cache  
**Lösung:** Hard Reload (Ctrl+Shift+R) oder Clear Cache

### Problem 3: Styles nicht im Windows Editor
**Ursache:** ui-widget-manifest.json nicht geladen  
**Lösung:** Prüfe File-Path in UIEditorPanel.tsx componentRegistry

---

## ✅ Erfolgs-Kriterien

- [ ] **Inspector:** NUR 3 Properties (nodeId, label, showModifier)
- [ ] **Windows Editor:** 5 Style-Kategorien sichtbar (sizing, colors, typography, spacing, borders)
- [ ] **Widget Design:** Vollständig im Windows Editor anpassbar (Farben, Größen, etc.)
- [ ] **EventBus:** Node-Updates werden empfangen und angezeigt
- [ ] **Modifier:** Optional sichtbar, Farbe automatisch (grün/rot)
- [ ] **Anwendungsarchitektur.json:** StatDisplayWidget Eintrag vorhanden

---

## 📝 Nächste Schritte

Nach erfolgreicher Validierung:
1. ✅ Changelog.md aktualisieren (W1.1.0 CRITICAL FIX)
2. ⏳ W1.1.1: CalculateStatNode Implementation (nächster Subtask)
3. ⏳ W1.1.2: Node-Widget Live-Integration Tests
4. ⏳ W1.1.3: Layout Widget Integration (Section/Column)

---

**Test durchgeführt von:** [Name]  
**Datum:** [Datum]  
**Status:** [ ] Passed / [ ] Failed  
**Notizen:**

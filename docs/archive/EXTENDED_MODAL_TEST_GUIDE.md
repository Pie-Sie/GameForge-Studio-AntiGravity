# Extended Properties Modal - Test Guide

## 🎯 Zweck
Verifizieren dass Extended Properties Modal (Beta) korrekt funktioniert.

---

## ✅ Implementation Complete

### **Neue Features:**
1. **Extended (beta) Button** im Widget Inspector
2. **Verschiebbares Modal** (Drag Header)
3. **Skalierbares Modal** (Resize Handle rechts unten)
4. **5 Kategorien verschoben** vom Inspector zum Modal:
   - Text Styling (Text Shadow)
   - Text Transform
   - Text Gradient
   - Background Gradient
   - Shadow (Box Shadow)

---

## 📋 Architektur

### **Files Changed:**
1. `src/core/ui/modals/ExtendedPropertiesModal.tsx` (NEU)
   - Draggable Modal Component
   - 5 Kategorien mit Properties
   - GradientStops Sub-Component
   - Resize Handler

2. `src/core/ui/WidgetInspector.tsx` (MODIFIED)
   - Extended Button hinzugefügt
   - Modal State (isExtendedModalOpen)
   - Extended Kategorien aus Inspector entfernt
   - Modal Rendering

3. `package.json` (MODIFIED)
   - react-draggable dependency hinzugefügt

---

## 🧪 Manuelle Test Cases

### **SETUP**
1. Browser: http://localhost:3000
2. UI Editor öffnen
3. Label Widget selektieren
4. Widget Inspector rechts öffnet

---

### **TEST CASE 1: Extended Button sichtbar**
**Schritte:**
1. Widget Inspector prüfen
2. Nach "Edit Section Styles" und "Edit Column Styles" Buttons suchen
3. Darunter sollte "⚙️ Extended (beta)" Button sein

**Erwartetes Ergebnis:**
- ✅ Extended Button ist sichtbar
- ✅ Button hat blauen Background (#2d4a7a)
- ✅ Button ist unterhalb Column Edit Button
- ✅ Button ist volle Breite

---

### **TEST CASE 2: Modal öffnet & schließt**
**Schritte:**
1. Extended Button klicken
2. Modal sollte erscheinen
3. Close Button (✕) rechts oben klicken

**Erwartetes Ergebnis:**
- ✅ Modal öffnet centered
- ✅ Modal hat Overlay (halbtransparent schwarz)
- ✅ Modal Header: "Extended Properties (Beta)"
- ✅ Close Button funktioniert (Modal schließt)
- ✅ Browser Console: 0 Fehler

---

### **TEST CASE 3: Modal verschiebbar**
**Schritte:**
1. Extended Button klicken
2. Modal Header anklicken & festhalten
3. Maus bewegen (Drag)
4. Loslassen

**Erwartetes Ergebnis:**
- ✅ Modal folgt Mausposition
- ✅ Cursor wird zu "move" (Hand-Icon)
- ✅ Modal bleibt im Viewport (bounds)
- ✅ Keine Artefakte beim Dragging

---

### **TEST CASE 4: Modal skalierbar**
**Schritte:**
1. Extended Button klicken
2. Resize Handle rechts unten (↘ Symbol) anklicken & festhalten
3. Maus nach rechts/unten bewegen
4. Loslassen

**Erwartetes Ergebnis:**
- ✅ Modal wird größer/kleiner
- ✅ Cursor wird zu "nwse-resize" (Diagonal-Pfeile)
- ✅ Min-Size: 400x500 (nicht kleiner!)
- ✅ Content scrollt wenn zu klein

---

### **TEST CASE 5: Alle 5 Kategorien vorhanden**
**Schritte:**
1. Extended Button klicken
2. Modal Content scrollen
3. Alle Kategorien prüfen

**Erwartetes Ergebnis:**
- ✅ **Text Styling:**
  - Text Shadow Preset (Dropdown)
  - Text Shadow Color (Color Picker)
  - Custom Shadow CSS (Input - nur wenn Preset = "custom")
  - Vertical Align (Dropdown)

- ✅ **Text Transform:**
  - Text Transform (Dropdown)
  - Text Decoration Line (Dropdown)
  - Text Decoration Style (Dropdown)
  - Text Decoration Color (Color Picker)

- ✅ **Text Gradient:**
  - Enable Text Gradient (Checkbox)
  - Gradient Type (Dropdown - nur wenn enabled)
  - Angle (Number Input)
  - Stop 1 Color + Position
  - Stop 2 Color + Position
  - Stop 3-5 Enable Checkboxes + Color/Position (wenn enabled)

- ✅ **Background Gradient:**
  - Enable Background Gradient (Checkbox)
  - Gradient Type (Dropdown)
  - Angle (Number Input)
  - Stop 1-5 (gleiche Struktur wie Text Gradient)

- ✅ **Box Shadow:**
  - Enable Box Shadow (Checkbox)
  - Box Shadow Preset (Dropdown)
  - Shadow Color (Color Picker)
  - Custom Properties: X/Y/Blur/Spread (nur wenn Preset = "custom")

---

### **TEST CASE 6: Properties funktionieren**
**Schritte:**
1. Extended Button klicken
2. Text Styling Kategorie öffnen
3. Text Shadow Preset: "Soft Shadow" wählen
4. Text Shadow Color: Rot (#ff0000) wählen
5. Modal schließen
6. Label Widget im Canvas prüfen

**Erwartetes Ergebnis:**
- ✅ Label Widget hat roten Soft Shadow
- ✅ Changes werden sofort übernommen (EventBus)
- ✅ Browser Console: 0 Fehler
- ✅ Widget re-rendert korrekt

---

### **TEST CASE 7: Inspector hat KEINE Extended Properties mehr**
**Schritte:**
1. Widget Inspector scrollen
2. Properties Gruppen prüfen

**Erwartetes Ergebnis:**
- ✅ **NICHT mehr sichtbar:**
  - textStyling Gruppe
  - textTransform Gruppe
  - textGradient Gruppe
  - backgroundGradient Gruppe
  - shadow Gruppe

- ✅ **Noch sichtbar:**
  - Properties Gruppe
  - Sizing Gruppe
  - Typography Gruppe
  - Alignment Gruppe
  - Border Gruppe
  - Spacing Gruppe

---

### **TEST CASE 8: Text Gradient im Modal**
**Schritte:**
1. Extended Button klicken
2. Text Gradient Kategorie öffnen
3. Enable Text Gradient: ✅
4. Stop 1 Color: Red (#ff0000), Position: 0%
5. Stop 2 Color: Blue (#0000ff), Position: 100%
6. Stop 3 Enabled: ✅
7. Stop 3 Color: Green (#00ff00), Position: 50%
8. Modal schließen

**Erwartetes Ergebnis:**
- ✅ Label Widget hat Red → Green → Blue Gradient
- ✅ Stop 3 Properties erscheinen nur wenn Stop 3 Enabled
- ✅ Gradient rendering korrekt (background-clip: text)
- ✅ Browser Console: 0 Fehler

---

### **TEST CASE 9: Box Shadow im Modal**
**Schritte:**
1. Extended Button klicken
2. Box Shadow Kategorie öffnen
3. Enable Box Shadow: ✅
4. Box Shadow Preset: "Glow"
5. Shadow Color: Magenta (#ff00ff)
6. Modal schließen

**Erwartetes Ergebnis:**
- ✅ Label Widget hat Magenta Glow
- ✅ Shadow Color override funktioniert (kein Default rgba)
- ✅ Shadow NUR auf Text (span), NICHT auf Column
- ✅ Browser Console: 0 Fehler

---

## 🔍 DOM Inspector Guide

**Browser Console Script (Copy-Paste):**
```javascript
// Prüfe ob Extended Button vorhanden ist
const extendedButton = document.querySelector('[style*="2d4a7a"]'); // Blauer Button
console.log('Extended Button gefunden:', !!extendedButton);

// Prüfe Modal State
const modal = document.querySelector('[style*="position: fixed"]');
console.log('Modal geöffnet:', !!modal);

// Prüfe Inspector (sollte KEINE Extended Kategorien haben)
const inspector = document.querySelector('[style*="Widget Inspector"]');
const textStylingGroup = inspector?.textContent?.includes('Text Styling');
console.log('Text Styling NICHT im Inspector:', !textStylingGroup);
```

---

## ✅ Completion Criteria

- [ ] **TEST 1:** Extended Button sichtbar
- [ ] **TEST 2:** Modal öffnet & schließt
- [ ] **TEST 3:** Modal verschiebbar
- [ ] **TEST 4:** Modal skalierbar
- [ ] **TEST 5:** Alle 5 Kategorien vorhanden
- [ ] **TEST 6:** Properties funktionieren
- [ ] **TEST 7:** Inspector hat KEINE Extended Properties
- [ ] **TEST 8:** Text Gradient funktioniert
- [ ] **TEST 9:** Box Shadow funktioniert
- [ ] **Console:** 0 Errors

**STATUS:** ⏳ Warte auf User Manual Testing

---

## 📝 Notes

1. **Warum Extended Modal:**
   - Übersichtlicherer Inspector (weniger Clutter)
   - Erweiterte Properties sind "advanced" → Beta Feature
   - Separates Fenster für komplexe Editing-Workflows
   - Zukünftig: Mehr Kategorien hinzufügbar

2. **react-draggable:**
   - Library für Dragging-Funktionalität
   - bounds="parent" = Modal bleibt im Viewport
   - handle=".modal-header" = Nur Header ist draggable

3. **Resize Handler:**
   - Custom Implementation (kein react-resizable)
   - Mouse Events: onMouseDown → mousemove → mouseup
   - Min-Size: 400x500 (verhindert zu kleines Modal)

4. **EventBus Integration:**
   - onStyleChange ruft handleStyleChange auf
   - Publishes "ui-widget:update-prop" Event
   - Widget re-rendert automatisch (React State Update)

5. **Next Steps:**
   - User Testing
   - Ggf. Bug Fixes
   - Test 1 Problem analysieren (Border Isolation)
   - Database Seed Script update

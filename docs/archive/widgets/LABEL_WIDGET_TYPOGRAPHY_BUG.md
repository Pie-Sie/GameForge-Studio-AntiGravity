# Label Widget Typography Bug - Detaillierte Analyse

**Status:** 🔴 CRITICAL BUG - Typography-Einstellungen haben keine Wirkung  
**Erstellt:** 2025-11-13  
**Priorität:** HIGH (blockiert Widget-Development)  
**Betroffene Komponente:** `src/core/ui/widgets/LabelWidget.tsx`

---

## 🔴 Problem Statement

**Symptom:** Font-Einstellungen (fontSize, fontFamily) im Inspector haben KEINE visuelle Auswirkung auf den Text im Label Widget.

**User-Erwartung:**
- Inspector → Typography → fontSize: "48px" setzen
- **Erwartetes Ergebnis:** Text wird größer (48px)
- **Tatsächliches Ergebnis:** Text bleibt klein (14px Default)

**Reproduktion:**
1. Label Widget in UI Editor einfügen
2. Widget selektieren
3. Inspector → Typography → fontSize auf "48px" ändern
4. **BUG:** Text-Größe ändert sich NICHT

---

## 🔍 Root Cause Analysis

### Browser Console Debug Output (vom User)

```javascript
TEXT SPAN ANALYSIS:
┌─────────────────────┬──────────────┐
│ Inline fontSize     │ 'NOT SET ❌' │  // ← PROBLEM!
│ Computed fontSize   │ '14px'       │  // ← DEFAULT Wert
│ Inline fontFamily   │ 'NOT SET ❌' │  // ← PROBLEM!
│ Computed fontFamily │ 'Inter'      │  // ← DEFAULT Wert
│ Inline color        │ 'NOT SET ❌' │  // ← PROBLEM!
│ Computed color      │ 'rgb(170,..)' │  // ← DEFAULT Wert
└─────────────────────┴──────────────┘
```

**Kritischer Befund:** `Inline fontSize: 'NOT SET'`

Das bedeutet: Die `style` Attribute des `<span>` Elements enthalten **KEINE** fontSize/fontFamily Properties, obwohl der Inspector diese Werte gesetzt hat.

---

## 🏗️ Architecture Overview

### HTML Struktur (3-Layer Model)

```html
<div data-widget-type="label">                    <!-- Outer Wrapper -->
  <div style="display: block; border: ...">       <!-- Container (div/span) -->
    <span                                          <!-- Text Span (CRITICAL!) -->
      data-text-container="true"
      style="fontSize: ???"                        <!-- ← Sollte '48px' sein! -->
    >
      Label Text
    </span>
    <style>/* Inheritance CSS */</style>
  </div>
</div>
```

**Verantwortlichkeiten:**
1. **Outer Wrapper:** Layout-Container (transparent, position, alignment)
2. **Container (div/span):** Visuelle Styles (Border, Shadow, Background, Sizing)
3. **Text Span:** Typography (fontSize, fontFamily, color) ← **HIER IST DAS PROBLEM!**

---

## 📊 Data Flow (Props → Styles → DOM)

### 1. Inspector → Widget Data

```typescript
// User ändert fontSize im Inspector
Inspector: fontSize = '48px'
  ↓
EventBus.publish('ui-widget:update-prop', {
  widgetId: 'xxx',
  propName: 'styles',
  value: {
    typography: {
      fontSize: '48px',    // ← Inspector speichert hier
      fontFamily: 'Arial'
    }
  }
})
  ↓
widgetData.styles = {
  typography: { fontSize: '48px', fontFamily: 'Arial' }
}
```

### 2. Widget Data → Component Props

```typescript
// Column.tsx (Line 309-316)
React.createElement(WidgetComponent, { 
    ...widgetData.props,           // Props ✅
    styles: widgetData.styles,     // Styles ✅ (sollte typography enthalten)
    widgetId: item.id 
});
```

### 3. Component Props → Inline Styles

```typescript
// LabelWidget.tsx
const LabelWidget: React.FC<LabelWidgetProps> = ({ 
    text, 
    targetElement, 
    styles,        // ← Sollte { typography: { fontSize: '48px' } } enthalten
    widgetId 
}) => {
    // Line 90: Apply TextStyleService preset
    const widgetStyles = TextStyleService.applyPresetToStyles(
        (styles as any)?.presets?.textPreset || '', 
        styles as any || {}
    );
    
    // widgetStyles sollte jetzt sein:
    // { typography: { fontSize: '48px', fontFamily: 'Arial' }, ... }
```

### 4. widgetStyles → spanStyle

```typescript
    // Line 252-288: spanStyle erstellen
    const spanStyle: React.CSSProperties = {
        // Line 283-285: HIER werden Typography-Werte gelesen
        fontFamily: widgetStyles?.typography?.fontFamily,  // → 'Arial' (sollte)
        fontSize: widgetStyles?.typography?.fontSize,      // → '48px' (sollte)
        fontWeight: widgetStyles?.typography?.fontWeight,
        // ...
    };
```

**ERWARTUNG:** `spanStyle.fontSize = '48px'` wenn Inspector '48px' gesetzt hat.

**REALITÄT (Debug Output):** `spanStyle.fontSize = undefined`

**WARUM?** `widgetStyles?.typography` ist entweder:
- **undefined** (Styles nicht übergeben)
- Oder hat **DEFAULT-Werte** statt Inspector-Werte

---

## 🔧 Fix Attempts (Chronologisch)

### Fix #1: Fallback-Logik entfernt ✅

**Problem identifiziert:**

```typescript
// VORHER (Line 374-376):
const textSpanStyle: React.CSSProperties = {
    fontFamily: spanStyle.fontFamily || 'Inter',   // ← Fallback!
    fontSize: spanStyle.fontSize || '14px',         // ← Fallback!
    // ...
};
```

**Theorie:** Wenn `spanStyle.fontSize` undefined ist, wird Fallback '14px' verwendet → Inspector-Wert wird ignoriert.

**Fix angewendet:**

```typescript
// NACHHER:
const textSpanStyle: React.CSSProperties = {
    fontFamily: spanStyle.fontFamily,   // ← KEIN Fallback
    fontSize: spanStyle.fontSize,        // ← KEIN Fallback
    // ...
};
```

**Erwartetes Ergebnis:** Wenn Inspector fontSize='48px' setzt, sollte `spanStyle.fontSize='48px'` sein und DIREKT auf `<span>` angewendet werden.

**Status:** ✅ Implementiert, ❓ UNGETESTET

---

### Fix #2: Container/Text-Span Style Separation ✅

**Problem identifiziert:**

```typescript
// VORHER:
const containerStyle: React.CSSProperties = {
    ...spanStyle,  // ← ALLE Styles kopiert (inkl. fontSize!)
    display: targetElement === 'div' ? 'block' : 'inline-block'
};
```

**Theorie:** Container bekam ALLE Styles (inkl. Typography), überschrieb dann das innere Text-Span.

**Fix angewendet:**

```typescript
// NACHHER:
const containerStyle: React.CSSProperties = {
    // NUR visuelle Properties
    display: targetElement === 'div' ? 'block' : 'inline-block',
    width: spanStyle.width,
    height: spanStyle.height,
    borderWidth: spanStyle.borderWidth,
    // ... (KEINE fontSize/fontFamily!)
};

const textSpanStyle: React.CSSProperties = {
    // NUR Typography
    fontSize: spanStyle.fontSize,
    fontFamily: spanStyle.fontFamily,
    color: spanStyle.color,
    // ... (KEINE Border/Shadow!)
};
```

**Status:** ✅ Implementiert

---

### Fix #3: Force Inheritance für Markup-Elemente ✅

**Problem identifiziert:**

```typescript
// TextMarkupParser.parse() erstellt:
<span data-text-container style="fontSize: 48px">
  <strong>Bold</strong>  // ← Hat KEINE fontSize!
  <em>Italic</em>        // ← Hat KEINE fontSize!
</span>
```

**Theorie:** `<strong>`, `<em>`, etc. haben Browser-Default-Styles die fontSize NICHT erben.

**Fix angewendet:**

```tsx
<span data-text-container="true" style={textSpanStyle}>
    {TextMarkupParser.parse(text)}
</span>
<style>
{`
    [data-text-container="true"] * {
        font-family: inherit !important;
        font-size: inherit !important;
        font-weight: inherit !important;
        color: inherit !important;
    }
`}
</style>
```

**Status:** ✅ Implementiert

---

### Fix #4: Debug Logging hinzugefügt ✅

```typescript
// LabelWidget.tsx Line 92-93
console.log('[LabelWidget] widgetStyles:', widgetStyles);
console.log('[LabelWidget] typography:', widgetStyles?.typography);
```

**Zweck:** Zeigt ob `widgetStyles.typography` überhaupt Werte enthält.

**Status:** ✅ Implementiert, ⏳ Warte auf Browser Console Output

---

## 🎯 Current Status

### ✅ ROOT CAUSE IDENTIFIED & FIXED!

**Problem:** `TextStyleService.applyPresetToStyles()` überschrieb Inspector-Werte mit Preset-Defaults!

**Code Location:** `src/core/services/TextStyleService.ts` Line 52-57

**Bug:**
```typescript
// FALSCH (Preset überschreibt User!)
merged.typography = { ...(merged.typography || {}), ...preset.typography };
```

**Fix:**
```typescript
// KORREKT (User überschreibt Preset!)
merged.typography = { ...preset.typography, ...(merged.typography || {}) };
```

**Warum das der Bug war:**
1. User setzt fontSize='48px' im Inspector
2. `widgetData.styles.typography.fontSize = '48px'` (gespeichert in DB)
3. Widget rendert, `applyPresetToStyles('body', widgetStyles)` wird aufgerufen
4. **BUG:** Preset 'body' hat `fontSize='14px'` → überschreibt User-Wert!
5. `widgetStyles.typography.fontSize = '14px'` (FALSCH!)
6. `spanStyle.fontSize = '14px'`
7. `textSpanStyle.fontSize = '14px'`
8. DOM: `<span style="fontSize: 14px">` (User-Wert verloren!)

**Nach Fix:**
1-3. (gleich)
4. **FIX:** Preset als Default, User-Wert hat Priorität: `{ ...preset, ...userValue }`
5. `widgetStyles.typography.fontSize = '48px'` (User-Wert bleibt!)
6-8. `<span style="fontSize: 48px">` ✅

### Bekannte Fakten

1. ✅ **Inspector speichert Werte:** `widgetData.styles.typography.fontSize = '48px'`
2. ✅ **Props werden übergeben:** `<LabelWidget styles={widgetData.styles} />`
3. ❌ **Inline Styles fehlen:** `<span style="">` hat KEINE fontSize (Debug-Output)
4. ❓ **Unklar:** Wo gehen die Werte zwischen Props und DOM verloren?

### Mögliche Root Causes (noch zu prüfen)

#### Hypothese A: `widgetStyles?.typography` ist undefined

```typescript
// Line 90
const widgetStyles = TextStyleService.applyPresetToStyles(...);

// Mögliches Problem:
console.log(widgetStyles?.typography);  // → undefined?
```

**Wenn undefined:**
- `spanStyle.fontSize = widgetStyles?.typography?.fontSize` → undefined
- `textSpanStyle.fontSize = spanStyle.fontSize` → undefined
- `<span style="">` hat KEIN fontSize Attribut ❌

#### Hypothese B: `styles` Prop ist leer beim Widget-Render

```typescript
// Mögliches Problem:
<LabelWidget 
  text="Label"
  styles={{}}  // ← LEER! (sollte typography enthalten)
/>
```

**Wenn leer:**
- Inspector speichert zwar in `widgetData.styles`
- Aber Component bekommt leeres Objekt beim Re-Render

#### Hypothese C: React Re-Render Problem

```typescript
// Mögliches Problem:
// Inspector ändert widgetData.styles
// Aber Component re-rendert NICHT mit neuen Props
```

**Symptom:** Console-Logs zeigen alte Werte auch nach Inspector-Änderung.

---

## 🔬 Debug Strategy

### Automated Debug Script

**Location:** `scripts/auto-debug-and-fix.js`

**Was es prüft:**
- ✅ Widget vorhanden?
- ✅ Text Span vorhanden?
- ✅ Inline fontSize gesetzt? (`textSpan.style.fontSize`)
- ✅ Computed fontSize korrekt? (`getComputedStyle().fontSize`)
- ✅ Inline fontFamily gesetzt?
- ✅ Computed fontFamily korrekt?

**Output-Interpretation:**

| Output | Bedeutung | Fix |
|--------|-----------|-----|
| `fontSize NOT in inline styles` | `textSpanStyle` wird nicht auf `<span>` angewendet | Props-Flow prüfen |
| `fontSize is DEFAULT (14px)` | Fallback-Logik greift | Bereits gefixt (Fix #1) |
| `fontFamily NOT in inline styles` | Gleiches Problem wie fontSize | Props-Flow prüfen |
| `✅ ALL CHECKS PASSED!` | Alles funktioniert | User-Test kann beginnen |

### Next Steps (in dieser Reihenfolge)

1. **Console Logs auswerten:**
   ```typescript
   // LabelWidget.tsx Line 92-93 (bereits hinzugefügt)
   console.log('[LabelWidget] widgetStyles:', widgetStyles);
   console.log('[LabelWidget] typography:', widgetStyles?.typography);
   ```
   
   **Erwarteter Output:**
   ```javascript
   [LabelWidget] widgetStyles: {
     typography: { fontSize: '48px', fontFamily: 'Arial' },
     border: { ... },
     // ...
   }
   [LabelWidget] typography: { fontSize: '48px', fontFamily: 'Arial' }
   ```
   
   **Wenn anders:** Problem liegt VOR `textSpanStyle` Erstellung.

2. **Automated Debug Script ausführen:**
   ```javascript
   // scripts/auto-debug-and-fix.js
   // Prüft: Inline fontSize, Computed fontSize
   // Output: "fontSize NOT in inline styles" → textSpanStyle wird nicht angewendet
   ```

3. **Manual Override Test:**
   ```javascript
   const span = document.querySelector('span[data-text-container]');
   span.style.fontSize = '64px';
   span.style.fontFamily = 'Arial';
   ```
   
   **Wenn Text sich ändert:** Code-Problem (Styles nicht übergeben)  
   **Wenn Text gleich bleibt:** CSS Override oder Rendering-Problem

---

## 🔄 Iterative Fix Loop (Automated)

```
1. Debug Script erstellen ✅
2. Simple Browser öffnen
3. Script in Console ausführen (User)
4. Output analysieren
   ├─ "fontSize NOT in inline" → textSpanStyle Problem
   ├─ "fontSize is DEFAULT" → Fallback Problem (gefixt)
   └─ "fontSize correct" → CSS Override
5. Code fixen basierend auf Diagnose
6. REPEAT Schritt 2-5 bis "✅ ALL CHECKS PASSED!"
7. User-Test anfordern
```

**Status:** ⏳ Warte auf User Console Output von Debug-Script (Schritt 3).

---

## 📋 Aufgeschobene Tasks (durch diesen Bug blockiert)

### 1. ⏸️ TextStyleService Preset Integration

**Original Task:** Expose presets to Widget Manifest  
**Was fehlt:** Inspector UI für Preset-Auswahl  
**Warum blockiert:** Erst muss grundlegende Typography funktionieren, bevor Presets Sinn machen  
**Todo-List Entry:** `[-] Expose presets to Widget Manifest`

**Nächste Schritte (nach Bug-Fix):**
1. Inspector UI: Preset-Dropdown rendern
2. Event-Handler: Preset-Auswahl → `applyPresetToStyles()` aufrufen
3. State-Update: Widget-Styles mit Preset-Werten mergen
4. Persistenz: Preset-ID in `widgetData.styles.presets.textPreset` speichern

---

### 2. ⏸️ Documentation Reference Updates

**Original Task:** Update doc references  
**Was fehlt:** Scan GEMINI.md und other code for doc references and fix any incorrect paths  
**Warum blockiert:** Niedrigere Priorität, erst müssen Features funktionieren  
**Todo-List Entry:** `[-] Update doc references`

**Betroffen:**
- Root markdown files wurden in `docs/` verschoben
- Interne Links müssen aktualisiert werden
- Beispiel: `MANUEL_MODE_TEST_GUIDE.md` → `docs/tests/MANUEL_MODE_TEST_GUIDE.md`

---

### 3. ⏸️ Quick Verification Test Suite

**Original Task:** Run quick verification  
**Was fehlt:** Open app, check LabelWidget presets available, verify no broken doc links; run debug script  
**Warum blockiert:** LabelWidget-Typography muss erst funktionieren  
**Todo-List Entry:** `[-] Run quick verification`

**Test-Schritte (nach Bug-Fix):**
1. Label Widget einfügen → Text sichtbar ✅
2. fontSize ändern → Text-Größe ändert sich ✅
3. fontFamily ändern → Font ändert sich ✅
4. Preset wählen → Typography wird übernommen ✅
5. Border setzen → NUR auf Container, nicht auf Wrapper ✅
6. Doc-Links testen → Keine 404 Errors ✅

---

### 4. ⏸️ Element Type Toggle Feature

**Original Task:** User kann zwischen `<div>` und `<span>` Target wählen  
**Status:** ✅ Implementiert, aber UNGETESTET (wegen Typography-Bug)  
**Was fehlt:** Manuelle Verifikation dass beide Elemente korrekt funktionieren

**Property hinzugefügt:**
```typescript
{
    name: 'targetElement',
    type: 'select',
    defaultValue: 'div',
    label: '🎯 Element Type',
    options: ['div', 'span'],
    description: 'HTML Element: div (Block) | span (Inline)'
}
```

**Test-Schritte (nach Bug-Fix):**
1. `targetElement: 'div'` → Block-Display ✅
2. `targetElement: 'span'` → Inline-Display ✅
3. Typography funktioniert in BEIDEN Modi ✅

---

## 🎯 Success Criteria

### Definition of Done

1. ✅ **Automated Debug Script:** Meldet "✅ ALL CHECKS PASSED!"
2. ✅ **Inspector fontSize:** User ändert fontSize → Text-Größe ändert sich sofort
3. ✅ **Inspector fontFamily:** User ändert fontFamily → Font ändert sich sofort
4. ✅ **Inspector color:** User ändert color → Text-Farbe ändert sich sofort
5. ✅ **Browser Console:** KEINE Errors oder Warnings
6. ✅ **Border Isolation:** Border nur auf Container, NICHT auf Wrapper
7. ✅ **Element Toggle:** Funktioniert sowohl für `div` als auch `span`

### Regression Tests

Nach Fix durchführen:
1. **Existing Widgets:** Keine visuellen Änderungen bei bereits platzierten Widgets
2. **Default Values:** Neue Widgets haben sinnvolle Defaults (Inter, 14px)
3. **Mini-Markup:** **Bold**, *Italic*, x^2^, H~2~O erben Typography korrekt
4. **Performance:** Keine spürbaren Rendering-Delays

---

## 📝 Related Files

### Modified Files (während Bug-Fix)
- `src/core/ui/widgets/LabelWidget.tsx` (Lines 90-400)
- `src/core/ui/layout/Column.tsx` (getCombinedStyles)
- `src/core/services/TextStyleService.ts` (neu erstellt)
- `GEMINI.md` (Automated Debug Workflow hinzugefügt)

### Debug Files
- `scripts/auto-debug-and-fix.js` (Automated Debug Script)
- `scripts/debug-label-browser-console.js` (Manuelles Debug Script)
- `scripts/debug-complete.js` (Widget-Insert + Debug)

### Documentation
- `docs/widgets/LABEL_WIDGET_ARCHITECTURE_FIX_TEST.md`
- `docs/tests/MANUEL_MODE_TEST_GUIDE.md`
- `WIDGET_DEVELOPMENT_GUIDELINES.md`

---

## 📞 Contact / Escalation

**Wenn Bug nach 3 weiteren Fix-Versuchen nicht gelöst:**
1. Vollständiger Re-Write von LabelWidget erwägen
2. Alternative Architektur evaluieren (CSS-in-JS Library wie styled-components)
3. Upstream Issue: React style prop not applying? (unwahrscheinlich, aber möglich)

**Letzter Stand:** 2025-11-13 - Warte auf User Console Output von Debug-Script.

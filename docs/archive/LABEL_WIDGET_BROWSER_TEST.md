# Label Widget Browser Test Guide

## ✅ PHASE 1: AUTOMATIC VERIFICATION (COMPLETED)

**Status:** Migration komplett - Manifest mit Google Fonts, Shadow Presets, Gradients, Mini-Markup

### What Was Implemented:
1. ✅ **FontPropertyService** (30 Google Fonts, 13 Shadow Presets, 6 Gradient Presets)
2. ✅ **TextMarkupParser** (x^2^, H~2~O, **bold**, *italic*, __underline__, ~~strike~~)
3. ✅ **LabelWidget.tsx** - Props Interface + Rendering Logic + Manifest (ALL updated)
4. ✅ **Manifest Properties:**
   - Google Fonts Dropdown (Inter, Roboto, Open Sans, +27 more)
   - Text Shadow Presets (None/Soft/Hard/Glow/Emboss/Neon)
   - Box Shadow Presets (None/Custom/SM/MD/LG/XL/Inner/Glow)
   - Text Gradient (enabled, type, angle, 5 stops)
   - Background Gradient (enabled, type, angle, 5 stops)
   - Mini-Markup Help Text in `text` property

---

## 🧪 PHASE 2: MANUAL BROWSER TESTING (USER ACTION REQUIRED)

### Pre-Test Checklist:
- [ ] App läuft auf `http://localhost:3000` (bereits geöffnet im Simple Browser)
- [ ] Browser Console geöffnet (F12 → Console Tab)

---

### TEST 1: Widget Rendering (Basic Functionality)

**Schritte:**
1. Öffne http://localhost:3000
2. Prüfe Browser Console → **0 Fehler = ✅ OK**
3. Klicke "Add Widget" → Suche "Label"
4. Label Widget auf Canvas ziehen
5. Verifikation: Widget erscheint mit Text "Label"

**Expected Result:**
- ✅ Widget sichtbar
- ✅ Text "Label" angezeigt
- ✅ Console: 0 Fehler

**Error Indicators:**
- ❌ "Widget not found in WidgetRegistry: label" → WidgetRegistry registration failed
- ❌ "Cannot find module FontPropertyService" → Import path error
- ❌ Widget nicht sichtbar → Rendering error

---

### TEST 2: Google Fonts Dropdown (FontPropertyService Integration)

**Schritte:**
1. Label Widget selektieren → Inspector öffnet sich
2. Scrolle zu **Typography** Section
3. Prüfe **Font Family** Property:
   - Sollte ein **Dropdown** sein (KEIN Text-Input!)
   - Öffne Dropdown → Prüfe Optionen

**Expected Result:**
- ✅ Dropdown mit 30 Fonts:
  - Google Fonts: Inter, Roboto, Open Sans, Lato, Montserrat, Oswald, Source Sans Pro, Raleway, PT Sans, Merriweather, Nunito, Poppins, Playfair Display, Ubuntu, Rubik, Work Sans, Noto Sans, Fira Sans, Quicksand, Mulish
  - System Fonts: Arial, Helvetica, Verdana, Georgia, "Times New Roman", "Courier New", Monaco, Consolas, "Comic Sans MS", Impact

**Verification:**
1. Wähle "Roboto" → Text ändert Font auf Roboto
2. Wähle "Playfair Display" → Text ändert Font auf Playfair Display
3. Console: 0 Fehler

**Error Indicators:**
- ❌ Dropdown leer → FontPropertyService.GOOGLE_FONTS nicht geladen
- ❌ Text-Input statt Dropdown → Manifest property type falsch
- ❌ Font ändert sich nicht → CSS rendering error

---

### TEST 3: Text Shadow Presets (Preset System)

**Schritte:**
1. Inspector → **Text Styling** Section
2. Prüfe **Text Shadow Preset** Property (Dropdown)
3. Teste jedes Preset:
   - **None:** Kein Schatten
   - **Soft:** 1px 1px 2px rgba(0,0,0,0.3) - Weicher Schatten
   - **Hard:** 2px 2px 0px rgba(0,0,0,0.8) - Harter Schatten (kein Blur)
   - **Glow:** 0 0 10px rgba(255,255,255,0.8) - Leuchtender Effekt
   - **Emboss:** Dual Shadow (1px 1px weiß + -1px -1px schwarz)
   - **Neon:** Triple Glow (0 0 5px + 0 0 10px + 0 0 15px)

**Expected Result:**
- ✅ Dropdown mit 6 Optionen (none, soft, hard, glow, emboss, neon)
- ✅ Jedes Preset ändert Text Shadow sofort
- ✅ Visual: Text hat entsprechenden Shadow-Effekt

**Verification:**
- Wähle "Glow" → Text leuchtet mit weißem Schein
- Wähle "Neon" → Text hat starken Triple-Glow-Effekt
- Wähle "None" → Shadow verschwindet

**Error Indicators:**
- ❌ Dropdown leer → FontPropertyService.TEXT_SHADOW_PRESETS nicht geladen
- ❌ Shadow ändert sich nicht → Rendering logic nicht funktionsfähig
- ❌ Console Error → TextShadowPreset ID nicht gefunden

---

### TEST 4: Box Shadow Presets (Container Shadows)

**Schritte:**
1. Inspector → **Shadow** Section
2. **Enable Box Shadow** → Toggle auf `true`
3. Prüfe **Box Shadow Preset** Dropdown:
   - **none:** Kein Shadow
   - **custom:** Nutzt manuelle Controls (X/Y/Blur/Spread/Color)
   - **sm:** 0 1px 2px rgba(0,0,0,0.05)
   - **md:** 0 4px 6px rgba(0,0,0,0.1)
   - **lg:** 0 10px 15px rgba(0,0,0,0.1)
   - **xl:** 0 20px 25px rgba(0,0,0,0.15)
   - **inner:** inset 0 2px 4px rgba(0,0,0,0.06)
   - **glow:** 0 0 20px rgba(255,255,255,0.5)

**Expected Result:**
- ✅ Toggle funktioniert (enable/disable shadow)
- ✅ Dropdown mit 8 Optionen (none, custom, sm, md, lg, xl, inner, glow)
- ✅ Jedes Preset ändert Container Shadow

**Verification:**
- Wähle "lg" → Container hat großen Schatten (10px blur, 15px spread)
- Wähle "inner" → Shadow ist nach innen (inset)
- Wähle "glow" → Container leuchtet (20px blur, weiß)

**Error Indicators:**
- ❌ Toggle nicht sichtbar → boxShadowEnabled property fehlt
- ❌ Preset dropdown leer → FontPropertyService.BOX_SHADOW_PRESETS fehlt
- ❌ Shadow ändert sich nicht → Rendering logic falsch

---

### TEST 5: Text Gradient (Background-Clip Text Effect)

**Schritte:**
1. Inspector → **Text Gradient** Section
2. **Enable Text Gradient** → Toggle auf `true`
3. Konfiguriere Gradient:
   - **Type:** linear (oder radial)
   - **Angle:** 45 (Grad)
   - **Stop 1 Color:** #ff6b6b (Rot)
   - **Stop 1 Position:** 0 (%)
   - **Stop 2 Color:** #feca57 (Gelb)
   - **Stop 2 Position:** 100 (%)
4. Prüfe Text → Sollte Gradient-Effekt haben

**Expected Result:**
- ✅ Toggle funktioniert
- ✅ Text hat Rot→Gelb Gradient (45° Winkel)
- ✅ CSS: `background: linear-gradient(45deg, #ff6b6b 0%, #feca57 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent;`

**Advanced Test:**
5. Füge **Stop 3** hinzu:
   - **Stop 3 Color:** #48dbfb (Blau)
   - **Stop 3 Position:** 50 (%)
6. Verifikation: Text hat Rot→Blau→Gelb Gradient

**Error Indicators:**
- ❌ Text Gradient nicht sichtbar → `background-clip: text` nicht funktionierend
- ❌ Gradient zeigt falsche Farben → Stop-Reihenfolge/Position falsch
- ❌ Console Error → textGradient properties fehlen

---

### TEST 6: Background Gradient (Container Background)

**Schritte:**
1. Inspector → **Background Gradient** Section
2. **Enable Background Gradient** → Toggle auf `true`
3. Konfiguriere Gradient:
   - **Type:** radial
   - **Angle:** 0 (ignoriert bei radial)
   - **Stop 1 Color:** #667eea (Lila)
   - **Stop 1 Position:** 0
   - **Stop 2 Color:** #764ba2 (Dunkel Lila)
   - **Stop 2 Position:** 100
4. Prüfe Container → Sollte radial gradient background haben

**Expected Result:**
- ✅ Container hat Lila→Dunkel-Lila Radial Gradient
- ✅ CSS: `background: radial-gradient(circle, #667eea 0%, #764ba2 100%);`

**Advanced Test:**
5. Wechsle Type zu **linear** + Angle **90** (vertikal)
6. Verifikation: Container hat vertikalen linear gradient

**Error Indicators:**
- ❌ Background Gradient nicht sichtbar → rendering logic fehlt
- ❌ Radial zeigt linear → type nicht korrekt evaluiert
- ❌ Console Error → backgroundGradient properties fehlen

---

### TEST 7: Mini-Markup Syntax (TextMarkupParser)

**Schritte:**
1. Label Widget selektieren → Inspector
2. **Text** Property → Eingabefeld
3. Teste jede Markup-Syntax:
   - `x^2^` → Sollte "x²" anzeigen (Superscript)
   - `H~2~O` → Sollte "H₂O" anzeigen (Subscript)
   - `**bold text**` → Sollte "**bold text**" anzeigen (Fettschrift)
   - `*italic text*` → Sollte "*italic text*" anzeigen (Kursiv)
   - `__underline__` → Sollte unterstrichenen Text anzeigen
   - `~~strike~~` → Sollte durchgestrichenen Text anzeigen

**Expected Result:**
- ✅ `x^2^` rendert als `x<sup>2</sup>` (hochgestellt)
- ✅ `H~2~O` rendert als `H<sub>2</sub>O` (tiefgestellt)
- ✅ `**bold**` rendert als `<strong>bold</strong>`
- ✅ `*italic*` rendert als `<em>italic</em>`
- ✅ `__underline__` rendert als `<u>underline</u>`
- ✅ `~~strike~~` rendert als `<s>strike</s>`

**Combination Test:**
4. Eingabe: `The formula is H~2~O + O^2^ = **water** (very *important*!)`
5. Verifikation: Alle Markups gleichzeitig funktionieren

**Error Indicators:**
- ❌ Markup wird als Plain Text angezeigt → TextMarkupParser.parse() nicht aufgerufen
- ❌ Console Error "TextMarkupParser not found" → Import fehlt
- ❌ Falsche Tokenisierung → Regex Pattern in TextMarkupParser.tsx falsch

---

### TEST 8: Help Text für Mini-Markup (UX Feature)

**Schritte:**
1. Inspector → **Text** Property
2. Prüfe ob es ein **Info Icon** (ℹ️) oder Tooltip gibt
3. Hover/Click auf Info Icon → Should show:
   ```
   Mini-Markup Syntax:
   x^2^ = Superscript (x²)
   H~2~O = Subscript (H₂O)
   **bold** = Bold
   *italic* = Italic
   __underline__ = Underline
   ~~strike~~ = Strikethrough
   ```

**Expected Result:**
- ✅ Help Text/Tooltip vorhanden mit Syntax-Beispielen
- ✅ Text stammt aus `TextMarkupParser.HELP_TEXT`

**Error Indicators:**
- ❌ Kein Info Icon → Inspector UI nicht erweitert (OPTIONAL Feature - akzeptabel!)
- ❌ Help Text leer → TextMarkupParser.HELP_TEXT fehlt

**NOTE:** Dies erfordert Inspector UI Extension (Todo Task 4) - OPTIONAL für W1.1.3!

---

## 📊 TEST RESULTS SUMMARY

### EXPECTED STATUS AFTER ALL TESTS:
```
✅ TEST 1: Widget Rendering - PASSED
✅ TEST 2: Google Fonts Dropdown - PASSED
✅ TEST 3: Text Shadow Presets - PASSED
✅ TEST 4: Box Shadow Presets - PASSED
✅ TEST 5: Text Gradient - PASSED
✅ TEST 6: Background Gradient - PASSED
✅ TEST 7: Mini-Markup Syntax - PASSED
⚠️ TEST 8: Help Text UI - OPTIONAL (Inspector Extension nicht implementiert)
```

### CONSOLE OUTPUT (Expected):
```
[Vite] connected
✅ WidgetRegistry: 15 widgets loaded
✅ Label Widget registered
0 Errors
```

### CONSOLE OUTPUT (Error Example - Should NOT appear):
```
❌ Widget not found in WidgetRegistry: label
❌ Cannot find module './FontPropertyService'
❌ textShadowPreset is not defined
❌ Uncaught TypeError: Cannot read property 'parse' of undefined
```

---

## 🐛 TROUBLESHOOTING

### Issue: "Widget not found in WidgetRegistry"
**Cause:** Tree-shaking removed LabelWidget import  
**Fix:** Check `src/core/ui/UIEditorPanel.tsx` has `void(LabelWidget)` pattern

### Issue: Font Dropdown empty
**Cause:** FontPropertyService.GOOGLE_FONTS not loaded  
**Fix:** Verify import path `../../services/FontPropertyService` in LabelWidget.tsx

### Issue: Shadow Preset dropdown shows "undefined"
**Cause:** Preset ID nicht in FontPropertyService  
**Fix:** Check manifest.styles.shadow → boxShadowPreset options array

### Issue: Gradient not visible
**Cause:** CSS `background-clip: text` requires `-webkit-` prefix  
**Fix:** Verify textGradientStyle has:
```tsx
background: gradientCSS,
WebkitBackgroundClip: 'text',
WebkitTextFillColor: 'transparent'
```

### Issue: Mini-Markup not parsed
**Cause:** TextMarkupParser.parse() nicht aufgerufen  
**Fix:** Check LabelWidget render: `{TextMarkupParser.parse(text)}`

---

## ✅ COMPLETION CRITERIA (Eigenkontrolle)

- [ ] Browser Console: **0 Errors**
- [ ] TEST 1-7: **ALL PASSED**
- [ ] Google Fonts Dropdown: **30 Fonts sichtbar**
- [ ] Shadow Presets: **6 Text + 8 Box = 14 total**
- [ ] Gradients: **Text + Background BOTH funktionieren**
- [ ] Mini-Markup: **ALL 6 syntaxes funktionieren** (^, ~, **, *, __, ~~)
- [ ] FONT_STANDART_PROPERTIES.md: **ALLE 35 Properties implementiert**
- [ ] Database Seed: **Script updated + executed** (Next Task)

---

## 🚀 NEXT STEPS (After Manual Tests)

1. **IF ALL TESTS PASS:**
   - ✅ Task 3 (Browser Test) → completed
   - ⏭️ Task 5 (Database Seed) starten
   - ⏭️ Task 6 (Eigenkontrolle) abschließen

2. **IF ERRORS FOUND:**
   - 🐛 Debug Console Errors
   - 🔧 Fix rendering logic
   - 🔄 Retry Tests

3. **OPTIONAL (Task 4):**
   - Implement Inspector UI Extensions:
     * Unit Input Renderer (value + unit dropdown)
     * Gradient Editor (stops editor + preset dropdown)
     * Shadow Editor (preset dropdown + custom controls)
     * Quick Toggles (Bold/Italic/Underline buttons)
     * Mini-Markup Help Popup (Info Icon)

---

**USER ACTION REQUIRED:** Führe Tests 1-8 manuell im Browser durch und berichte Ergebnisse!

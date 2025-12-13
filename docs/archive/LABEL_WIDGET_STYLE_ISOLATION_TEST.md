# Label Widget Style Isolation - Test Guide

## 🎯 Zweck
Verifizieren dass Border/BoxShadow/Background NICHT an Column vererbt werden.

---

## 🐛 Bugs Fixed (3/3)

### ✅ BUG 1: Border auf Column
**Root Cause:** `borderWidth/Style/Color/Radius` in `labelStyle` (Container div) → Vererbt an Column parent  
**Lösung:** Border zu `spanStyle` verschoben (Inner element)  
**Code:** Lines 257-260 in LabelWidget.tsx

### ✅ BUG 2: Box Shadow Color ohne Effekt
**Root Cause:** Hardcoded `rgba(0,0,0,0.1)` Fallback wurde IMMER verwendet statt User-Wert  
**Lösung:** Fallback entfernt + `boxShadowColor` OHNE default + `if(color)` check  
**Code:** Lines 269-283 in LabelWidget.tsx

### ✅ BUG 3: Background Highlight auf Column
**Root Cause:** `backgroundColor` in `textStyling` spread → Vererbt an Container div  
**Lösung:** `backgroundColor` aus `textStyling` gefiltert + zu `spanStyle` verschoben  
**Code:** Lines 132-135 (filter) + Line 265 (spanStyle)

---

## 📋 Architektur-Änderung

### VORHER (FALSCH - CSS Vererbung!)
```tsx
// labelStyle (Container div) - HAT Visual Properties
const labelStyle = {
    border: '14px solid purple',      // ❌ Vererbt an Column!
    boxShadow: '0 0 20px rgba(...)',  // ❌ Vererbt an Column!
    backgroundColor: 'yellow',        // ❌ Vererbt an Column!
    // ... layout properties
};

// spanStyle (Inner element) - NUR Gradient
const spanStyle = {
    background: 'linear-gradient(...)'
};
```

### NACHHER (KORREKT - Isolation!)
```tsx
// labelStyle (Container div) - NUR Layout
const labelStyle = {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    width: 'fit-content',
    padding: '10px',
    // ✅ KEINE border/boxShadow/backgroundColor
};

// spanStyle (Inner element) - ALLE Visual Properties
const spanStyle = {
    border: '14px solid purple',      // ✅ Isoliert auf span!
    boxShadow: '0 0 20px #ff00ff',    // ✅ Isoliert auf span!
    backgroundColor: 'yellow',        // ✅ Isoliert auf span!
    background: 'linear-gradient(...)' // ✅ Text Gradient
};
```

**Regel:**  
- **Container (div):** NUR Layout (flex, justifyContent, alignItems, width, height, padding, margin)
- **Inner Element (span):** ALLE Visual Styles (border, boxShadow, backgroundColor, textGradient, textShadow)

---

## 🧪 Manuelle Test Cases

### **SETUP**
1. Browser: http://localhost:3000
2. UI Editor öffnen
3. Neue Section hinzufügen
4. Column hinzufügen
5. Label Widget hinzufügen

### **TEST CASE 1: Border Isolation**
**Schritte:**
1. Windows Editor öffnen (Label Widget selektiert)
2. Border Width: `14px`
3. Border Style: `solid`
4. Border Color: Purple `#b026ff`
5. Border Radius: `8px`

**Erwartetes Ergebnis:**
- ✅ Label Text hat PURPLE BORDER mit 14px Breite
- ✅ Column hat KEINE Border (transparent/0px)
- ✅ Browser Console: 0 Fehler

**DOM Verifikation (F12 → Elements):**
```html
<!-- Container (div) - KEINE border Properties -->
<div style="display: flex; justify-content: center; ...">
    <!-- Inner (span) - border Properties HIER! -->
    <span style="border: 14px solid rgb(176, 38, 255); border-radius: 8px;">
        Mein Text
    </span>
</div>
```

---

### **TEST CASE 2: Box Shadow Color**
**Schritte:**
1. Windows Editor öffnen
2. Box Shadow Enabled: `true`
3. Box Shadow Preset: `Glow`
4. Box Shadow Color: Magenta `#ff00ff`

**Erwartetes Ergebnis:**
- ✅ Label Text hat MAGENTA GLOW (0px 0px 20px 5px #ff00ff)
- ✅ NICHT die Default-Farbe rgba(0,0,0,0.1)
- ✅ Column hat KEINE Box Shadow
- ✅ Browser Console: 0 Fehler

**DOM Verifikation:**
```html
<div style="display: flex; ...">
    <!-- boxShadow auf span, NICHT auf div! -->
    <span style="box-shadow: rgb(255, 0, 255) 0px 0px 20px 5px;">
        Mein Text
    </span>
</div>
```

---

### **TEST CASE 3: Background Highlight Isolation**
**Schritte:**
1. Windows Editor öffnen
2. Background Highlight Color: Yellow `#ffff00`

**Erwartetes Ergebnis:**
- ✅ Label Text Background ist GELB
- ✅ Column Background ist TRANSPARENT
- ✅ Browser Console: 0 Fehler

**DOM Verifikation:**
```html
<div style="display: flex; ...">
    <!-- backgroundColor auf span, NICHT auf div! -->
    <span style="background-color: rgb(255, 255, 0);">
        Mein Text
    </span>
</div>
```

---

### **TEST CASE 4: Alle 3 Properties kombiniert**
**Schritte:**
1. Border Width: `14px`, Color: Purple
2. Box Shadow: `Glow` + Magenta Color
3. Background: Yellow

**Erwartetes Ergebnis:**
- ✅ Label Text: Purple Border + Magenta Glow + Yellow Background
- ✅ Column: KEINE Border/Shadow/Background
- ✅ Alle Properties NUR auf `<span>`, NICHT auf `<div>`
- ✅ Browser Console: 0 Fehler

**Screenshot Check:**
- Label Text hat alle 3 Effekte
- Column drum herum ist clean (keine visuellen Artefakte)

---

### **TEST CASE 5: Text Gradient + Shadow Compatibility**
**Schritte:**
1. Text Gradient Enabled: `true`
2. Text Gradient: 2 Stops (Red → Blue)
3. Text Shadow Preset: `Soft Shadow`
4. Text Shadow Color: Black `#000000`

**Erwartetes Ergebnis:**
- ✅ Text hat Gradient (Red → Blue)
- ✅ Text hat Shadow (drop-shadow statt text-shadow)
- ✅ Shadow ist SCHWARZ (nicht rgba default)
- ✅ Browser Console: 0 Fehler

**Technischer Check:**
```tsx
// Wenn Gradient aktiv:
spanStyle.filter = `drop-shadow(${tempTextShadow})`; // ✅

// Wenn Gradient inaktiv:
spanStyle.textShadow = tempTextShadow; // ✅
```

---

## 🔍 DOM Inspector Guide

**Browser Console Script (Copy-Paste):**
```javascript
// Prüfe Label Widget
const widget = document.querySelector('[data-widget-id]');
const container = widget; // <div>
const span = widget.querySelector('span'); // <span>

const containerStyle = window.getComputedStyle(container);
const spanStyle = window.getComputedStyle(span);

console.log('=== CONTAINER (DIV) ===');
console.log('border:', containerStyle.border);
console.log('boxShadow:', containerStyle.boxShadow);
console.log('backgroundColor:', containerStyle.backgroundColor);

console.log('\n=== INNER (SPAN) ===');
console.log('border:', spanStyle.border);
console.log('boxShadow:', spanStyle.boxShadow);
console.log('backgroundColor:', spanStyle.backgroundColor);

// Erwartetes Ergebnis:
// Container: border = 0px, boxShadow = none, backgroundColor = rgba(0,0,0,0)
// Span: border = 14px solid rgb(176,38,255), boxShadow = rgb(255,0,255) 0px 0px 20px 5px, backgroundColor = rgb(255,255,0)
```

---

## ✅ Completion Criteria

- [x] **Code Changes:** Alle 3 Bugs gefixt
- [x] **Architecture:** Container (layout only), Span (visual properties)
- [ ] **TEST 1:** Border nur auf Text, NICHT auf Column
- [ ] **TEST 2:** Box Shadow Color (User-Wert, kein Fallback)
- [ ] **TEST 3:** Background nur auf Text, NICHT auf Column
- [ ] **TEST 4:** Alle 3 kombiniert funktionieren
- [ ] **TEST 5:** Text Gradient + Shadow compatibility
- [ ] **DOM Verify:** Container hat KEINE visual properties
- [ ] **Console:** 0 Errors

**STATUS:** ⏳ Warte auf User Manual Testing

---

## 📝 Notes

1. **Warum Isolation wichtig ist:**
   - Verhindert CSS Vererbung an parent Column
   - Cleane Separation of Concerns (Layout vs Visual)
   - Bessere Wartbarkeit + Debugging

2. **Previous "Border Isolation" Fix war FALSCH:**
   - Session 3: Border zu labelStyle verschoben (Container)
   - Heute: Border zu spanStyle verschoben (Inner element)
   - Lesson: "Isolation" = AWAY from container, not TO container

3. **Service Pattern:**
   - FontPropertyService hat Presets für Shadows/Gradients
   - TextMarkupParser hat Mini-Markup für inline Styling
   - Alles wiederverwendbar für andere Widgets!

4. **Next Steps (nach Testing):**
   - Database Seed Script update
   - Execute seed script
   - Eigenkontrolle: Alle 35 FONT_STANDART_PROPERTIES
   - Changelog Entry

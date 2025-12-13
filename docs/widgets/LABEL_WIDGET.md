# LabelWidget - Complete Documentation

**Version:** 1.0  
**Status:** ✅ Production Ready  
**Created:** 2025-11-14  
**Category:** Text Display Widget

---

## 📋 Overview

**LabelWidget** ist ein reines Text-Display-Widget für statische Labels, UI-Beschriftungen und Content-Text. Es unterstützt Text-Presets, Mini-Markup (bold/italic/sub/super) und Element Type Toggle (div vs span).

### Key Features
- ✅ Text Presets (heading-1, heading-2, body, caption)
- ✅ Mini-Markup Support (**bold**, *italic*, x^2^, H~2~O)
- ✅ Element Type Toggle (Block/Inline Mode)
- ✅ Visual Editor Indicators (solid = div, dashed = span)
- ✅ Property-Template-Services Integration
- ❌ NO Node Connection (pure static text)

---

## 🎯 Use Cases (Template Admin)

### 1. UI Labels
```
Character Screen:
- "Health:" → LabelWidget (heading-2)
- "Mana:" → LabelWidget (heading-2)
- "Level:" → LabelWidget (body)
```

### 2. Section Headers
```
Inventory Screen:
- "Equipment" → LabelWidget (heading-1, div mode)
- "Weapons" → LabelWidget (heading-2, div mode)
- "Item: Sword of Light" → LabelWidget (body, span mode)
```

### 3. Form Labels
```
Settings Screen:
- "Username:" → LabelWidget (body, inline)
- "Email:" → LabelWidget (body, inline)
```

---

## 🔧 Properties

### Basic Properties

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `text` | string | "Label" | Text content. Supports mini-markup: `**bold**`, `*italic*`, `x^2^`, `H~2~O` |
| `targetElement` | select | "div" | Rendering mode: `div` (Block) or `span` (Inline) |

### Style Groups

#### Presets
| Property | Type | Default | Options | Description |
|----------|------|---------|---------|-------------|
| `textPreset` | select | '' | '', 'heading-1', 'heading-2', 'body', 'caption' | Quick text style presets. Overrides typography when selected. |

**Preset Values:**
- **heading-1:** 28px, 700 weight
- **heading-2:** 22px, 600 weight
- **body:** 14px, 400 weight
- **caption:** 12px, 400 weight

#### Typography
| Property | Type | Default | Options | Description |
|----------|------|---------|---------|-------------|
| `fontSize` | string | "16px" | - | Font size with unit |
| `fontFamily` | select | "Inter" | Inter, Arial, Courier New, Georgia, Times New Roman, Verdana | Font typeface |
| `fontWeight` | select | "400" | 100-900 | Font thickness |
| `color` | color | "#eeeeee" | - | Text color |

#### Border
| Property | Type | Default | Options | Description |
|----------|------|---------|---------|-------------|
| `borderWidth` | string | "0px" | - | Border thickness |
| `borderStyle` | select | "solid" | none, solid, dashed, dotted, double | Border line style |
| `borderColor` | color | "#ffffff" | - | Border color |

---

## 👁️ Visual Indicators (Editor Mode)

**Problem:** User kann nicht sehen ob Widget `div` oder `span` ist (beide sehen gleich aus).

**Lösung:** Visual Indicators mit `outline` CSS Property.

### Indicator Logic

```typescript
// ONLY show outline when NO user-defined border
outline: (!borderWidth || borderWidth === '0px')
    ? (targetElement === 'div' 
        ? '1px solid rgba(100, 150, 255, 0.3)'  // Block Mode: SOLID
        : '1px dashed rgba(100, 150, 255, 0.3)' // Inline Mode: DASHED
      )
    : undefined // User border takes precedence
```

### Visual Examples

**Block Mode (div):**
```
┌─────────────────────┐ ← Solid blue outline (1px)
│  Label Text         │
└─────────────────────┘
```

**Inline Mode (span):**
```
┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐ ← Dashed blue outline (1px)
   Label Text
└ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘
```

**With User Border (any mode):**
```
┌═════════════════════┐ ← User-defined border (no outline!)
║  Label Text         ║
└═════════════════════┘
```

### Inspector Labels

```typescript
optionLabels: [
    'Block Mode (div - solid outline)', 
    'Inline Mode (span - dashed outline)'
]
```

Template Admin sieht im Inspector:
- **Block Mode (div - solid outline)** ← Klar erklärt!
- **Inline Mode (span - dashed outline)** ← Klar erklärt!

---

## 📐 Architecture

### Component Structure

```
LabelWidget (Container Element: div OR span)
├─ containerStyle (Border, Shadow, BG, Sizing, Spacing)
│  └─ outline: Visual Indicator (Editor Mode only)
└─ Inner <span> (Typography Element)
   └─ textSpanStyle (Font, Color, Text Effects)
      └─ Parsed Content (Mini-Markup rendered as HTML)
```

**WICHTIG:** Typography MUSS auf `<span>` angewendet werden, NICHT auf Container!

### Style Separation

```typescript
// ❌ FALSCH: Typography auf Container
<div style={{ fontSize: '16px', color: '#fff', border: '1px solid #fff' }}>
    Text
</div>

// ✅ RICHTIG: Typography auf Inner Span
<div style={{ border: '1px solid #fff', outline: '1px solid rgba(100,150,255,0.3)' }}>
    <span style={{ fontSize: '16px', color: '#fff' }}>
        Text
    </span>
</div>
```

**Warum?** Text-Effekte (Gradient, Shadow, Transform) funktionieren nur auf inline-Elementen.

---

## 🧪 Testing

### Manual Tests

#### Test 1: Text Preset Selection
1. Add LabelWidget to UI Editor
2. Inspector → Text Preset → Select "heading-1"
3. **Expected:** 
   - Text becomes large & bold (28px, 700)
   - Inspector fontSize shows "28px"
   - Inspector fontWeight shows "700"

#### Test 2: Element Type Toggle
1. Add LabelWidget
2. Inspector → Element Type → "Block Mode (div - solid outline)"
3. **Expected:** Widget has **solid blue outline**
4. Inspector → Element Type → "Inline Mode (span - dashed outline)"
5. **Expected:** Widget has **dashed blue outline**

#### Test 3: User Border Overrides Outline
1. Add LabelWidget
2. Inspector → Border Width → "2px"
3. Inspector → Border Color → "#ff0000"
4. **Expected:** 
   - Widget shows RED user border
   - NO blue outline (user border takes precedence)

#### Test 4: Mini-Markup Rendering
1. Add LabelWidget
2. Inspector → Text → "This is **bold** and *italic* text with x^2^ and H~2~O"
3. **Expected:**
   - "bold" rendered as `<strong>`
   - "italic" rendered as `<em>`
   - "x^2^" rendered as `x<sup>2</sup>`
   - "H~2~O" rendered as `H<sub>2</sub>O`

### Automated Tests (Browser Console)

```javascript
// Check LabelWidget exists
const labelWidget = document.querySelector('[data-widget-type="label"]');
console.log('LabelWidget found:', !!labelWidget);

// Check outline style
const outline = getComputedStyle(labelWidget).outline;
console.log('Outline:', outline); // Should be "1px solid/dashed rgba(...)"

// Check inner span typography
const innerSpan = labelWidget.querySelector('span');
const fontSize = getComputedStyle(innerSpan).fontSize;
console.log('Inner span fontSize:', fontSize);
```

---

## 🐛 Known Issues & Limitations

### Limitations
- ❌ NO Node Connection (use `StatDisplayWidget` for dynamic text)
- ❌ NO Event Handlers (pure display widget)
- ❌ Mini-Markup limited to: bold, italic, sup, sub

### Workarounds
- For dynamic text: Use `StatDisplayWidget` + Node
- For clickable text: Wrap in `ButtonWidget`
- For complex markup: Use HTML Widget (wenn verfügbar)

---

## 📚 Related Documentation

- **Property-Template-Services:** `docs/services/PROPERTY_TEMPLATE_SERVICES.md`
- **TextStyleService:** `docs/services/TEXT_STYLE_SERVICE.md`
- **Widget Development Guidelines:** `docs/WIDGET_DEVELOPMENT_GUIDELINES.md`
- **Visual Indicators Pattern:** `docs/WIDGET_DEVELOPMENT_GUIDELINES.md#editor-visual-indicators-pattern`

---

## 🔄 Changelog

### v1.0 (2025-11-14)
- ✅ Initial release
- ✅ Text Presets integration (TextStyleService)
- ✅ Element Type Toggle (div/span)
- ✅ Visual Editor Indicators (solid/dashed outline)
- ✅ Mini-Markup support (bold/italic/sup/sub)
- ✅ Property-Template-Services integration
- ✅ Inspector auto-update on preset selection

---

## 💡 Template Admin Tips

### Tip 1: Use Text Presets for Consistency
```
❌ NICHT: Jedes Label manuell stylen (fontSize, fontWeight)
✅ BESSER: Text Preset verwenden (heading-1, body, caption)
```

### Tip 2: Choose Element Type Based on Layout
```
Block Mode (div):
- Section Headers
- Standalone Labels
- Full-width Text

Inline Mode (span):
- Form Labels (neben Input Fields)
- Inline Text (innerhalb Paragraphs)
- Kompakte UI Elements
```

### Tip 3: Visual Indicators nur im Editor
```
Editor: Solid/Dashed Outlines sichtbar
Game: Keine Outlines (nur wenn User Border definiert)
```

### Tip 4: Mini-Markup für einfache Formatierung
```
"HP: **100** / *200*" → HP: 100 / 200
"Level ^2^ Character" → Level ² Character
"H~2~O" → H₂O
```

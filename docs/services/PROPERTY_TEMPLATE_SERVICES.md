# Property-Template-Services - Architektur & Usage Guide

**Version:** 1.0  
**Datum:** 2025-11-14  
**Status:** Core Architecture - VERBINDLICH für alle Widget-Entwicklungen

---

## 🎯 Vision & Zweck

**Problem:** Ohne zentrale Property-Templates hat jedes Widget individuelle Property-Definitionen → Inkonsistenzen, doppelte Arbeit, schwer wartbar.

**Lösung:** **Property-Template-Services** liefern wiederverwendbare, standardisierte Property-Definitionen für alle Widgets.

---

## 📐 DRY Principle (Don't Repeat Yourself)

### ❌ VORHER (Anti-Pattern):
```typescript
// LabelWidget.tsx
const properties = [
    { name: 'fontSize', type: 'number', min: 8, max: 72, defaultValue: 14 },
    { name: 'fontFamily', type: 'select', options: ['Arial', 'Roboto'] },
    { name: 'color', type: 'color', defaultValue: '#000000' }
];

// HeadingWidget.tsx (Duplikat! Andere Werte!)
const properties = [
    { name: 'textSize', type: 'number', min: 10, max: 100, defaultValue: 24 }, // ❌ Andere Property-Namen!
    { name: 'font', type: 'select', options: ['Inter', 'Lato'] }, // ❌ Andere Fonts!
    { name: 'textColor', type: 'color', defaultValue: '#333333' } // ❌ Andere Defaults!
];
```

### ✅ NACHHER (Correct Pattern):
```typescript
// LabelWidget.tsx
import { FontPropertyService } from '@/core/services/FontPropertyService';
import { ColorPropertyService } from '@/core/services/ColorPropertyService';

const properties = [
    ...FontPropertyService.getFontFamilyPropertyTemplate(),
    ...FontPropertyService.getFontSizePropertyTemplate(),
    ...ColorPropertyService.getColorPropertyTemplate('textColor', '#000000')
];

// HeadingWidget.tsx (Identische Properties!)
import { FontPropertyService } from '@/core/services/FontPropertyService';
import { ColorPropertyService } from '@/core/services/ColorPropertyService';

const properties = [
    ...FontPropertyService.getFontFamilyPropertyTemplate(),
    ...FontPropertyService.getFontSizePropertyTemplate(), // ✅ Gleiche Options!
    ...ColorPropertyService.getColorPropertyTemplate('textColor', '#000000') // ✅ Konsistenz!
];
```

---

## 🗂️ Verfügbare Property-Template-Services

| Service | Zweck | Wichtigste Templates |
|---------|-------|---------------------|
| **TextStyleService** | Text Presets (heading-1, body, etc.) | `getPresets()`, `applyPresetToStyles()` |
| **FontPropertyService** | Font Family, Size, Weight, Shadow | `getFontFamilyPropertyTemplate()`, `getFontSizePropertyTemplate()` |
| **ColorPropertyService** | Brand/Status/Neutral Colors, Opacity | `getColorPropertyTemplate()`, `getOpacityPropertyTemplate()` |
| **BorderPropertyService** | Border Style, Width, Radius | `getCompleteBorderProperties()`, `getBorderRadiusPropertyTemplate()` |
| **SpacingPropertyService** | Padding, Margin, Gap (8px Grid) | `getPaddingPropertyTemplate()`, `getMarginPropertyTemplate()` |
| **AnimationPropertyService** | Fade, Slide, Bounce, Level-Up | `getCompleteAnimationProperties()`, `getAnimationPresetPropertyTemplate()` |
| **NodePropertyTemplateService** | Node Integration (3-Mode System) | `getCompleteNodeIntegrationProperties()`, `getNodeModePropertyTemplate()` |
| **HoverPropertyService** | Hover-Designs (Mouse-over Tooltips/Overlays) | `getCompleteHoverProperties()`, `getHoverDesignIdPropertyTemplate()` |

---

## 📚 Service-Details

### 1. TextStyleService
**Verwendung:** Text-basierte Widgets (Label, Heading, Paragraph)

**Presets:**
- `heading-1` - 28px, Bold, Inter
- `heading-2` - 22px, Bold, Inter
- `body` - 14px, Normal, Inter
- `caption` - 12px, Normal, Inter

**API:**
```typescript
import { TextStyleService } from '@/core/services/TextStyleService';

// Get all presets
const presets = TextStyleService.getPresets();

// Apply preset to widget styles (User values override preset!)
const mergedStyles = TextStyleService.applyPresetToStyles('heading-1', userStyles);
```

---

### 2. FontPropertyService
**Verwendung:** Alle Widgets mit Text-Styling

**Features:**
- Google Fonts Top 20 + System Fonts
- Font Size Units (px, em, rem, %)
- Text Shadow Presets (soft, hard, glow, neon)

**API:**
```typescript
import { FontPropertyService } from '@/core/services/FontPropertyService';

// Get font family options
const fonts = FontPropertyService.GOOGLE_FONTS; // ['Inter', 'Roboto', ...]

// Get property template for manifests
const fontFamilyProperty = FontPropertyService.getFontFamilyPropertyTemplate();
// Returns: { name: 'fontFamily', type: 'select', options: [...], defaultValue: 'Inter' }
```

---

### 3. ColorPropertyService
**Verwendung:** Alle Widgets mit Farb-Properties

**Color Categories:**
- **Brand Colors:** primary, secondary, accent, dark, light
- **Status Colors:** success, warning, error, info
- **Neutral Colors:** white, gray-100 bis gray-900, black

**API:**
```typescript
import { ColorPropertyService } from '@/core/services/ColorPropertyService';

// Get color property template
const colorProp = ColorPropertyService.getColorPropertyTemplate('backgroundColor', '#f8f9fa');

// Get opacity template
const opacityProp = ColorPropertyService.getOpacityPropertyTemplate('backgroundOpacity', 0.8);

// Convert HEX to RGBA
const rgba = ColorPropertyService.hexToRgba('#0073e6', 0.5); // 'rgba(0, 115, 230, 0.5)'
```

---

### 4. BorderPropertyService
**Verwendung:** Alle Widgets mit Border-Styling

**Features:**
- Border Styles (solid, dashed, dotted, double, 3D styles)
- Border Radius Presets (none, sm, md, lg, xl, full/circle)
- Border Width Options (0-5px)

**API:**
```typescript
import { BorderPropertyService } from '@/core/services/BorderPropertyService';

// Get complete border property set (Style + Width + Radius + Color)
const borderProps = BorderPropertyService.getCompleteBorderProperties('border');
// Returns: [borderStyle, borderWidth, borderRadius, borderColor]

// Get single property
const radiusProp = BorderPropertyService.getBorderRadiusPropertyTemplate('borderRadius', '8px');
```

---

### 5. SpacingPropertyService
**Verwendung:** Alle Widgets mit Layout-Properties

**Spacing Scale:** 8px Base Grid System
- none (0), xs (4px), sm (8px), md (12px), lg (16px), xl (24px), 2xl (32px), 3xl (48px), 4xl (64px)

**API:**
```typescript
import { SpacingPropertyService } from '@/core/services/SpacingPropertyService';

// Get padding/margin templates
const paddingProp = SpacingPropertyService.getPaddingPropertyTemplate('padding', '8px');
const marginProp = SpacingPropertyService.getMarginPropertyTemplate('margin', '0');

// Get directional properties (for advanced widgets)
const paddingProps = SpacingPropertyService.getDirectionalPaddingProperties('padding');
// Returns: [paddingTop, paddingRight, paddingBottom, paddingLeft]
```

---

### 6. AnimationPropertyService
**Verwendung:** Alle Widgets mit Animation-Support (Gamification!)

**Animation Presets:**
- `fade-in`, `fade-out` - Opacity transitions
- `slide-in-left`, `slide-in-right` - Slide animations
- `bounce`, `pulse`, `shake` - Interactive effects
- `scale-up`, `rotate-360` - Transform animations
- `level-up` - Celebration animation (Gamification!)

**API:**
```typescript
import { AnimationPropertyService } from '@/core/services/AnimationPropertyService';

// Get complete animation property set
const animProps = AnimationPropertyService.getCompleteAnimationProperties('animation');
// Returns: [animationPreset, animationDuration, animationEasing, animationDelay, animationLoop]

// Get CSS keyframes for preset
const keyframes = AnimationPropertyService.generateKeyframes('levelUp');
// Returns: '@keyframes levelUp { ... }'
```

---

### 7. NodePropertyTemplateService
**Verwendung:** Alle Widgets mit Logic Graph Node-Integration

**3-Mode System:**
- **manual:** No Nodes, Inspector values only
- **combined:** Single Node controls all properties
- **separate:** Each property has own Node

**API:**
```typescript
import { NodePropertyTemplateService } from '@/core/services/NodePropertyTemplateService';

// Get complete node integration properties
const nodeProps = NodePropertyTemplateService.getCompleteNodeIntegrationProperties(['label', 'value']);
// Returns: [nodeMode, combinedNodeId, labelNodeId, valueNodeId]

// Get active node ID in widget
const nodeId = NodePropertyTemplateService.getActiveNodeId(props, 'value');

// Get EventBus event name for node
const eventName = NodePropertyTemplateService.getNodeValueEventName('stat-node-123');
// Returns: 'node:value:stat-node-123'
```

**SIEHE:** `docs/WIDGET_NODE_INTEGRATION_GUIDE.md` für vollständige Node-Integration Patterns

---

### 8. HoverPropertyService (NEU - 2025-11-15)
**Verwendung:** Alle Widgets die Hover-Designs anzeigen können (NICHT: Windows, Functions)

**Hover-Position-Options:**
- `top`, `top-left`, `top-right`
- `bottom`, `bottom-left`, `bottom-right`
- `left`, `right`, `center` (Overlay)

**API:**
```typescript
import { HoverPropertyService } from '@/core/services/HoverPropertyService';

// Get complete hover properties for manifest
const hoverProps = HoverPropertyService.getCompleteHoverProperties();
// Returns: [hoverDesignId, hoverPosition, hoverOffset, hoverDelay, hoverAnimation, closeOnMouseLeave, persistent]

// Check if widget type supports hover-designs
const canHover = HoverPropertyService.isHoverEnabled('label'); // true
const noHover = HoverPropertyService.isHoverEnabled('empty-window'); // false

// Calculate hover position (Runtime)
const cssPos = HoverPropertyService.calculateHoverPosition(
    widgetRect, { width: 200, height: 100 }, 'top', '8px'
);
```

**Hover-Design Workflow:**
1. Template Admin erstellt Hover im Windows Editor (displayMode: 'hover')
2. Widget Inspector: hoverDesignId dropdown zeigt verfügbare Hover-Designs
3. Runtime: Widget lädt Hover-Design aus WindowDefinitionService on mouse-enter
4. Position calculation via calculateHoverPosition()
5. Render as overlay with animation

---

## 🔧 Usage Patterns

### Pattern 1: Widget Manifest mit Property-Templates

```typescript
// src/core/services/WidgetManifestService.ts
import { FontPropertyService } from './FontPropertyService';
import { ColorPropertyService } from './ColorPropertyService';
import { BorderPropertyService } from './BorderPropertyService';
import { SpacingPropertyService } from './SpacingPropertyService';
import { NodePropertyTemplateService } from './NodePropertyTemplateService';

class WidgetManifestService {
    getManifest(widgetType: string): WidgetManifest {
        switch (widgetType) {
            case 'label':
                return {
                    type: 'label',
                    name: 'Label Widget',
                    category: 'Basic',
                    properties: [
                        { name: 'text', type: 'string', label: 'Text', defaultValue: 'Label' },
                        
                        // ✅ Font Properties (via FontPropertyService)
                        ...FontPropertyService.getFontFamilyPropertyTemplate(),
                        ...FontPropertyService.getFontSizePropertyTemplate(),
                        ...FontPropertyService.getFontWeightPropertyTemplate(),
                        
                        // ✅ Color Properties (via ColorPropertyService)
                        ...ColorPropertyService.getColorPropertyTemplate('textColor', '#000000'),
                        ...ColorPropertyService.getColorPropertyTemplate('backgroundColor', 'transparent'),
                        
                        // ✅ Border Properties (via BorderPropertyService)
                        ...BorderPropertyService.getCompleteBorderProperties('border'),
                        
                        // ✅ Spacing Properties (via SpacingPropertyService)
                        ...SpacingPropertyService.getPaddingPropertyTemplate('padding', '8px'),
                        
                        // ✅ Node Integration (via NodePropertyTemplateService)
                        ...NodePropertyTemplateService.getCompleteNodeIntegrationProperties(['text'])
                    ]
                };
            // ... other widgets
        }
    }
}
```

---

### Pattern 2: Widget Component mit Property-Service-Usage

```typescript
// src/core/ui/widgets/LabelWidget.tsx
import React, { useEffect, useState } from 'react';
import { TextStyleService } from '@/core/services/TextStyleService';
import { NodePropertyTemplateService } from '@/core/services/NodePropertyTemplateService';
import { EventBus } from '@/core/EventBus';

interface LabelWidgetProps {
    text: string;
    textPreset?: string;
    nodeMode: 'manual' | 'combined' | 'separate';
    combinedNodeId?: string;
    textNodeId?: string;
    // ... other properties
}

export const LabelWidget: React.FC<LabelWidgetProps> = (props) => {
    const [displayText, setDisplayText] = useState(props.text);

    useEffect(() => {
        // ✅ Get active node ID via NodePropertyTemplateService
        const nodeId = NodePropertyTemplateService.getActiveNodeId(props, 'text');
        
        if (!nodeId) {
            setDisplayText(props.text);
            return;
        }

        // ✅ Subscribe to node value updates
        const eventName = NodePropertyTemplateService.getNodeValueEventName(nodeId);
        const unsubscribe = EventBus.subscribe(eventName, (value: string) => {
            setDisplayText(value);
        });

        return () => unsubscribe();
    }, [props.nodeMode, props.combinedNodeId, props.textNodeId, props.text]);

    // ✅ Apply TextStyleService preset if specified
    const appliedStyles = props.textPreset
        ? TextStyleService.applyPresetToStyles(props.textPreset, props.styles || {})
        : props.styles || {};

    return (
        <div style={appliedStyles}>
            {displayText}
        </div>
    );
};
```

---

## 📝 Widget Development Checklist

Wenn du ein **neues Widget** erstellst, befolge diese Checkliste:

### ✅ IMMER verwenden (wo anwendbar):

- [ ] **FontPropertyService** - Wenn Widget Text anzeigt
- [ ] **ColorPropertyService** - Wenn Widget Farben hat (Text, Background, Border)
- [ ] **BorderPropertyService** - Wenn Widget Borders hat
- [ ] **SpacingPropertyService** - Wenn Widget Layout-Properties hat (Padding, Margin)
- [ ] **NodePropertyTemplateService** - Wenn Widget mit Logic Graph Nodes interagiert

### ✅ OPTIONAL verwenden (basierend auf Widget-Typ):

- [ ] **TextStyleService** - Wenn Widget Text-Presets unterstützen soll (heading-1, body, etc.)
- [ ] **AnimationPropertyService** - Wenn Widget Animationen hat (Gamification!)

### ❌ NIEMALS:

- ❌ **Hardcode Font-Options** - Nutze `FontPropertyService.GOOGLE_FONTS`
- ❌ **Hardcode Color-Options** - Nutze `ColorPropertyService.getAllColors()`
- ❌ **Dupliziere Node-Integration Logic** - Nutze `NodePropertyTemplateService`
- ❌ **Definiere eigene Spacing-Scale** - Nutze `SpacingPropertyService.SPACING_PRESETS`

---

## 🔄 Migration Existing Widgets

Wenn du ein **existierendes Widget** auf Property-Template-Services migrierst:

### Schritt 1: Identifiziere Hardcoded Properties
```typescript
// ❌ VORHER: Hardcoded
const properties = [
    { name: 'fontSize', type: 'number', min: 8, max: 72, defaultValue: 14 },
    { name: 'fontFamily', type: 'select', options: ['Arial', 'Roboto', 'Inter'] }
];
```

### Schritt 2: Ersetze durch Property-Service
```typescript
// ✅ NACHHER: Property-Service
import { FontPropertyService } from '@/core/services/FontPropertyService';

const properties = [
    ...FontPropertyService.getFontSizePropertyTemplate(),
    ...FontPropertyService.getFontFamilyPropertyTemplate()
];
```

### Schritt 3: Update Widget Component (falls nötig)
```typescript
// Widget Component bleibt meist UNVERÄNDERT!
// Properties kommen über props, Render-Logic identisch
```

### Schritt 4: Teste Inspector-Rendering
- Inspector öffnen
- Properties vorhanden? ✅
- Dropdown-Options korrekt? ✅
- Defaults korrekt? ✅

---

## 🚀 Zukünftige Services (Roadmap)

| Service | Status | Zweck |
|---------|--------|-------|
| **HoverPropertyService** | ✅ Implementiert (2025-11-15) | Hover-Designs (Mouse-over Tooltips/Overlays), Position, Offset, Delay, Animation |
| **LayoutPropertyService** | 🔮 Geplant | Flexbox, Grid, Alignment Templates |
| **TypographyPropertyService** | 🔮 Geplant | Line-Height, Letter-Spacing, Text-Transform |
| **ShadowPropertyService** | 🔮 Geplant | Box-Shadow, Drop-Shadow Presets |
| **GradientPropertyService** | 🔮 Geplant | Linear/Radial Gradient Templates |
| **ResponsivePropertyService** | 🔮 Geplant | Breakpoints, Mobile/Tablet/Desktop Presets |

---

## 📚 Related Documentation

- **Widget Development:** `docs/WIDGET_DEVELOPMENT_GUIDELINES.md`
- **Node Integration:** `docs/WIDGET_NODE_INTEGRATION_GUIDE.md`
- **Widget Architecture:** `docs/WIDGET_ARCHITEKTUR_KLARSTELLUNG.md`
- **Template Admin Workflow:** `docs/TEMPLATE_ADMIN_WIDGET_NODE_WORKFLOW.md`

---

## 🎯 Acceptance Criteria

**Ein Widget gilt als "Property-Template-Service-konform" wenn:**

1. ✅ **KEINE hardcoded Font/Color/Border/Spacing Options** im Widget-Code
2. ✅ **ALLE anwendbaren Property-Services werden verwendet**
3. ✅ **Property-Names sind konsistent** über alle Widgets hinweg
4. ✅ **Inspector rendert alle Properties korrekt**
5. ✅ **Dokumentation verweist auf verwendete Services**

---

**Report Ende** ✅

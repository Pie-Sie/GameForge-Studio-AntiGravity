# Hover-System Architecture

**Version:** 1.0  
**Datum:** 2025-11-15  
**Status:** Service implementiert, UI Integration ausstehend

---

## 🎯 Vision & Zweck

**Hover-Designs** ermöglichen Template Admins, **Mouse-over Tooltips/Overlays** für Widgets zu erstellen. Diese werden im Windows Editor designed und als wiederverwendbare Designs gespeichert.

### Use Cases:
- **Tooltips:** Erklärungs-Text bei Mouse-over (z.B. "Was bedeutet Stärke?")
- **Stats Overlay:** Character Stats beim Hover über Avatar-Bild
- **Item Info:** Detaillierte Item-Infos beim Hover über Inventory-Icon
- **Help System:** Kontext-sensitive Hilfe bei Hover über UI-Elemente

---

## 📐 Architektur-Überblick

```
Template Admin (Windows Editor)
  ↓ Erstellt Hover-Design (displayMode: 'hover')
  ↓ Speichert via WindowDefinitionService
  ↓
Template Admin (UI Editor / Inspector)
  ↓ Wählt Widget (z.B. Button)
  ↓ Inspector: hoverDesignId Dropdown
  ↓ Wählt Hover-Design aus Liste
  ↓ Konfiguriert: Position, Offset, Delay, Animation
  ↓ Speichert Widget Props
  ↓
End-User (Runtime)
  ↓ Mouse Enter Widget
  ↓ Delay Timer startet (z.B. 300ms)
  ↓ Lädt Hover-Design aus WindowDefinitionService
  ↓ Berechnet Position via HoverPropertyService.calculateHoverPosition()
  ↓ Rendert Hover-Design als Overlay mit Animation
  ↓ Mouse Leave Widget
  ↓ Hover-Design verschwindet (mit Animation)
```

---

## 🗂️ Komponenten

### 1. HoverPropertyService (Service Layer)
**Datei:** `src/core/services/HoverPropertyService.ts`

**Verantwortlichkeiten:**
- Property-Templates für Hover-Integration bereitstellen
- Hover-Position-Berechnung (CSS top/left/right/bottom Werte)
- Hover-enabled Widget-Types verwalten
- Constants für Positions/Offsets/Delays

**API:**
```typescript
// Property Templates für Manifests
HoverPropertyService.getCompleteHoverProperties()
HoverPropertyService.getHoverDesignIdPropertyTemplate()
HoverPropertyService.getHoverPositionPropertyTemplate()

// Runtime Helpers
HoverPropertyService.calculateHoverPosition(widgetRect, hoverSize, position, offset)
HoverPropertyService.isHoverEnabled(widgetType)
HoverPropertyService.getHoverEnabledWidgetTypes()
```

---

### 2. WindowDefinitionService (Storage Layer)
**Datei:** `src/core/services/WindowDefinitionService.ts`

**Verantwortlichkeiten:**
- Speichert Hover-Designs (displayMode: 'hover')
- Lädt Hover-Designs by ID
- Verwaltet Hover-Design Lifecycle (Create, Update, Delete)

**KEINE Änderung nötig** - Service unterstützt bereits alle displayModes!

---

### 3. Widget Components (Runtime Layer)
**Dateien:** `src/core/ui/widgets/*.tsx`

**Verantwortlichkeiten:**
- Hover-Event-Handler (onMouseEnter, onMouseLeave)
- Hover-Design-Rendering als Overlay
- Position-Calculation via HoverPropertyService
- Animation-Handling

**Beispiel:**
```typescript
// ButtonWidget.tsx (Beispiel - NOCH NICHT IMPLEMENTIERT!)
import { HoverPropertyService } from '@/core/services/HoverPropertyService';
import { WindowDefinitionService } from '@/core/services/WindowDefinitionService';

export const ButtonWidget: React.FC<Props> = (props) => {
    const [hoverDesign, setHoverDesign] = useState(null);
    const [hoverVisible, setHoverVisible] = useState(false);
    const [hoverPosition, setHoverPosition] = useState({});
    const hoverTimeoutRef = useRef(null);

    const handleMouseEnter = useCallback(() => {
        if (!props.hoverDesignId) return;
        
        // Delay Timer
        hoverTimeoutRef.current = setTimeout(async () => {
            // Load Hover-Design
            const design = await WindowDefinitionService.getInstance()
                .get(props.projectId, props.hoverDesignId);
            setHoverDesign(design);
            
            // Calculate Position
            const widgetRect = widgetRef.current.getBoundingClientRect();
            const pos = HoverPropertyService.calculateHoverPosition(
                widgetRect,
                { width: design.frameConfig.width, height: design.frameConfig.height },
                props.hoverPosition || 'top',
                props.hoverOffset || '8px'
            );
            setHoverPosition(pos);
            setHoverVisible(true);
        }, parseInt(props.hoverDelay || '300ms'));
    }, [props]);

    const handleMouseLeave = useCallback(() => {
        clearTimeout(hoverTimeoutRef.current);
        if (props.hoverCloseOnMouseLeave) {
            setHoverVisible(false);
        }
    }, [props]);

    return (
        <>
            <div 
                ref={widgetRef}
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
            >
                {/* Button Content */}
            </div>
            {hoverVisible && hoverDesign && (
                <HoverOverlay 
                    design={hoverDesign}
                    position={hoverPosition}
                    animation={props.hoverAnimation}
                    onClose={() => setHoverVisible(false)}
                />
            )}
        </>
    );
};
```

---

### 4. WindowEditorPanel (Creation Layer)
**Datei:** `src/core/ui/WindowEditorPanel.tsx`

**Verantwortlichkeiten:**
- "+ Hover" Button im Tab-System
- Default Name "New Hover X" bei Tab-Erstellung
- displayMode: 'hover' setzen

**Änderungen erforderlich:**
```typescript
// handleCreateWindow() - displayMode Detection
const mode: 'function' | 'window' | 'popup' | 'hover' = 
    id === 'empty-popup' ? 'popup' : 
    id === 'empty-function' ? 'function' :
    id === 'empty-hover' ? 'hover' :  // NEU!
    'window';

// Default Name
let defaultName = mode === 'window' ? 'New Window' : 
                  mode === 'popup' ? 'New Popup' : 
                  mode === 'function' ? 'New Function' :
                  mode === 'hover' ? 'New Hover' :  // NEU!
                  'New Window';
```

---

### 5. LibraryPanel (Discovery Layer)
**Datei:** `src/core/ui/LibraryPanel.tsx`

**Verantwortlichkeiten:**
- Zeigt Hover-Designs in Category "Hover" (nur Windows Editor)
- Filtert Hover-Designs (displayMode: 'hover')

**Änderungen erforderlich:**
```typescript
// Category Filter
const hoverDesigns = allDesigns.filter(d => d.displayMode === 'hover');

// Render Category (nur in Windows Editor!)
{activeMainView === 'windows' && (
    <Category name="Hover" items={hoverDesigns} />
)}
```

---

### 6. WidgetInspector (Configuration Layer)
**Datei:** `src/core/ui/inspector/WidgetInspector.tsx`

**Verantwortlichkeiten:**
- Rendert Hover-Properties (via HoverPropertyService)
- Lädt verfügbare Hover-Designs für hoverDesignId Dropdown

**Änderungen erforderlich:**
```typescript
// Dynamische Hover-Design Options
const hoverDesignOptions = useMemo(() => {
    const designs = WindowDefinitionService.getInstance()
        .getAllForProject(projectId)
        .filter(d => d.displayMode === 'hover');
    return [
        { value: '', label: '-- No Hover --' },
        ...designs.map(d => ({ value: d.id, label: d.name }))
    ];
}, [projectId]);

// Property Rendering
if (property.name === 'hoverDesignId') {
    return <Select options={hoverDesignOptions} {...props} />;
}
```

---

## 🔄 Workflow-Beispiel: Character Stats Tooltip

### Schritt 1: Hover-Design erstellen (Windows Editor)
1. Template Admin öffnet Windows Editor
2. Klickt "+ Hover" Button (neu!)
3. Neuer Tab "New Hover 1" öffnet sich
4. Designed Tooltip:
   - Section mit Column
   - LabelWidget: "Character Stats"
   - StatDisplayWidget: "Stärke: 15"
   - StatDisplayWidget: "Leben: 100"
5. Speichert Design (Auto-Save bereits implementiert)

### Schritt 2: Hover zu Widget hinzufügen (UI Editor)
1. Template Admin wechselt zu UI Editor
2. Wählt Avatar-Image Widget aus
3. Inspector öffnet sich
4. Scrollt zu "Hover" Section
5. **hoverDesignId:** Dropdown → wählt "New Hover 1"
6. **hoverPosition:** "bottom"
7. **hoverOffset:** "8px"
8. **hoverDelay:** "300ms"
9. **hoverAnimation:** "fade-in"
10. Speichert Widget (Auto-Save)

### Schritt 3: End-User Erfahrung (Runtime)
1. End-User startet Mod
2. Mouse bewegt sich über Avatar-Image
3. Nach 300ms erscheint Hover-Design mit Fade-In Animation
4. Zeigt "Character Stats" mit Stärke/Leben
5. Mouse verlässt Avatar → Hover verschwindet

---

## 🚧 Implementation Status

### ✅ DONE:
- [x] **HoverPropertyService** erstellt (`src/core/services/HoverPropertyService.ts`)
- [x] Property-Templates definiert (hoverDesignId, hoverPosition, hoverOffset, hoverDelay, hoverAnimation)
- [x] calculateHoverPosition() Algorithmus implementiert
- [x] Hover-Enabled Widget-Types Liste erstellt
- [x] Dokumentation in PROPERTY_TEMPLATE_SERVICES.md

### ⏳ TODO (nächste Schritte):
- [ ] **WindowEditorPanel:** "+ Hover" Button + Auto-Namen (Task 3 + 4)
- [ ] **LibraryPanel:** Hover Category Filter (nur Windows Editor)
- [ ] **WidgetInspector:** Dynamische hoverDesignId Dropdown-Options
- [ ] **Widget Components:** Hover-Event-Handler + Overlay-Rendering (z.B. ButtonWidget, ImageWidget)
- [ ] **HoverOverlay Component:** Wiederverwendbare Hover-Rendering-Komponente
- [ ] **IProject.ts:** displayMode Type erweitern (`type DisplayMode = 'window' | 'popup' | 'function' | 'hover'`)

---

## 📚 Verwandte Dokumentation

- **Property-Template-Services:** `docs/services/PROPERTY_TEMPLATE_SERVICES.md`
- **Widget Development:** `docs/WIDGET_DEVELOPMENT_GUIDELINES.md`
- **Widget-Node Integration:** `docs/WIDGET_NODE_INTEGRATION_GUIDE.md`
- **Template Admin Workflow:** `docs/TEMPLATE_ADMIN_WIDGET_NODE_WORKFLOW.md`
- **Windows Editor Architecture:** `docs/System-Architecture/WINDOW_EDITOR.md` (wenn vorhanden)

---

## 🎯 Acceptance Criteria

Ein vollständig implementiertes Hover-System MUSS:

1. ✅ **HoverPropertyService** vorhanden mit allen Templates
2. ✅ **Dokumentation** vollständig (PROPERTY_TEMPLATE_SERVICES.md + diese Datei)
3. ⏳ **Windows Editor** kann Hover-Designs erstellen (+ Hover Button)
4. ⏳ **Library** zeigt Hover-Designs an (Category "Hover", nur Windows Editor)
5. ⏳ **Inspector** zeigt Hover-Properties für alle Widgets (außer Windows/Functions)
6. ⏳ **Runtime** lädt & rendert Hover-Designs on mouse-enter
7. ⏳ **Position-Calculation** funktioniert korrekt (alle 9 Positionen)
8. ⏳ **Animation** funktioniert (fade-in, slide-in, scale-up, etc.)
9. ⏳ **End-User Testing** erfolgreich (keine Console Errors, flüssige UX)

---

## 🚨 Widget-Auslöser-System (WICHTIG!)

### Hover vs. Popup vs. Window - Unterschiede:

| Type | Auslöser | Verfügbar für | Editierbar in | Zweck |
|------|----------|---------------|---------------|-------|
| **Window** | Button Widget Dropdown | Button Widget ONLY | Windows Editor | Main Application Windows (Character Screen, Inventory, Settings) |
| **Popup** | Click/LongPress/Custom Trigger | Alle Widgets (außer Windows/Functions) | Windows Editor | Interactive Dialogs (Confirm Delete, Item Details, Quest Accept) |
| **Hover** | Mouse Enter (Mouse-over) | Alle Widgets (außer Windows/Functions) | Windows Editor | Tooltips, Info Overlays, Stats Display |
| **Function** | N/A (Inline Rendering) | Platzierbar als Widget in UI Editor | Windows Editor | Reusable UI Components (Character Stats Panel, Inventory Slot) |

### Wichtige Regeln:
- ✅ **Hover:** Mouse-over = Automatischer Trigger, kein User-Click nötig
- ✅ **Popup:** User-Aktion = Click/LongPress/Custom Event
- ✅ **Window:** Nur Button Widget kann Windows öffnen (Dropdown)
- ❌ **Windows/Functions können KEINE Hover/Popups haben** (würde zu verschachtelten Overlays führen)

---

**Ende der Dokumentation**

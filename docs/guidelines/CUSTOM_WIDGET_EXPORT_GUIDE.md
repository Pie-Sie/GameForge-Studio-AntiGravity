# Custom Widget Export Guide

## 🎯 Überblick

Das **Custom Widget System** ermöglicht es Template Admins, wiederverwendbare Window/Popup-Designs zu erstellen, zu speichern und als ZIP-Pakete zu exportieren.

---

## 📋 Workflow: Custom Widget erstellen

### Schritt 1: Window Design erstellen

1. **Windows Tab** öffnen in Main Navigation
2. **"+" Button** klicken → **WidgetPicker** öffnet sich
3. **Empty Window** oder **Empty Popup** auswählen
4. **Device Configuration Dialog** erscheint:
   - **Name:** Beschreibender Name (z.B. "Character Stats Panel")
   - **Target Devices:** Checkboxen für Desktop/Mobile/Tablet/Custom/All
   - **Custom Dimensions:** Wenn "Custom" gewählt, Width x Height in px
   - **Landscape:** Checkbox für Querformat (unchecked = Portrait)
5. **"Create Window"** klicken

### Schritt 2: Layout designen

1. **UI Editor Panel** öffnet sich mit leerem Canvas
2. **Widgets** aus Library per Drag & Drop hinzufügen:
   - LabelWidget für Texte
   - ProgressBarWidget für Balken
   - StatDisplayWidget für Werte
   - Sections & Columns für Layout-Struktur
3. **Inspector** verwenden um Properties/Styles anzupassen:
   - Typography (fontSize, fontFamily, fontWeight)
   - Colors (backgroundColor, textColor)
   - Spacing (padding, margin, gap)
   - Borders (borderStyle, borderWidth, borderRadius)
4. **Responsive Design:** Device Preset wechseln (Desktop/Tablet/Mobile) um verschiedene Layouts zu testen

### Schritt 3: Als Custom Widget speichern

1. **"Daten" Menu** (links in ViewportControls) öffnen
2. **"⭐ Save as Custom Widget"** auswählen
3. **Custom Widget Dialog** erscheint:
   - **Name:** Widget-Name für Library (z.B. "RPG Stats Panel")
   - **Display Mode:** `window` / `popup-hover` / `inline`
   - **Category:** Kategorie-Name (z.B. "RPG Widgets")
4. **"Save"** klicken
5. **Erfolgs-Meldung:** Alert bestätigt Speicherung

**Ergebnis:** Widget erscheint in **Custom Widgets Kategorie** im WidgetPicker!

---

## 📦 Export als ZIP-Paket

### Schritt 1: Export starten

1. **"Daten" Menu** öffnen
2. **"📦 Export Widget"** auswählen
3. **Export Dialog** erscheint mit Metadata-Feldern:
   - **Name:** Package-Name
   - **Version:** Semantic Version (z.B. `1.0.0`)
   - **Author:** Dein Name / Studio-Name
   - **Category:** Widget-Kategorie
   - **Display Mode:** `window` / `popup-hover` / `inline`
   - **Description:** Beschreibung der Funktionalität

### Schritt 2: ZIP wird erstellt

**Export Button** → Browser lädt ZIP-Datei herunter!

**ZIP-Struktur:**
```
custom-widget-TIMESTAMP.zip
├── manifest.json       # Widget Metadata
├── design.json         # Layout & FrameConfig
├── README.md           # Installation Instructions
└── preview.png         # Placeholder Screenshot
```

---

## 🗂️ ZIP-Inhalte im Detail

### `manifest.json`
```json
{
  "id": "custom-widget-1731565200000",
  "name": "RPG Stats Panel",
  "version": "1.0.0",
  "author": "GameForge Studio",
  "description": "Character stats display with HP/MP bars",
  "category": "RPG Widgets",
  "displayMode": "window",
  "type": "custom-widget",
  "exportedAt": "2025-11-14T10:30:00.000Z"
}
```

### `design.json`
```json
{
  "id": "empty-window-42",
  "name": "Character Stats",
  "layout": [ /* SectionData Array */ ],
  "frameConfig": {
    "width": 400,
    "height": 300,
    "orientation": "landscape"
  },
  "metadata": {
    "targetDevices": ["desktop", "tablet"],
    "orientation": "landscape"
  }
}
```

### `README.md`
Installation Instructions für andere Template Admins:
1. ZIP entpacken
2. Import-Funktion verwenden
3. Widget erscheint in Custom Widgets Library

---

## 🔄 Import Workflow (TODO: Phase 2)

**GEPLANT für Phase 2:**

1. **"Daten" Menu** → **"📂 Import Widget"**
2. **ZIP-Datei auswählen**
3. **Manifest validieren:**
   - Version check
   - Dependency check
   - Conflict detection
4. **Installation bestätigen**
5. **Widget erscheint in Library**

**Import-Validierung:**
- ✅ Alle Properties/Styles vorhanden?
- ✅ Node-Verbindungen korrekt?
- ✅ Keine Naming-Konflikte?

---

## 🚨 Template Admin Einschränkungen

**WICHTIG:** Custom Widgets sind **PRE-CONFIGURED**, nicht programmierbar!

**Template Admin KANN:**
- ✅ Widget Properties ändern (Farben, Texte, Größen)
- ✅ Node-Connections anpassen (andere Nodes verbinden)
- ✅ Layout-Struktur ändern (Sections/Columns verschieben)
- ✅ Widgets kombinieren (mehrere Custom Widgets in einem Layout)

**Template Admin KANN NICHT:**
- ❌ Neue Node-Typen erstellen
- ❌ Node-Logik ändern (JavaScript Code)
- ❌ Widget-Komponenten neu programmieren
- ❌ Neue Properties/Styles hinzufügen (nur vordefinierte!)

**Grund:** Custom Widgets sind **ASSETS** (wie Photoshop-Templates), keine Code-Editoren!

---

## 📐 Device/Orientation System

### Target Devices

**Zweck:** Responsive Loading - nur passende Designs laden!

**Optionen:**
- `desktop` → 1920x1080+ (Desktop-Monitore)
- `tablet` → 768x1024 (iPad, Android Tablets)
- `mobile` → 360x640 (Smartphones)
- `custom` → User-definierte Dimensionen (z.B. 1600x900)
- `all` → Lädt auf allen Geräten

**Mehrfachauswahl möglich!** z.B. `['desktop', 'tablet']` für größere Screens.

### Orientation

**Landscape (Querformat):**
- Width > Height
- Optimiert für horizontale Layouts
- Best für Desktop/TV

**Portrait (Hochformat):**
- Height > Width
- Optimiert für vertikale Layouts
- Best für Mobile

### Speicherung

**WindowDesign.metadata:**
```typescript
{
  targetDevices: ['desktop', 'mobile'],
  customDimensions: { width: '1600', height: '900' },
  orientation: 'landscape'
}
```

**Verwendung:**
- Launcher lädt nur passende Designs basierend auf Device
- Mod-Creator kann 3 Designs pro Asset erstellen (Desktop/Tablet/Mobile)
- End-User bekommt automatisch korrektes Layout

---

## 🎨 Best Practices

### 1. Naming Convention
- **Descriptive Names:** "RPG Character Stats Panel" statt "Window 1"
- **Category Tags:** Kategorie-Namen konsistent (z.B. "RPG", "UI Elements", "HUD")

### 2. Responsive Design
- **Mobile-First:** Design für kleinste Screen-Größe zuerst
- **Breakpoints testen:** Alle 3 Presets testen (Desktop/Tablet/Mobile)
- **Text-Sizing:** Relative Font-Sizes verwenden (em statt px)

### 3. Node-Integration
- **Default Values:** Alle Nodes mit sinnvollen Defaults verbinden
- **Error Handling:** Was passiert wenn Node fehlt?
- **Documentation:** README.md beschreibt erwartete Node-Connections

### 4. Performance
- **Widget-Count:** Max 20 Widgets pro Custom Widget
- **Nesting-Depth:** Max 3 Ebenen tief (Section > Column > Widget)
- **Asset-Size:** Bilder < 200KB

---

## 🧪 Testing Checklist

Vor Export IMMER testen:

- [ ] **Responsive:** Alle 3 Presets (Desktop/Tablet/Mobile) funktionieren?
- [ ] **Node-Connections:** Alle verbundenen Nodes funktionieren?
- [ ] **Error-States:** Was passiert bei fehlenden Daten?
- [ ] **Visual Bugs:** Keine Überlappungen/Clipping?
- [ ] **Browser Console:** 0 Errors im Console Log?

---

## 📚 Weiterführende Dokumentation

- **Widget Development:** `docs/WIDGET_DEVELOPMENT_GUIDELINES.md`
- **Node Integration:** `docs/WIDGET_NODE_INTEGRATION_GUIDE.md`
- **Template Admin Workflow:** `docs/TEMPLATE_ADMIN_WIDGET_NODE_WORKFLOW.md`
- **Masterplan:** `docs/MASTERPLAN.md` (Phase 1.3 - Custom Widgets)

---

## 🔧 Troubleshooting

### Problem: "Custom Widget erscheint nicht in Library"

**Lösung:**
1. Browser Console öffnen (F12)
2. Fehler-Messages lesen
3. Prüfen: WindowDefinitionService.list() gibt Widget zurück?
4. Prüfen: customDesigns Prop an WidgetPicker übergeben?

### Problem: "Export ZIP ist leer"

**Lösung:**
1. Prüfen: activeWindowDesignId ist gesetzt?
2. Prüfen: windowDesigns[activeWindowDesignId] existiert?
3. Console Log in WidgetExportService.exportDesignZip() hinzufügen

### Problem: "Device-Dialog öffnet sich nicht"

**Lösung:**
1. Prüfen: isDeviceDialogOpen State korrekt?
2. Prüfen: handlePickerSelect wird aufgerufen?
3. Console Log in handlePickerSelect() hinzufügen

---

## 🚀 Roadmap (Phase 2)

**GEPLANT:**
- [ ] Import-Funktion mit Validierung
- [ ] Widget-Marketplace Integration
- [ ] Version-Management (Updates für Widgets)
- [ ] Dependency-Resolution (Widget A braucht Node X)
- [ ] Preview-Screenshots (automatisch generiert)
- [ ] Widget-Templates (Starter-Templates für häufige Use-Cases)

---

**Erstellt:** 2025-11-14  
**Version:** 1.0.0  
**Task:** W1.3.7 - Windows Editor Functional + Export

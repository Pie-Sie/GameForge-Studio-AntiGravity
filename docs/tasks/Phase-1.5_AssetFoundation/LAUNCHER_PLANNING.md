# Launcher System Implementation - Planungsübersicht

**Erstellungsdatum:** 2025-11-07  
**Status:** Planung abgeschlossen, bereit für Implementierung  
**Basis:** GEMINI.md Richtlinien

---

## 📋 Übersicht

Das Launcher System ermöglicht End-Usern die Auswahl und das Starten von Templates (Mods/Spiele). Es besteht aus 5 atomaren Phasen mit insgesamt 6 Tasks.

### Kernkonzepte

1. **Templates sind fertige Anwendungen** - keine Entwicklungsprojekte
2. **Default Launcher** - wird neuen Usern automatisch zugewiesen
3. **Template Display Widget** - zeigt Templates visuell an (wie eine Spiel-Kachel)
4. **Drei-Editor-Workflow:**
   - **UI Editor:** Platzierung (Position, Größe)
   - **Inspector:** Funktionale Properties (Daten, Logik)
   - **Windows Editor:** Visuelles Design (Farben, Fonts)

---

## 🎯 Phase 1: Template Manager

**Task 230** - Template Manager "Set as Default" Button

**Ziel:** SuperAdmin kann ein Template als Standard-Launcher für neue User markieren.

**Dateien:**
- Task: `Tasks/230-template-manager-set-as-default-button.md`
- Prompt: `Tasks/Prompts/230-template-manager-set-as-default-button_01_schema-extension.csv`

**Schritte:**
1. Project Schema erweitern (`isDefaultLauncher: boolean`)
2. TemplateManager UI erweitern (Button mit Icon)
3. API Client erweitern (`setDefaultLauncher()`)
4. Backend Logic (Endpoint mit Validierung)
5. User Registration Hook (Auto-Zuweisung)
6. Visual Feedback (Badge/Icon für Default Launcher)

**Neue Datenfelder:**
```typescript
interface Project {
  // ... existing fields
  isDefaultLauncher?: boolean;  // Nur ein Template kann true sein
}
```

---

## 🧩 Phase 2: Template Funktions Widget

**Task 231** - Template Funktions Widget erstellen

**Ziel:** Funktionales Widget OHNE div-Struktur für reine Logik-Ebene.

**Dateien:**
- Task: `Tasks/231-template-funktions-widget-erstellen.md`
- Prompt: `Tasks/Prompts/231-template-funktions-widget-erstellen_01_widget-component.csv`

**Schritte:**
1. Widget Component erstellen (nur React.Fragment)
2. Props Interface definieren
3. Template Data Loading (via projectApiClient)
4. Click Handler (Template laden)
5. Widget Manifest Update
6. Library Panel Test

**Props Interface:**
```typescript
interface ITemplateDisplayWidgetProps {
  selectedTemplateId: string;
  randomMode: boolean;
  rotationInterval: number;  // Sekunden
}
```

---

## 🎨 Phase 3: Template Visuelles Widget

**Task 232** - Template Visuelles Widget mit Windows Editor Integration

**Ziel:** Visuelles Widget MIT div-Struktur für Windows Editor Styling.

**Dateien:**
- Task: `Tasks/232-template-visuelles-widget-windows-editor.md`
- Prompt: `Tasks/Prompts/232-template-visuelles-widget-windows-editor_01_div-structure.csv`

**Schritte:**
1. DIV-Struktur erstellen (semantische HTML-Hierarchie)
2. Layout Komponenten (Image, Title, Description, Actions)
3. Project Schema erweitern (`launcherImage: string`)
4. Save Dialog erweitern (Bild Upload/URL)
5. CSS Datei erstellen (mit Variablen)
6. Inspector Anbindung (CSS-Variablen ↔ Properties)
7. Windows Editor Integration
8. Widget Manifest Update (zweiter Eintrag)

**DIV-Struktur:**
```tsx
<div className="template-display-root">
  <div className="template-display-header">
    <img className="template-display-image" />
  </div>
  <div className="template-display-body">
    <h3 className="template-display-title" />
    <p className="template-display-description" />
  </div>
  <div className="template-display-footer">
    <button className="template-display-action" />
  </div>
</div>
```

**Neue Datenfelder:**
```typescript
interface Project {
  // ... existing fields
  launcherImage?: string;  // URL oder Base64, max 500x500px
}
```

**CSS-Variablen:**
```css
:root {
  --template-bg-color: #1e1e1e;
  --template-border-color: #3a3a3a;
  --template-title-size: 1.2rem;
  --template-desc-size: 0.9rem;
  /* ... weitere Variablen */
}
```

---

## 🔧 Phase 4: Widget Inspector Properties

**Task 233** - Widget Inspector Properties für Template Display Widget

**Ziel:** Inspector-Properties für Template-Auswahl und Auto-Rotation.

**Dateien:**
- Task: `Tasks/233-widget-inspector-properties-template-display.md`
- Prompt: `Tasks/Prompts/233-widget-inspector-properties-template-display_01_interface.csv`

**Schritte:**
1. Inspector Property Interface definieren
2. Template Selector Component (Dropdown + Search)
3. Random Mode Checkbox
4. Interval Input (min: 3s, max: 300s)
5. Inspector Section hinzufügen
6. Auto-Rotation Logic (useEffect + setInterval)
7. Transition Animation (Fade-In/Out)
8. EventBus Integration

**Inspector Properties:**
```typescript
interface ITemplateDisplayProperties {
  selectedTemplateId: string | null;  // null wenn Random Mode
  randomMode: boolean;                // Zufällige Auswahl
  rotationInterval: number;           // 3-300 Sekunden (default: 10)
}
```

**Auto-Rotation Verhalten:**
- Nur aktiv wenn `randomMode === true`
- Wechselt alle `rotationInterval` Sekunden
- Stoppt bei Mouse-Hover
- Smooth Fade-In/Out Transition

---

## 🚪 Phase 5: Logout Button

**Task 234** - Logout Button Widget

**Ziel:** Logout-Button als Widget für Templates (v.a. Launcher).

**Dateien:**
- Task: `Tasks/234-logout-button-widget.md`
- Prompt: `Tasks/Prompts/234-logout-button-widget_01_component.csv`

**Schritte:**
1. Widget Component (mit Auth Integration)
2. Auth.logout() Integration + Error Handling
3. CSS Datei (mit Variablen)
4. Inspector Properties (Text, Icon, Style, Size)
5. Inspector Integration
6. Widget Manifest Update
7. Optional: Confirmation Dialog

**Props Interface:**
```typescript
interface ILogoutButtonProps {
  buttonText: string;           // default: "Logout"
  showIcon: boolean;            // default: true
  buttonStyle: 'primary' | 'secondary' | 'danger';  // default: 'danger'
  size: 'small' | 'medium' | 'large';               // default: 'medium'
}
```

---

## 📚 Phase 5: Library Kategorie-Filter

**Task 235** - Library Kategorie-Filter für Editoren

**Ziel:** Drei-Punkte-Menü bei Kategorien mit Editor-spezifischen Filtern.

**Dateien:**
- Task: `Tasks/235-library-kategorie-filter-fuer-editoren.md`
- Prompt: `Tasks/Prompts/235-library-kategorie-filter-fuer-editoren_01_editor-types.csv`

**Schritte:**
1. Editor Types Enum definieren
2. Config Schema (IEditorLibraryConfig)
3. Drei-Punkte-Menü UI
4. Checkbox Liste (für alle Editor-Typen)
5. Toggle Logic
6. API Integration (Save/Load Config)
7. Filter Logic (Kategorien nach aktivem Editor)
8. Optional: Admin Panel Matrix-Übersicht

**Editor Types:**
```typescript
enum EditorType {
  SCENE = 'scene',
  UI_EDITOR = 'ui-editor',
  LOGIC_GRAPH = 'logic-graph',
  LAYERS = 'layers',
  WINDOWS = 'windows'
}
```

**Config Schema:**
```typescript
interface IEditorLibraryConfig {
  categoryName: string;
  visibleInEditors: string[];   // ['scene', 'ui-editor', ...]
  hiddenInEditors: string[];
}
```

**Beispiel-Konfiguration:**
- **"Layout"** → Sichtbar in: UI Editor, Windows
- **"Funktionen (Steuerung)"** → Sichtbar in: Logic Graph, Scene
- **"Funktionen (Visuale)"** → Sichtbar in: UI Editor, Windows, Scene
- **"Nodes"** → Sichtbar in: Logic Graph

---

## 📊 Task-Übersicht

| Task | Typ | Beschreibung | Schritte | Status |
|------|-----|--------------|----------|--------|
| 230 | FEATURE | Template Manager - Set as Default | 6 | ⏸️ Pending |
| 231 | WIDGET | Template Funktions Widget | 6 | ⏸️ Pending |
| 232 | WIDGET | Template Visuelles Widget | 8 | ⏸️ Pending |
| 233 | INSPECTOR | Widget Inspector Properties | 8 | ⏸️ Pending |
| 234 | WIDGET | Logout Button Widget | 7 | ⏸️ Pending |
| 235 | LIBRARY | Library Kategorie-Filter | 8 | ⏸️ Pending |

**Gesamt:** 6 Tasks, 43 atomare Schritte

---

## 🔄 Workflow

### Widget-Entwicklung (3-Editor-System)

1. **Widget erstellen** (Phase 2 & 3)
   - Funktionale Version: Nur Logik (React.Fragment)
   - Visuelle Version: Vollständige DIV-Struktur

2. **In UI Editor platzieren**
   - Drag & Drop aus Library
   - Position und Größe festlegen

3. **In Inspector konfigurieren** (Phase 4)
   - Template auswählen
   - Random Mode / Interval einstellen

4. **In Windows Editor stylen** (Phase 3)
   - CSS-Variablen über Inspector anpassen
   - Farben, Schriftarten, Abstände definieren

### Launcher Template erstellen

1. SuperAdmin setzt ein Template als "Default Launcher" (Task 230)
2. Template Admin öffnet Launcher Template im Editor
3. Platziert Template Display Widgets im UI Editor
4. Konfiguriert jedes Widget im Inspector (welches Template anzeigen)
5. Styled Widgets im Windows Editor (Farben, Layouts)
6. Fügt Logout Button hinzu
7. Speichert Template
8. Neue User bekommen Launcher automatisch zugewiesen

---

## 🎓 Wichtige Erkenntnisse

### Template vs Project
- **Template:** Fertige Anwendung (Mod/Spiel) mit `isLive: true`
- **Project:** Kann Draft oder Live sein
- **Default Launcher:** Spezielles Template für neue User

### Zwei Widget-Typen notwendig
- **Funktional:** Für Logic/Data Layer (kein Markup)
- **Visuell:** Für Windows Editor (volle DIV-Struktur)
- Beide teilen sich Props Interface

### Editor-Trennung ist kritisch
- **UI Editor:** NUR Platzierung
- **Inspector:** NUR funktionale Properties
- **Windows Editor:** NUR visuelles Design
- Keine Vermischung der Zuständigkeiten!

---

## ✅ Nächste Schritte

1. **Warten auf User-Bestätigung:** "Erledigt! Weiter"
2. **Task 230 starten:** Schema Extension für `isDefaultLauncher`
3. **Sequenziell durch alle 6 Tasks arbeiten**
4. **Nach jedem Task:** Changelog aktualisieren
5. **Nach allen Tasks:** Guidelines-Dokument für Widget-Entwicklung erstellen

---

## 📝 Notizen für Guidelines (nach Abschluss)

Nach erfolgreichem Abschluss aller Tasks wird ein Guidelines-Dokument erstellt:

**Inhalt:**
- Widget-Entwicklung für GameForge Studio
- Drei-Editor-Workflow (UI/Inspector/Windows)
- Template Display Widget als Referenz-Beispiel
- Best Practices für DIV-Struktur und CSS-Variablen
- Inspector Property Integration
- Windows Editor Kompatibilität

**Format:** LLM-lesbar (strukturiert, klare Sektionen, Code-Beispiele)

**Ziel:** Zukünftige Widgets können nach gleichem Muster entwickelt werden

---

**Ende der Planungsübersicht**

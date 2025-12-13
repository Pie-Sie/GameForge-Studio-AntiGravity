# GameForge Studio: Project Context & Rules

## 1. 🎯 PROJEKT-KONTEXT

**Vision:** Eine No-Code Mod-Creation Plattform.

* **SuperAdmin:** Entwickelt Assets (Nodes + Widgets). Verkauft diese.
* **Template Admin:** Kauft Assets, konfiguriert sie, baut Mods. (Darf KEINE Logik coden, nur konfigurieren).
* **End-User:** Nutzt Mods im Launcher.
  
## 2. 🔧 LOGIC GRAPH WORKFLOW (OMNIPRÄSENT)

Dies ist die Basis aller Asset-Erstellung. Der Workflow MUSS eingehalten werden:
1. Nodes erstellen & verbinden.
2. Nodes **GRUPPIEREN**.
3. Gruppe als **FUNKTION** speichern (wiederverwendbare Logik).
4. Funktionen + Widgets + Schema zu **ASSET** bündeln.
5. Asset im Marketplace verkaufen.

**2-Layer Logic Graph Architecture (Phase LG-ARCH 1-3):**
- **EBENE 1: LayersPanel (PERSISTENT)** - Überlebt F5/Reload (LayerLibraryService)
- **EBENE 2: Canvas (NON-PERSISTENT)** - Runtime-Only (CanvasSessionService)
- **Status:** Phase LG-ARCH-3 Part 1 Complete / User Testing Pending
- **Docs:** `docs/architecture/2_LAYER_LOGIC_GRAPH_ARCHITECTURE.md`, `docs/phases/PHASE_LG_ARCH_3_LAYERSPANEL_REFACTORING.md`   ## 3. 🌍 GLOBALE ENTWICKLUNGS-REGELN
* **Encoding:** Immer UTF-8.
* **Modularität:** Keine Monolithen! Jede Funktion in eigene Datei.
* **Dateinamen:** Sprechende Slugs, keine Prioritätsnummern.
* **Datenbank:** Simulation via In-Memory/LocalStorage bis Phase 2.
  
  ## 4. 📚 ESSENTIAL DOCUMENTATION (IMMER KONSULTIEREN!)
  
  Vor JEDEM Widget/Node Development lesen:
* `docs/MASTERPLAN.md` (Vision & Phasen)
* `docs/WIDGET_DEVELOPMENT_GUIDELINES.md` (Best Practices)
* `docs/NODE_INTEGRATION_GUIDE.md` (3-Mode System)
* `docs/SYSTEM_ARCHITECTURE/*.md` (Entity Manager, Stats, etc.)
* `Anwendungsarchitektur.json` (Service Dependencies)

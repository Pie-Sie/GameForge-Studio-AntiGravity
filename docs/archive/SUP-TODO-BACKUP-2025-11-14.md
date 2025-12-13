# 🗂️ SUP-TODO: Aufgeschobene & Blockierte Tasks (LLM-optimiert)

## Schema

- **id**: Eindeutige Task-ID
- **title**: Kurzbeschreibung
- **status**: [blocked|open|in-progress|done]
- **blocked_by**: [Bug/Feature/Dependency/Task-Id]
- **description**: Ausführliche Beschreibung
- **steps**: [Schritt-für-Schritt-Plan]
- **acceptance_criteria**: [Definition of Done]
- **related_files**: [Dateien/Skripte/Dokumente]
- **llm_notes**: Hinweise für LLMs (Kontext, Stolperfallen, Querverweise)

---

## Tasks

### 1. Property-Template-Services Architecture ✅
- **id**: T1
- **title**: Property-Template-Services für konsistente Widget-Properties
- **status**: done
- **blocked_by**: -
- **completed**: 2025-11-14 (siehe docs/reports/T1-COMPLETION-REPORT.md)
- **description**: Zentrale Property-Template-Services für DRY Principle - TextStyle, Font, Color, Border, Spacing, Animation, Node-Integration Services implementiert und dokumentiert.
- **steps**:
  1. ✅ TextStyleService erweitert mit Property-Templates
  2. ✅ FontPropertyService analysiert (bereits vorhanden)
  3. ✅ ColorPropertyService erstellt (Brand/Status/Neutral Colors)
  4. ✅ BorderPropertyService erstellt (Style, Width, Radius)
  5. ✅ SpacingPropertyService erstellt (8px Grid System)
  6. ✅ AnimationPropertyService erstellt (Gamification!)
  7. ✅ NodePropertyTemplateService erstellt (3-Mode System)
  8. ✅ Dokumentation: docs/services/PROPERTY_TEMPLATE_SERVICES.md
  9. ✅ Widget Development Guidelines aktualisiert
- **acceptance_criteria**:
  - ✅ 7 Property-Template-Services implementiert
  - ✅ Zentrale Dokumentation mit Usage-Patterns
  - ✅ Widget Development Guidelines verweisen auf Services
  - ✅ Alle Services folgen einheitlichem Pattern
- **related_files**: 
  - src/core/services/TextStyleService.ts
  - src/core/services/FontPropertyService.ts
  - src/core/services/ColorPropertyService.ts (NEU)
  - src/core/services/BorderPropertyService.ts (NEU)
  - src/core/services/SpacingPropertyService.ts (NEU)
  - src/core/services/AnimationPropertyService.ts (NEU)
  - src/core/services/NodePropertyTemplateService.ts (NEU)
  - docs/services/PROPERTY_TEMPLATE_SERVICES.md (NEU)
  - docs/WIDGET_DEVELOPMENT_GUIDELINES.md (UPDATED)
- **llm_notes**: 
  - ✅ DRY Principle etabliert - KEINE doppelten Property-Definitionen mehr!
  - ✅ Gamification-Ready mit AnimationPropertyService
  - ✅ Zukünftige Services: Layout, Typography, Shadow, Gradient, Responsive
  - 🔄 NÄCHSTER SCHRITT: Existierende Widgets auf Services migrieren

---

### 2. Documentation Reference Updates ✅
- **id**: T2
- **title**: Doc-Links in GEMINI.md & Co. aktualisieren
- **status**: done
- **blocked_by**: -
- **completed**: 2025-11-14 (redundant durch T5)
- **description**: Alle Markdown-Links im Projekt prüfen und auf neue Pfade (docs/) anpassen. Automatisierung bevorzugt.
- **steps**:
  1. ✅ Link-Scanner/Script: Alle .md durchsuchen (T5 bereits ausgeführt)
  2. ✅ Broken Links reporten (0 gefunden)
  3. ✅ Fix/Rewrite Links (nicht nötig - alle Links funktionieren)
  4. ✅ Optional: --fix Modus für Auto-Update (nicht nötig)
- **acceptance_criteria**:
  - ✅ 0 kaputte Links (npx tsx scripts/check-doc-links.ts → 269 files, 0 broken)
  - ✅ Hauptdokumente öffnen fehlerfrei
- **related_files**: [GEMINI.md, docs/widgets/, scripts/check-doc-links.ts]
- **llm_notes**: REDUNDANT - T5 hat bereits vollständigen Link-Check durchgeführt. Alle Links funktionieren nach Archivierung.

---

### 3. Quick Verification Test Suite 
- **id**: T3
- **title**: End-to-End-Check nach Bug-Fix
- **status**: done
- **completed**: 2025-11-14
- **blocked_by**: -
- **description**: Schnelle Test-Routine für LabelWidget: Inspector-Änderungen, Presets, Border, Element-Toggle, Debug-Script.
- **steps**:
  1. App öffnen, LabelWidget einfügen
  2. Typography (fontSize, fontFamily, color) testen
  3. Presets testen
  4. Border-Isolation prüfen
  5. Element Toggle testen
  6. Debug-Script ausführen
- **acceptance_criteria**:
  - Alle Checks grün, Debug-Script "ALL CHECKS PASSED"
  - Keine Console-Errors
- **related_files**: [scripts/auto-debug-and-fix.js, docs/LABEL_WIDGET_BUGFIX_TEST_GUIDE.md]
- **llm_notes**: Testplan nach jedem Bugfix ausführen!

---

### 4. Element Type Toggle Feature
- **id**: T4
- **title**: Umschaltbares <div>/<span> Rendering
- **status**: done
- **completed**: 2025-11-14
- **blocked_by**: -
- **description**: Umschalten zwischen Block-/Inline-Rendering ohne Typography-Regress. Inspector-Property `targetElement`.
- **steps**:
  1. Property `targetElement: 'div' | 'span'` implementieren
  2. containerStyle: NUR visuelle Props
  3. textSpanStyle: NUR Typography
  4. CSS/Inheritance für beide Modi testen
- **acceptance_criteria**:
  - Umschalten ändert Display korrekt
  - Typography bleibt erhalten
- **related_files**: [src/core/ui/widgets/LabelWidget.tsx, docs/LABEL_WIDGET_BUGFIX_TEST_GUIDE.md]
- **llm_notes**: Teste mit verschachteltem Markup (strong/em/sup/sub)

---

### 5. Markdown-Aufräumtask ✅
- **id**: T5
- **title**: .md-Inventar, Duplikate & Archivierung
- **status**: done
- **blocked_by**: -
- **completed**: 2024-01-XX (siehe docs/reports/md-inventory-summary.md)
- **description**: Alle Markdown-Dateien inventarisieren, nach Konvention umbenennen, Waisen/Altlasten archivieren, Links anpassen.
- **steps**:
  1. ✅ Alle .md-Dateien indexieren (scripts/md-inventory.ts → 269 Dateien analysiert)
  2. ✅ Waisen/Dubletten markieren (9 Duplikat-Gruppen, 83 Orphans gefunden)
  3. ⚠️ Nach Konvention umbenennen (übersprungen - Dateinamen sind stabil)
  4. ✅ Archivieren/verschieben (35 Dateien nach docs/archive/)
  5. ✅ Links updaten (0 defekte Links nach Archivierung)
  6. ✅ Critical Docs in Instructions eingetragen (GEMINI.md + copilot-instructions.md)
- **acceptance_criteria**:
  - ✅ 0 defekte Links (npx tsx scripts/check-doc-links.ts → 270 files, 0 broken)
  - ✅ Altlasten archiviert (Test Guides, Bugfix Docs, Migration Guides)
  - ✅ Instructions aktualisiert (Essential Documentation section)
- **related_files**: 
  - scripts/md-inventory.ts (Inventory Script)
  - scripts/archive-old-docs.ps1 (Archive Automation)
  - docs/reports/md-inventory-summary.md (Analysis Report)
  - docs/archive/ (35 archived files)
  - GEMINI.md (+ Essential Docs Section)
  - .github/copilot-instructions.md (+ Essential Docs Section)
- **llm_notes**: 
  - ✅ Inventory abgeschlossen, Reports in docs/reports/
  - ⏸️ Optional: Duplicate consolidation (9 groups)
  - ⏸️ Optional: Orphan review (83 candidates - viele sind absichtlich standalone Docs)

---

### 6. Asset Registry Database Sync (External Duplicate Detection)
- **id**: T6
- **title**: Asset Registry → Database Sync (nicht API!)
- **status**: done
- **completed**: 2025-11-14
- **blocked_by**: -
- **description**: Asset Registry wird in Appwrite Collection ASSET_REGISTRY geschrieben. Externe Systeme lesen direkt aus Database. Auto-Update bei Import, Manual Trigger via SUPERADMIN UI.
- **steps**:
  1. Widget-Definitionen prüfen
  2. Registry/Seed-Script ergänzen
  3. Automatisierte Tests
- **acceptance_criteria**:
  - Alle Widgets im Registry & Seed
  - Automatisierte Tests grün
- **related_files**: [src/core/ui/widgets/, scripts/seed-label-widget.ts, src/core/services/WidgetRegistry.ts]
- **llm_notes**: Nach jedem neuen Widget wiederholen!

---

### 7. Automatisierte Regressionstests für Widget-Inspector-Props ✅
- **id**: T7
- **title**: Self-Test Suite für Inspector-Props
- **status**: done
- **completed**: 2025-11-14
- **blocked_by**: -
- **description**: Automatisierte Tests, die prüfen, ob Inspector-Änderungen korrekt im Widget ankommen (Props-Flow, Style-Propagation). **28 Tests covering WidgetInspector, TextStyleService and LabelWidget Integration.**
- **steps**:
  1. ✅ Script/Jest-Tests für Props-Flow (3 test files created)
  2. ⏸️ Integration in CI/CD (optional - manual execution for now)
- **acceptance_criteria**:
  - ✅ Alle Inspector-Änderungen werden korrekt übernommen (28/28 tests passing)
  - ✅ Tests laufen automatisiert (Jest execution < 3 seconds)
  - ✅ Regression Tests: Preset Auto-Update + Border Isolation (both covered)
- **test_results**:
  - tests/unit/WidgetInspector.test.ts: 7 tests passing
  - tests/unit/TextStyleService.test.ts: 14 tests passing
  - tests/integration/LabelWidget.integration.test.ts: 7 tests passing
  - **Total: 28/28 passing (100%)**
- **related_files**: 
  - tests/unit/WidgetInspector.test.ts (Unit Tests)
  - tests/unit/TextStyleService.test.ts (Unit Tests)
  - tests/integration/LabelWidget.integration.test.ts (Integration Tests)
  - docs/tests/T7_REGRESSION_TESTS.md (Complete Test Documentation)
- **llm_notes**: 
  - ✅ Preset Auto-Update Bug aus T3 covered (CRITICAL)
  - ✅ Border Isolation Bug aus T3 covered (CRITICAL)
  - ✅ Full Workflow Integration Test (Preset + Border + Element Type Toggle)
  - **Lessons Learned:** Preset values MUST match reality (heading-2: 22px not 24px, fontWeight: 700 not 600)

---

### 8. Demo-Screen „Character Stats" (Template Admin Workflow)
- **id**: T8
- **title**: Beispiel-Screen mit Label/StatDisplay Widgets
- **status**: open
- **blocked_by**: -
- **description**: Layout-Template mit Section/Column, Label + StatDisplay Pattern, Testen der Interaktion und des Designs.
- **steps**:
  1. Layout-Template erstellen
  2. Label/StatDisplay Widgets platzieren
  3. Interaktion/Design testen
- **acceptance_criteria**:
  - Demo-Screen entspricht Vorgaben
  - Alle Widgets funktionieren wie erwartet
- **related_files**: [docs/widgets/, src/core/ui/widgets/LabelWidget.tsx, src/core/ui/widgets/StatDisplayWidget.tsx]
- **llm_notes**: Nach LabelWidget-Fix als Showcase für Template Admins!

---

### 9. Node-Integration für Value-Display-Widgets
- **id**: T9
- **title**: 3-Mode-System für ValueDisplayWidget
- **status**: open
- **blocked_by**: -
- **description**: ValueDisplayWidget mit Node-Integration (manual, combined, separate), Inspector-UI für Node-IDs, EventBus-Integration.
- **steps**:
  1. 3-Mode-System implementieren
  2. Inspector-UI für Node-IDs
  3. EventBus-Integration
- **acceptance_criteria**:
  - Alle 3 Modi funktionieren
  - Inspector-UI intuitiv
- **related_files**: [src/core/ui/widgets/ValueDisplayWidget.tsx, docs/widgets/VALUE_DISPLAY_WIDGET.md]
- **llm_notes**: Siehe 3-Mode-Pattern in copilot-instructions.md

---

### 10. Widget Migration zu Property-Template-Services
- **id**: T10
- **title**: Existierende Widgets auf Property-Template-Services migrieren
- **status**: open
- **blocked_by**: -
- **description**: Alle existierenden Widgets (LabelWidget, StatDisplayWidget, ProgressBarWidget, PercentageDisplayWidget, ClickCounterWidget) müssen auf die neuen Property-Template-Services migriert werden. Hardcoded Properties durch Service-Calls ersetzen.
- **steps**:
  1. LabelWidget migrieren:
     - FontPropertyService für fontSize, fontFamily, fontWeight
     - ColorPropertyService für textColor, backgroundColor
     - BorderPropertyService für border properties
     - TextStyleService für preset-System
  2. StatDisplayWidget migrieren:
     - FontPropertyService, ColorPropertyService
     - NodePropertyTemplateService für Node-Integration
  3. ProgressBarWidget migrieren:
     - ColorPropertyService für fillColor, backgroundColor
     - BorderPropertyService, SpacingPropertyService
     - AnimationPropertyService für fill-Animation
  4. PercentageDisplayWidget migrieren:
     - FontPropertyService, ColorPropertyService
     - NodePropertyTemplateService
  5. ClickCounterWidget migrieren:
     - FontPropertyService, ColorPropertyService
     - NodePropertyTemplateService
  6. WidgetManifestService.ts updaten:
     - Alle getManifest() Methoden auf Services umstellen
  7. Inspector Testing:
     - Jedes Widget: Properties im Inspector prüfen
     - Alle Dropdowns zeigen korrekte Optionen
  8. Browser Testing:
     - Widgets rendern korrekt
     - Property-Änderungen werden übernommen
  9. Dokumentation updaten:
     - Widget-Docs mit neuen Property-Referenzen
     - Usage-Beispiele mit Services
- **acceptance_criteria**:
  - Alle 5 Widgets verwenden Property-Template-Services
  - Keine hardcoded Properties mehr
  - Inspector zeigt konsistente Dropdowns
  - Alle Browser-Tests passing
  - Widget-Dokumentation aktualisiert
- **related_files**: 
  - src/core/ui/widgets/LabelWidget.tsx
  - src/core/ui/widgets/StatDisplayWidget.tsx
  - src/core/ui/widgets/ProgressBarWidget.tsx
  - src/core/ui/widgets/PercentageDisplayWidget.tsx
  - src/core/ui/widgets/ClickCounterWidget.tsx
  - src/core/services/WidgetManifestService.ts
  - docs/widgets/*.md
- **llm_notes**: 
  - DRY Principle wird damit vollständig etabliert
  - Pattern: `...FontPropertyService.getFontSizePropertyTemplate()`
  - Nach Migration: Template Admins sehen überall gleiche Property-Options
  - Testing KRITISCH: Inspector-Rendering + Browser-Verhalten

---

### 11. Roadmap Services: Layout, Typography, Shadow, Gradient, Responsive
- **id**: T11
- **title**: Erweiterte Property-Template-Services implementieren
- **status**: open
- **blocked_by**: -
- **description**: 5 zusätzliche Property-Template-Services basierend auf Roadmap in PROPERTY_TEMPLATE_SERVICES.md. Diese Services erweitern das DRY-System für komplexere Widget-Features.
- **steps**:
  1. LayoutPropertyService erstellen:
     - Flexbox Properties (direction, justify-content, align-items, gap)
     - Grid Properties (template-columns, template-rows, grid-gap)
     - Alignment Utilities (align-self, justify-self)
  2. TypographyPropertyService erstellen:
     - Line-Height Presets (tight, normal, relaxed, loose)
     - Letter-Spacing Options (-2px to 4px)
     - Text-Transform (none, uppercase, lowercase, capitalize)
     - Text-Decoration (none, underline, line-through)
  3. ShadowPropertyService erstellen:
     - Box-Shadow Presets (sm, md, lg, xl, 2xl, inner)
     - Drop-Shadow Presets (für SVGs/Images)
     - Text-Shadow Presets (subtle, strong, glow)
  4. GradientPropertyService erstellen:
     - Linear Gradient Presets (top-to-bottom, left-to-right, diagonal)
     - Radial Gradient Presets (center, circle, ellipse)
     - Conic Gradient Support
     - Color-Stop Utilities
  5. ResponsivePropertyService erstellen:
     - Breakpoint Presets (mobile: 320px, tablet: 768px, desktop: 1024px, wide: 1440px)
     - Mobile-First Utilities
     - Visibility Controls (hide-on-mobile, show-on-desktop)
  6. Dokumentation:
     - PROPERTY_TEMPLATE_SERVICES.md mit neuen Services erweitern
     - Usage-Patterns für jedes Service
  7. Widget Development Guidelines:
     - Neue Services in Pflicht-Liste aufnehmen
  8. Testing:
     - Unit Tests für alle 5 Services
     - Integration Tests mit Example-Widget
- **acceptance_criteria**:
  - 5 neue Services implementiert (Layout, Typography, Shadow, Gradient, Responsive)
  - Alle Services folgen etabliertem Pattern (Presets, Templates, Utilities)
  - Dokumentation vollständig (API, Usage, Examples)
  - Unit Tests passing
  - Widget Development Guidelines aktualisiert
- **related_files**:
  - src/core/services/LayoutPropertyService.ts (NEU)
  - src/core/services/TypographyPropertyService.ts (NEU)
  - src/core/services/ShadowPropertyService.ts (NEU)
  - src/core/services/GradientPropertyService.ts (NEU)
  - src/core/services/ResponsivePropertyService.ts (NEU)
  - docs/services/PROPERTY_TEMPLATE_SERVICES.md (UPDATE)
  - docs/WIDGET_DEVELOPMENT_GUIDELINES.md (UPDATE)
- **llm_notes**:
  - Diese Services sind für FORTGESCHRITTENE Widget-Features (nicht für MVP)
  - LayoutPropertyService = kritisch für Section/Column/Grid Widgets
  - ResponsivePropertyService = kritisch für Mobile-Optimierung (GameForge Vision!)
  - Priorität: Layout > Typography > Shadow > Gradient > Responsive
  - Implementierung kann schrittweise erfolgen (1 Service pro Task)

---


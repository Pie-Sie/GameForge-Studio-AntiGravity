# Widget-Node Integration Roadmap
**Erstellt:** 2025-11-09  
**Ziel:** Entwicklung einer klaren Richtlinie für Widget-Entwicklung mit Node-Integration durch iterative Implementierung von einfachen bis komplexen Widgets

---

## 🎯 Hauptziel
Erstelle ein vollständiges System, das es ermöglicht:
1. Widgets mit Nodes zu verbinden (UI ↔ Logic)
2. Nodes im Windows Editor zu konfigurieren
3. Externe Entwickler können nach klaren Richtlinien eigene Widgets entwickeln
4. System funktioniert für Self-Organization Tools UND Games

---

## 📊 Phasen-Übersicht

### **Phase 1: Foundation (Level 1 Widgets)**
**Ziel:** Basis-Mechanismus für Widget ↔ Node Kommunikation  
**Output:** Richtlinien-Draft für Single-Node Widgets

**Widgets (3 Stück):**
1. ClickCounterWidget → IncrementCounterNode
2. ToggleSwitchWidget → ToggleStateNode  
3. ColorPickerWidget → SetColorNode

**Erfolgskriterien:**
- [ ] Widget kann Node über EventBus triggern
- [ ] Node kann Widget-State updaten
- [ ] Windows Editor zeigt verfügbare Nodes für Widget
- [ ] Richtlinien-Dokument Version 0.1 erstellt

---

### **Phase 2: Database Integration (Level 2 Widgets)**
**Ziel:** CRUD Pattern für einfache Datentypen  
**Output:** Richtlinien für Multi-Node Widgets mit DB

**Widgets (3 Stück):**
1. SimpleNoteWidget → Create/Read/Delete Notes
2. TodoItemWidget → Todo CRUD + Status Toggle
3. TagManagerWidget → Tag Management

**Erfolgskriterien:**
- [ ] Widget kann mehrere Nodes orchestrieren
- [ ] Datenbank-Integration über dataService
- [ ] Error Handling Pattern etabliert
- [ ] Richtlinien Version 0.2 (CRUD Pattern dokumentiert)

---

### **Phase 3: Relations & Dynamic Data (Level 3 Widgets)**
**Ziel:** Dropdowns aus DB populieren, Mod-spezifische Konfiguration  
**Output:** Richtlinien für komplexe Widgets mit Beziehungen

**Widgets (3 Stück):**
1. **TaskWithPriorityWidget** (Hauptbeispiel)
   - Dynamic Priority Dropdown (mod-specific)
   - Status Management
   - Create/Update/Delete
2. QuestAssignmentWidget → Quest ↔ NPC Relations
3. InventoryItemWidget → Item ↔ Categories + File Upload

**Erfolgskriterien:**
- [ ] Dropdown-Populierung aus Datenbank
- [ ] Mod-spezifische Collections (PRIORITIES pro Projekt)
- [ ] Admin kann neue Optionen hinzufügen (CreatePriorityNode)
- [ ] Richtlinien Version 0.3 (Relations Pattern)

---

### **Phase 4: Advanced Workflows (Level 4 Widgets)**
**Ziel:** Multi-Step Workflows, State Machines  
**Output:** Finale Richtlinien Version 1.0

**Widgets (3 Stück):**
1. CharacterCreatorWidget → Multi-Step Wizard
2. DialogueEditorWidget → Graph-basierter Workflow
3. CraftingRecipeWidget → Conditional Logic

**Erfolgskriterien:**
- [ ] Wizard Pattern dokumentiert
- [ ] State Machine Pattern etabliert
- [ ] Richtlinien Version 1.0 finalisiert
- [ ] Import von extern entwickelten Widgets funktioniert

---

## 🔧 Technische Anforderungen (pro Phase)

### **Was muss entwickelt werden:**

#### **1. Windows Editor Integration**
- [ ] Node-Picker im Windows Editor (wie Widget-Picker)
- [ ] Node-Configuration Panel (Inspector zeigt Node-Settings)
- [ ] Node ↔ Widget Binding (Mapping speichern in WindowDesign)

#### **2. Node-Manifest Erweiterung**
```typescript
interface NodeManifestEntry {
    id: string;
    name: string;
    category: string;
    description: string;
    inputs: InputConfig[];
    outputs: OutputConfig[];
    compatibleWidgets?: string[]; // Widget IDs die diesen Node nutzen können
}
```

#### **3. Widget-Manifest Erweiterung**
```typescript
interface WidgetManifestEntry {
    id: string;
    name: string;
    category: string;
    requiredNodes?: string[]; // Node IDs die dieses Widget braucht
    optionalNodes?: string[]; // Node IDs die optional sind
    configSchema?: JSONSchema; // Für Node-Konfiguration
}
```

#### **4. WindowDesign Erweiterung**
```typescript
interface WindowDesign {
    id: string;
    name: string;
    layout: SectionData[];
    frameConfig: FrameConfig;
    nodeBindings?: Record<string, NodeBinding>; // NEU
}

interface NodeBinding {
    widgetId: string;
    nodeId: string;
    nodeInstanceId: string; // Eindeutige Instanz im Logic Graph
    config: Record<string, any>; // Node-spezifische Config
}
```

---

## 📚 Richtlinien-Struktur (wird entwickelt)

### **Datei:** `WIDGET_DEVELOPMENT_GUIDELINES.md`

**Kapitel (entwickelt sich mit jeder Phase):**

1. **Overview**
   - Widget-Node Architektur
   - EventBus Communication Pattern
   - Datenfluss Diagramm

2. **Level 1: Single-Node Widgets**
   - Template
   - Best Practices
   - Beispiele (3x aus Phase 1)

3. **Level 2: Multi-Node Widgets (CRUD)**
   - CRUD Pattern
   - Error Handling
   - Beispiele (3x aus Phase 2)

4. **Level 3: Complex Widgets (Relations)**
   - Dropdown Population Pattern
   - Mod-Specific Configuration
   - Beispiele (3x aus Phase 3)

5. **Level 4: Advanced Widgets (Workflows)**
   - Wizard Pattern
   - State Machine Pattern
   - Beispiele (3x aus Phase 4)

6. **Import & Export**
   - Widget-Package Format
   - Node-Package Format
   - Installation Guide

---

## 🚀 Start: Phase 1 - Task 1

**Siehe:** `Tasks/PHASE1_01_CLICK_COUNTER_WIDGET.md`

**Erste Implementierung:**
- ClickCounterWidget (UI)
- IncrementCounterNode (Logic)
- Windows Editor: Node-Picker Prototype
- Richtlinien Draft 0.1

---

## ✅ Definition of Done (Gesamtprojekt)

- [ ] Alle 12 Widgets (4 Level × 3 Widgets) implementiert
- [ ] Richtlinien Version 1.0 finalisiert
- [ ] Externes Widget-Package erfolgreich importiert
- [ ] Dokumentation für externe Entwickler vollständig
- [ ] Tutorial-Video/Dokumentation für jeden Widget-Level

---

## 📈 Metrics

**Erfolg messen:**
- Zeit für Widget-Entwicklung (sollte mit jeder Phase sinken)
- Anzahl Bugs bei neuem Widget (sollte gegen 0 gehen)
- Externe Entwickler können Widget ohne Support entwickeln

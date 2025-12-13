# Asset Creation Guide - GameForge Studio

## 🎯 Ziel
Dieses Dokument erklärt **SuperAdmins**, wie sie neue Assets erstellen, die Template Admins nutzen können.

---

## 📖 Was ist ein Asset?

Ein **Asset** ist eine wiederverwendbare **Funktions-Sammlung** (Nodes + Widgets + DB Schema), die Template Admins für ihre Mods konfigurieren können.

**Beispiele:**
- Task System Asset (für To-Do Mods)
- Stat System Asset (für Fitness/Game Mods)
- Inventory System Asset (für Game Mods)
- Pet System Asset (für Pet Mods)

---

## 🧩 Asset-Komponenten

### **1. Nodes (Logik)**
- Gekapselte Funktions-Einheiten
- Kommunizieren via EventBus
- DB-Operationen

### **2. Widgets (UI)**
- React-Komponenten
- Zeigen Daten aus Nodes
- User-Input → Node-Trigger

### **3. DB Schema (Daten)**
- Collections für Asset-Daten
- Relationships zwischen Entities

### **4. Manifest (Metadaten)**
- Beschreibung des Assets
- Node/Widget-Liste
- Konfigurierbare Properties

---

## 📝 Beispiel: Fitness Coach Mod

### **Schritt 1: Asset-Idee Analysieren**

**Anforderungen:**
- User soll Workouts tracken
- Fitness Stats sollen steigen (Cardio, Strength)
- Achievements für Milestones
- Visuelle Fortschritts-Anzeige

**Benötigte Core-Systeme:**
- ✅ Task System (Workouts = Tasks)
- ✅ Stat System (Cardio, Strength, Fitness Score)
- ✅ Achievement System (Milestones)
- ✅ Progression System (Fitness Level)

---

### **Schritt 2: Node-Reuse prüfen** ⚠️ WICHTIG!

**BEVOR neue Nodes erstellt werden:**

```typescript
// Externes Validation-System (Parallel-Entwicklung)
const existingNodes = await NodeValidationAPI.search({
    functionality: 'track workout completion',
    domain: 'fitness | task | goal'
});

// Ergebnis:
// ✅ CompleteTaskNode - kann wiederverwendet werden!
// ✅ UpdateStatNode - kann wiederverwendet werden!
// ❌ TrackCaloriesBurnedNode - NICHT vorhanden → neu erstellen
```

**Checkliste:**
- [ ] Alle Funktionen durch Core-Systeme abgedeckt?
- [ ] Neue Nodes wirklich nötig oder nur Konfiguration?
- [ ] Duplicate-Check durchgeführt?

---

### **Schritt 3: Asset-Spezifische Nodes erstellen**

**NUR erstellen was NICHT existiert:**

```typescript
// src/core/library/TrackCaloriesBurnedNode.ts
export class TrackCaloriesBurnedNode extends Node {
    execute(input: { workoutId: string; calories: number }) {
        // 1. Get workout entity
        const workout = await this.getEntity(input.workoutId);
        
        // 2. Update calories burned stat
        await this.updateStat(workout.userId, 'calories_burned', input.calories);
        
        // 3. Check achievement progress
        await this.checkAchievement(workout.userId, 'burn-1000-calories');
        
        return { success: true };
    }
}
```

**ABER:** `UpdateStatNode`, `GetEntityNode`, `CheckAchievementNode` werden **WIEDERVERWENDET**!

---

### **Schritt 4: Asset-Config erstellen**

```json
{
  "assetId": "fitness-coach-v1",
  "name": "Fitness Coach System",
  "version": "1.0.0",
  "description": "Complete fitness tracking with workouts, stats, and achievements",
  
  "requiredCoreSystems": [
    "task-system",
    "stat-system",
    "achievement-system",
    "progression-system"
  ],
  
  "customNodes": [
    {
      "id": "track-calories-burned",
      "className": "TrackCaloriesBurnedNode",
      "category": "Fitness",
      "inputs": [
        { "name": "workoutId", "type": "string" },
        { "name": "calories", "type": "number" }
      ]
    }
  ],
  
  "widgets": [
    "workout-tracker-widget",
    "fitness-stats-widget",
    "achievement-progress-widget"
  ],
  
  "statDefinitions": [
    { "name": "cardio", "displayName": "Cardio Fitness", "baseValue": 0 },
    { "name": "strength", "displayName": "Strength", "baseValue": 0 },
    { "name": "calories_burned", "displayName": "Total Calories", "baseValue": 0 },
    { "name": "fitness_score", "formula": "cardio * 0.6 + strength * 0.4", "derived": true }
  ],
  
  "achievements": [
    {
      "id": "first-workout",
      "name": "First Steps",
      "requirement": { "type": "task", "count": 1 }
    },
    {
      "id": "burn-1000-calories",
      "name": "Calorie Crusher",
      "requirement": { "type": "stat", "stat": "calories_burned", "value": 1000 }
    }
  ],
  
  "configurableByTemplateAdmin": {
    "statBaseValues": true,
    "achievementRequirements": true,
    "workoutTypes": true,
    "uiLayouts": true
  }
}
```

---

### **Schritt 5: Template Admin Workflow**

**Was Template Admin KANN:**

✅ **Stat-Werte anpassen:**
```json
{
  "cardio": { "baseValue": 50 }, // Start bei 50 statt 0
  "strength": { "baseValue": 30 }
}
```

✅ **Achievement-Requirements ändern:**
```json
{
  "burn-1000-calories": {
    "requirement": { "value": 500 } // Leichter machen
  }
}
```

✅ **Workout-Typen hinzufügen:**
```json
{
  "workoutTypes": [
    { "id": "yoga", "name": "Yoga", "caloriesPerHour": 200 },
    { "id": "hiit", "name": "HIIT", "caloriesPerHour": 600 }
  ]
}
```

✅ **UI gestalten:**
- Windows Editor: Widget-Layouts
- UI Editor: Haupt-Layout
- Styles: Farben, Fonts, Spacing

❌ **Was Template Admin NICHT KANN:**
- Neue Nodes erstellen
- Node-Logik ändern
- Core-System-Funktionen modifizieren

---

## 🔍 Node-Reuse-Check-System (External)

### **API-Integration:**

```typescript
// SuperAdmin Workflow im Studio
class AssetCreationWizard {
    async validateNewNode(nodeDescription: string) {
        const response = await fetch('/api/node-validation', {
            method: 'POST',
            body: JSON.stringify({
                description: nodeDescription,
                functionality: extractFunctionality(nodeDescription),
                inputTypes: detectInputTypes(nodeDescription),
                outputTypes: detectOutputTypes(nodeDescription)
            })
        });
        
        const { existingNodes, similarity, recommendation } = await response.json();
        
        if (similarity > 0.8) {
            return {
                status: 'REUSE',
                message: `Node "${existingNodes[0].name}" ist bereits vorhanden!`,
                existingNode: existingNodes[0]
            };
        }
        
        if (similarity > 0.5) {
            return {
                status: 'CONSIDER',
                message: `Ähnliche Nodes gefunden. Prüfen ob wiederverwendbar.`,
                suggestions: existingNodes
            };
        }
        
        return {
            status: 'CREATE',
            message: 'Keine ähnliche Node gefunden. Neue Node erstellen.'
        };
    }
}
```

### **Duplicate-Check-Kriterien:**

1. **Funktionale Ähnlichkeit:**
   - Gleiche Inputs/Outputs?
   - Gleiche Business Logic?

2. **Semantic Search:**
   - Beschreibung ähnlich?
   - Kategorie ähnlich?

3. **Code-Analyse:**
   - AST-Vergleich der execute()-Methode
   - Ähnliche DB-Queries?

---

## ✅ Asset-Checkliste

### **Planning:**
- [ ] Anforderungen analysiert
- [ ] Core-Systeme identifiziert
- [ ] Node-Reuse-Check durchgeführt
- [ ] Custom-Nodes definiert (nur was WIRKLICH fehlt)

### **Implementation:**
- [ ] Nodes implementiert (mit Tests!)
- [ ] Widgets implementiert (mit Tests!)
- [ ] DB Schema erstellt
- [ ] Seed-Scripts für Test-Daten

### **Configuration:**
- [ ] Asset-Manifest erstellt
- [ ] Konfigurierbare Properties definiert
- [ ] Template-Admin-Restrictions dokumentiert

### **Documentation:**
- [ ] README für SuperAdmins
- [ ] README für Template Admins
- [ ] Code-Kommentare
- [ ] Beispiel-Konfigurationen

### **Testing:**
- [ ] Unit-Tests (Nodes)
- [ ] Integration-Tests (Widgets ↔ Nodes)
- [ ] E2E-Tests (Full Workflow)
- [ ] Template-Admin-Workflow getestet

### **Publishing:**
- [ ] Asset in Marketplace uploaded
- [ ] Pricing festgelegt
- [ ] Screenshots/Video erstellt
- [ ] Changelog initialisiert

---

## 📚 Best Practices

### **DO:**
✅ Wiederverwendung maximieren (Core-Systeme nutzen)
✅ Konfigurierbarkeit priorisieren (Template Admin Flexibilität)
✅ Klare Naming Conventions (FitnessTrackCaloriesNode, nicht Node42)
✅ Dokumentation inline (JSDoc für jeden Node)
✅ Tests schreiben (TDD!)

### **DON'T:**
❌ Nodes duplizieren (IMMER Reuse-Check!)
❌ Hardcoded Values (alles konfigurierbar machen)
❌ Monolithische Nodes (kleine, atomare Einheiten)
❌ Fehlende Error-Handling
❌ Keine Backwards-Compatibility brechen

---

## 🔗 Related Documents

- `docs/Technischens-Konzept.md` - System-Architektur
- `WIDGET_DEVELOPMENT_GUIDELINES.md` - Widget-Standards
- `docs/NODE_API_SPECIFICATION.md` (TODO) - Node-Interface
- `docs/CORE_SYSTEMS_OVERVIEW.md` (TODO) - Alle Core-Systeme

---

## ❓ FAQ

**Q: Wie viele Nodes sollte ein Asset haben?**
A: So wenige wie möglich! Maximal Wiederverwendung. Typisch: 2-5 custom nodes + 10-20 core system nodes.

**Q: Kann ein Asset mehrere Core-Systeme kombinieren?**
A: Ja! Das ist der Standard. Beispiel: Fitness Coach = Task + Stat + Achievement + Progression.

**Q: Wie verhindere ich Duplicate-Nodes?**
A: IMMER Duplicate-Check-API verwenden BEVOR Node implementiert wird.

**Q: Können Template Admins Nodes deaktivieren?**
A: Ja, aber nicht löschen. Nodes können "disabled" werden → Widget zeigt Fallback.

**Q: Was wenn Core-System-Node fehlt?**
A: Feature-Request an SuperAdmin-Team → wird in nächstem Core-System-Update hinzugefügt.

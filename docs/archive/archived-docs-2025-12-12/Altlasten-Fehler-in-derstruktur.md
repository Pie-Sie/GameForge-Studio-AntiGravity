# 🔴 ALTLASTEN & FUNDAMENTAL DESIGN FEHLER IN DER DATENBANK-ARCHITEKTUR

**Status:** 📋 DOKUMENTATION (2025-12-06)  
**Kritikalität:** 🔴 CRITICAL - Blockiert Task 1.5.9 (Multi-Database System)  
**Referenz:** `docs/plans/todo-Phase-1.5-Asset-Foundation.md` (Task 1.5.9)

---

## 📊 ZUSAMMENFASSUNG

**Frage:** "Kannes sein das die logik noch nicht implementiert ist welche datenban wann verwendet wird?"

**Antwort:** ❌ **JA - Die Logik ist NICHT implementiert.** Sie ist geplant (Task 1.5.9), aber noch nicht gebaut. Stattdessen existiert derzeit eine **"Altlast-Architektur"** mit FUNDAMENTALEN Designfehlern.

**Impact:** 
- ❌ Template-Admin A sieht Assets von Superadmin
- ❌ Template-Admin A sieht Assets von Template-Admin B
- ❌ Assets werden NICHT isoliert pro Template
- ❌ Keine Asset-Duplikation (Copy-on-Load)
- ❌ Hardcodierte Datenbank-IDs überall

---

## 🔴 **KRITISCHE PROBLEME (Architektur-Fehler)**

### **1. EINE GAMEFORGE-DATENBANK FÜR ALLES**

```
Aktueller Status:
├─ GAMEFORGE_DB_ID = 'gameforge-db' (hartcodiert überall)
├─ Collections:
│  ├─ ASSETS (Marketplace)
│  ├─ PROJECTS (Templates? Superadmin?)
│  ├─ WIDGETS
│  ├─ ENTITY_TEMPLATES
│  └─ EDITOR_VISIBILITY_CONFIG
└─ ❌ PROBLEM: Keine Template-Isolation!
   └─ Template-Admin A sieht Assets von Superadmin
   └─ Template-Admin A sieht Assets von Template-Admin B
   └─ Assets werden NOT isoliert pro Template
```

**Dein Feedback (aktuell):** "Template-Admin sieht Assets von Superadmin" → Das ist genau das Problem!

---

### **2. KEINE ASSET-DUPLIKATION (Copy-on-Load)**

```
Aktueller Flow:
Asset in GameForge-DB → Template-Admin lädt Asset
                    ↓
                    ❌ DIREKT IN GAMEFORGE-DB genutzt
                    (nicht kopiert/dupliziert)

Sollte sein:
Asset in GameForge-DB → Template-Admin lädt Asset
                    ↓
                    ✅ Kopiert auf Template-Admin-DB
                    ✅ Template arbeitet mit Kopie
                    ✅ Original bleibt in GameForge
```

**Code-Beweis:**
```typescript
// src/core/services/AssetManagerService.ts
public async loadAsset(assetId: string): Promise<AssetManifest | null> {
    // Lädt aus GAMEFORGE-DB - KEIN COPY!
    const doc = await dataService.getById<any>('ASSETS', assetId);
    // ❌ Sollte: Kopieren auf Template-Admin-DB + Laden von dort
}
```

---

### **3. KEINE PER-TEMPLATE DATENBANK SELECTION**

```
Wo ist die Logik?
├─ DatabaseConfigService existiert ✅ (speichert Configs)
├─ ABER: loadAsset() nutzt sie NIE ❌
├─ Und: saveAsAsset() nutzt sie NIE ❌
├─ Und: getAvailableAssets() nutzt sie NIE ❌
└─ Ergebnis: Assets immer aus GAMEFORGE-DB, nie aus Template-DB
```

**Code-Beweis:**
```typescript
// src/core/services/AssetManagerService.ts, Line 320+
public async loadAsset(assetId: string): Promise<AssetManifest | null> {
    // ❌ Hardcodiert auf GAMEFORGE-DB!
    const doc = await dataService.getById<any>('ASSETS', assetId);
    // ✅ Sollte: Prüfen welche Template-DB aktiv ist, von dort laden
}

// src/core/ui/dialogs/AssetCreationDialog.tsx, Line 489+
// Benutzer wählt DB in Dropdown-UI aus ✅
// ABER die saveAsAsset() ignoriert diese Auswahl ❌
const selectedDatabaseConfigId = selectedDatabase; // <- wird nicht genutzt!
```

---

### **4. ALTLASTEN DIE ENTFERNT WERDEN MÜSSEN**

#### **Altlast 1: Hardcodierte GAMEFORGE_DB_ID Überall**

```
Dateien mit hartcodiertem 'gameforge-db':
├─ src/core/ecs/TemplateManager.ts (Line 128)
├─ src/core/ecs/StatManager.ts
├─ scripts/seed-database.ts
├─ scripts/seed-database-DESKTOP-A2DNR5Q.ts
├─ scripts/seed-entity-templates.ts
└─ Weitere 10+ Dateien

❌ Beratung: Diese dürfen NUR noch für zentrale Assets verwendet werden!
✅ Template-spezifische Assets: Müssen auf Template-DB gehen!
```

#### **Altlast 2: AssetManagerService = Single-Database Service**

```typescript
// Aktuell:
class AssetManagerService {
    // Immer auf GAMEFORGE-DB
    public async loadAsset(assetId) { dataService.getById('ASSETS', ...) }
    public async saveAsAsset(manifest) { dataService.create('ASSETS', ...) }
}

// Sollte sein:
class AssetManagerService {
    private currentDatabaseContext: DatabaseConfig; // ← FEHLT!
    
    public async loadAsset(assetId) {
        // Welche DB? → Prüf currentDatabaseContext
        const db = this.currentDatabaseContext.id;
        return dataService.getById(db, 'assets', assetId);
    }
}
```

#### **Altlast 3: ProjectLoadModal kennt keine Database-Trennung**

```typescript
// src/core/ui/dialogs/ProjectLoadModal.tsx
// Lädt PROJECTS aus GAMEFORGE-DB
// ❌ PROBLEM: Sollte aber Template-Admin nur EIGENE Template-DB Projects zeigen!

// Beispiel:
Template-Admin A: Sieht Projects von Template-Admin B (DATA LEAK!)
```

---

## 🎯 **WAS MUSS IMPLEMENTIERT WERDEN (Task 1.5.9)**

### **Phase 1.5.9: Multi-Database System (Geplant 6h)**

```
┌──────────────────────────────────────────────────────────────┐
│ 1. DatabaseContextManager (neu)                              │
├──────────────────────────────────────────────────────────────┤
│ • Tracks active Template-Admin Database Config               │
│ • Provides getCurrentDatabaseId(): string                    │
│ • Emits events when database switches                        │
└──────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│ 2. Refactor AssetManagerService                              │
├──────────────────────────────────────────────────────────────┤
│ • loadAsset() → Lädt von currentDatabase, NICHT hardcoded   │
│ • saveAsAsset() → Speichert auf currentDatabase              │
│ • getAvailableAssets() → Zeigt nur Assets der aktiven DB    │
└──────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│ 3. Implement Asset Copy-on-Load                              │
├──────────────────────────────────────────────────────────────┤
│ • Asset aus GameForge-DB → Kopieren auf Template-DB         │
│ • Generiere neue Asset-ID für Template                      │
│ • Link original Asset ID (für Versioning)                   │
└──────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│ 4. Update ProjectLoadModal                                  │
├──────────────────────────────────────────────────────────────┤
│ • Zeige nur Projects der aktiven Template-DB                │
│ • Superadmin sieht GameForge + alle Template-DBs (?)       │
└──────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│ 5. Remove Hardcoded Database IDs                             │
├──────────────────────────────────────────────────────────────┤
│ • Replace 'gameforge-db' mit DatabaseContextManager calls   │
│ • Keep nur für zentrale Assets (Marketplace)                │
└──────────────────────────────────────────────────────────────┘
```

---

## 📋 **AUSWIRKUNGEN DER ALTLASTEN (Was geht kaputt)**

| Problem | Auswirkung | Severity |
|---------|-----------|----------|
| Keine DB-Isolation | Template-Admins sehen fremde Assets | 🔴 CRITICAL |
| Keine Copy-on-Load | Asset-Änderungen = Global (alle sehen) | 🔴 CRITICAL |
| Hardcodierte DB IDs | Multi-DB unmöglich zu implementieren | 🔴 CRITICAL |
| ProjectLoadModal Filter | Template-Admin sieht fremde Projects | 🟠 HIGH |
| AssetManagerService = Single-DB | Marketplace + Template Assets vermischt | 🟠 HIGH |

---

## ⏰ **WANN IST TASK 1.5.9 GEPLANT?**

**Aktueller Plan:**
```
Phase 1.5 Status:
✅ 1.5.1-1.5.8: DONE (Asset Creation/Loading Basics)
⏳ 1.5.9: Multi-Database System (6h) - PENDING
⏳ 1.5.10: Database Editor (8h) - PENDING
⏳ 1.5.11: Launcher-Only Enforcement (8h) - PENDING
```

**Geschätzter Start:** Nach BUG-Fixes der aktuellen Session (ca. nächste 1-2 Tage)

---

## ✅ **RECOMMENDED ACTIONS (vom Architekten)**

### **SOFORT (Jetzt):**
1. ❌ **STOPP** Asset-Loading für Template-Admins auf GameForge-DB
2. ✅ **Dokumentiere** diese kritischen Fehler im BUG_TRACKER

### **PRIORITÄT 1 (Diese Woche):**
1. Implementiere Task 1.5.9: Multi-Database System
2. Refactor AssetManagerService für Database Context
3. Implementiere Copy-on-Load für Assets

### **PRIORITÄT 2 (Diese Woche):**
1. Update ProjectLoadModal mit DB-Isolation
2. Remove alle hardcodierten GAMEFORGE_DB_ID
3. Audit: Welche Dateien sind betroffen?

---

## 🔍 **BETROFFENE DATEIEN (AUDIT-LISTE)**

### **Services (High Priority)**
- [ ] `src/core/services/AssetManagerService.ts` - Hauptproblem
- [ ] `src/core/services/DatabaseConfigService.ts` - Wird ignoriert
- [ ] `src/core/services/DataflowServiceRegistry.ts` - Database Context Tracking
- [ ] `src/core/ui/dialogs/AssetCreationDialog.tsx` - ignoriert selectedDatabase
- [ ] `src/core/ui/dialogs/ProjectLoadModal.tsx` - Keine DB-Isolation

### **ECS Services**
- [ ] `src/core/ecs/TemplateManager.ts` - Hardcoded 'gameforge-db'
- [ ] `src/core/ecs/StatManager.ts` - Hardcoded DB-IDs
- [ ] `src/core/ecs/EventBus.ts` - Könnte Events für DB-Switch emittieren

### **Scripts (Seed & Migration)**
- [ ] `scripts/seed-database.ts` - Hardcoded DB-IDs
- [ ] `scripts/seed-database-DESKTOP-A2DNR5Q.ts` - Hardcoded DB-IDs
- [ ] `scripts/seed-entity-templates.ts` - Hardcoded DB-IDs
- [ ] `scripts/sync-asset-registry-to-db.ts` - Nur GAMEFORGE-DB

### **Komponenten**
- [ ] `src/core/ui/editors/DatabaseEditor.tsx` - Zeigt nur GAMEFORGE-DB?
- [ ] `src/core/ui/panels/LibraryPanel.tsx` - Asset Tabs
- [ ] `src/core/ui/dialogs/DatabaseWizard.tsx` - Config gespeichert aber nie genutzt

### **Utilities**
- [ ] `src/core/services/DataService.ts` - Basis-Service, muss DB-Context verstehen

---

## 📝 **IMPLEMENTATION ROADMAP**

```mermaid
graph TD
    A["1. Erstelle DatabaseContextManager"] --> B["2. Refactor AssetManagerService"]
    B --> C["3. Implementiere Copy-on-Load"]
    C --> D["4. Update ProjectLoadModal"]
    D --> E["5. Remove Hardcoded IDs"]
    E --> F["6. Test: Template-Admin Isolation"]
    
    style A fill:#ff6b6b
    style B fill:#ff6b6b
    style C fill:#ff6b6b
    style D fill:#ffa94d
    style E fill:#ffa94d
    style F fill:#51cf66
```

---

## 🎯 **BOTTOM LINE**

Die Architektur für **isolierte Datenbanken pro Template** ist GEPLANT aber NICHT gebaut. Aktuell gibt es fundamentale Sicherheits- und Funktionsfehler (Altlasten), die **BEVOR Multi-DB implementiert wird**, entfernt werden sollten.

**Status:** Blockiert Task 1.5.9 Implementation  
**Nächster Schritt:** DatabaseContextManager implementieren (Voraussetzung für alle anderen Fixes)

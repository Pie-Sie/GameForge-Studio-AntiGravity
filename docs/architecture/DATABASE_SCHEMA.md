# DATABASE_SCHEMA.md - GameForge Studio

> **Version:** 1.2.0  
> **Erstellt:** 2025-11-30  
> **Aktualisiert:** 2025-12-13  
> **Quelle:** `scripts/schema.ts`, MASTERPLAN.md, `DatabaseSchemaService.ts`  
> **Status:** ✅ Task 0.5.1 + 0.5.2 ABGESCHLOSSEN - Schema Definition + Migrations
> **Schema Fix (2025-12-13):** `createCollection(name, customId?)` now supports fixed IDs for instantiation.

---

## 📋 INHALTSVERZEICHNIS

1. [Übersicht](#übersicht)
2. [Existierende Collections](#existierende-collections)
3. [Neue Collections (via Migration)](#neue-collections-via-migration)
4. [Schema-Definitionen für neue Collections](#schema-definitionen-für-neue-collections)
5. [Index-Strategie](#index-strategie)
6. [Migration-Status](#migration-status)

---

## 📊 ÜBERSICHT

**Database ID:** `gameforge-db`

| Kategorie | Collections | Status |
|-----------|-------------|--------|
| User & Auth | users, user_settings, user_asset_assignments | ✅ Existiert |
| Projects | projects, project_layouts, project_widget_configs | ✅ Existiert |
| Assets | assets, widgets, nodes, functions, components | ✅ Existiert |
| Entity System | entityTemplates, ENTITY_STATS, CALCULATED_STATS, STAT_SCHEMAS | ✅ Existiert |
| Modules | modules, tasks, editor_library_config | ✅ Existiert |
| **Drop System** | drop_tables, launcher_drop_rules | ✅ MIGRIERT (002) |
| **Progression** | user_progression, user_achievements, achievement_definitions | ✅ MIGRIERT (003) |
| **Asset Registry** | asset_registry | ✅ MIGRIERT (001) |

**Gesamt:** 24 Collections (18 original + 6 via Migration)

---

## ✅ EXISTIERENDE COLLECTIONS

### 1. USERS
**Collection ID:** `users`  
**Zweck:** Benutzerverwaltung (zusätzlich zu Appwrite Auth)

| Attribute | Type | Size | Required | Default | Description |
|-----------|------|------|----------|---------|-------------|
| email | string | 255 | ✅ | - | E-Mail Adresse |
| passwordHash | string | 1024 | ✅ | - | Passwort-Hash |
| labels | string[] | 55 | ❌ | - | User Labels |

**Indexes:**
| Key | Type | Attributes |
|-----|------|------------|
| by_email | key | [email] |

---

### 2. ASSETS
**Collection ID:** `assets`  
**Zweck:** Asset-Metadaten (Bilder, Audio, etc.)

| Attribute | Type | Size | Required | Default | Description |
|-----------|------|------|----------|---------|-------------|
| name | string | 255 | ✅ | - | Asset Name |
| description | string | 1000 | ❌ | - | Beschreibung |
| tags | string[] | 255 | ❌ | - | Such-Tags |
| ownerId | string | 255 | ✅ | - | Besitzer User-ID |

**Indexes:**
| Key | Type | Attributes |
|-----|------|------------|
| by_owner | key | [ownerId] |

---

### 3. NODES
**Collection ID:** `nodes`  
**Zweck:** Logic Graph Node-Definitionen

| Attribute | Type | Size | Required | Default | Description |
|-----------|------|------|----------|---------|-------------|
| name | string | 255 | ✅ | - | Node Name |
| description | string | 1000 | ❌ | - | Beschreibung |
| category | string | 255 | ❌ | - | Kategorie (Logic, Data, etc.) |
| config | string | 20000 | ❌ | - | JSON: inputPorts, outputPorts |
| type | string | 255 | ❌ | - | Node Type |
| filePath | string | 1000 | ❌ | - | Source File Pfad |

**Indexes:**
| Key | Type | Attributes |
|-----|------|------------|
| by_category | key | [category] |

---

### 4. WIDGETS
**Collection ID:** `widgets`  
**Zweck:** UI Widget-Definitionen

| Attribute | Type | Size | Required | Default | Description |
|-----------|------|------|----------|---------|-------------|
| name | string | 255 | ✅ | - | Widget Name |
| description | string | 1000 | ❌ | - | Beschreibung |
| category | string | 255 | ✅ | - | Kategorie |
| functionId | string | 255 | ❌ | - | Verknüpfte Function |
| asset | string | 255 | ❌ | - | Asset-Referenz |
| config | string | 20000 | ❌ | - | JSON: defaultProperties, defaultStyles |
| tileTitle | string | 255 | ❌ | - | Titel in Tile-Ansicht |
| listTitle | string | 255 | ❌ | - | Titel in Listen-Ansicht |
| previewImageUrl | string | 1000 | ❌ | - | Vorschaubild URL |
| detailText | string | 2000 | ❌ | - | Detail-Beschreibung |
| showPreviewImage | boolean | - | ❌ | - | Preview anzeigen |
| showDetailText | boolean | - | ❌ | - | Detail anzeigen |

**Indexes:**
| Key | Type | Attributes |
|-----|------|------------|
| by_category | key | [category] |

---

### 5. PROJECTS
**Collection ID:** `projects`  
**Zweck:** Mod/Template Projekte

| Attribute | Type | Size | Required | Default | Description |
|-----------|------|------|----------|---------|-------------|
| name | string | 255 | ✅ | - | Projekt Name |
| assetId | string | 255 | ✅ | - | Asset-Referenz |
| ownerId | string | 255 | ✅ | - | Besitzer User-ID |
| isLive | boolean | - | ❌ | false | Veröffentlicht? |
| isDefaultLauncher | boolean | - | ❌ | false | Default Launcher Flag |

**Indexes:**
| Key | Type | Attributes |
|-----|------|------------|
| by_owner | key | [ownerId] |
| by_asset | key | [assetId] |
| by_live | key | [isLive] |
| by_default | key | [isDefaultLauncher] |

---

### 6. PROJECT_LAYOUTS
**Collection ID:** `project_layouts`  
**Zweck:** UI Layouts pro Projekt

| Attribute | Type | Size | Required | Default | Description |
|-----------|------|------|----------|---------|-------------|
| projectId | string | 255 | ✅ | - | Projekt-Referenz |
| name | string | 255 | ✅ | - | Layout Name |
| layout | string | 1000000 | ✅ | - | JSON: Layout-Definition |

**Indexes:**
| Key | Type | Attributes |
|-----|------|------------|
| by_project | key | [projectId] |

---

### 7. PROJECT_WIDGET_CONFIGS
**Collection ID:** `project_widget_configs`  
**Zweck:** Widget-Konfigurationen pro Projekt

| Attribute | Type | Size | Required | Default | Description |
|-----------|------|------|----------|---------|-------------|
| projectId | string | 255 | ✅ | - | Projekt-Referenz |
| widgetInstanceId | string | 255 | ✅ | - | Widget Instance ID |
| config | string | 20000 | ❌ | - | JSON: properties, styles |

**Indexes:**
| Key | Type | Attributes |
|-----|------|------------|
| by_project_and_widget | key | [projectId, widgetInstanceId] |

---

### 8. ENTITY_TEMPLATES
**Collection ID:** `entityTemplates`  
**Zweck:** Entity-Vorlagen (Character, Item, etc.)

| Attribute | Type | Size | Required | Default | Description |
|-----------|------|------|----------|---------|-------------|
| name | string | 255 | ✅ | - | Template Name |
| description | string | 1000 | ❌ | - | Beschreibung |

**Indexes:**
| Key | Type | Attributes |
|-----|------|------------|
| by_name | key | [name] |

---

### 9. COMPONENTS
**Collection ID:** `components`  
**Zweck:** ECS Component-Definitionen

| Attribute | Type | Size | Required | Default | Description |
|-----------|------|------|----------|---------|-------------|
| name | string | 255 | ✅ | - | Component Name |
| description | string | 1000 | ❌ | - | Beschreibung |
| properties | string | 10000 | ❌ | - | JSON: Property-Schema |

**Indexes:** Keine

---

### 10. MODULES
**Collection ID:** `modules`  
**Zweck:** Plugin/Modul-Registrierung

| Attribute | Type | Size | Required | Default | Description |
|-----------|------|------|----------|---------|-------------|
| name | string | 255 | ✅ | - | Modul Name |
| version | string | 50 | ❌ | - | Version |
| description | string | 1000 | ❌ | - | Beschreibung |
| isActive | boolean | - | ❌ | - | Aktiviert? |
| entryPoint | string | 255 | ❌ | - | Entry Point Pfad |
| config | string | 10000 | ❌ | - | JSON: configSchema, services, widgets |

**Indexes:**
| Key | Type | Attributes |
|-----|------|------------|
| by_name | key | [name] |

---

### 11. FUNCTIONS
**Collection ID:** `functions`  
**Zweck:** Node-Graph Funktionen

| Attribute | Type | Size | Required | Default | Description |
|-----------|------|------|----------|---------|-------------|
| name | string | 255 | ✅ | - | Function Name |
| description | string | 1000 | ❌ | - | Beschreibung |
| category | string | 255 | ❌ | - | Kategorie |
| assetId | string | 255 | ✅ | - | Asset-Referenz |
| nodes | string | 100000 | ❌ | - | JSON: Node-Graph |
| styles | string | 5000 | ❌ | - | JSON: Visual Styles |

**Indexes:**
| Key | Type | Attributes |
|-----|------|------------|
| by_asset | key | [assetId] |

---

### 12. TASKS
**Collection ID:** `tasks`  
**Zweck:** Aufgaben/Tasks

| Attribute | Type | Size | Required | Default | Description |
|-----------|------|------|----------|---------|-------------|
| name | string | 255 | ✅ | - | Task Name |
| description | string | 1000 | ❌ | - | Beschreibung |
| status | string | 50 | ✅ | 'todo' | Status (todo, in-progress, done) |
| projectId | string | 255 | ❌ | - | Projekt-Referenz |
| ownerId | string | 255 | ✅ | - | Besitzer User-ID |

**Indexes:**
| Key | Type | Attributes |
|-----|------|------------|
| by_owner | key | [ownerId] |
| by_project | key | [projectId] |
| by_status | key | [status] |

---

### 13. USER_SETTINGS
**Collection ID:** `user_settings`  
**Zweck:** Benutzereinstellungen

| Attribute | Type | Size | Required | Default | Description |
|-----------|------|------|----------|---------|-------------|
| userId | string | 255 | ✅ | - | User-ID |
| autoSave | boolean | - | ❌ | - | Auto-Save aktiviert |
| showSaveNotifications | boolean | - | ❌ | - | Speicher-Benachrichtigungen |
| automationInterval | integer | - | ❌ | - | Automation Intervall (ms) |
| backgroundColor | string | 50 | ❌ | - | Hintergrundfarbe |
| buttonColor | string | 50 | ❌ | - | Button-Farbe |
| fontFamily | string | 100 | ❌ | - | Schriftart |
| defaultTemplates | string | 10000 | ❌ | - | JSON: Template-IDs |
| isBlocked | boolean | - | ❌ | false | User blockiert |
| blockUntil | datetime | - | ❌ | - | Blockierung bis |

**Indexes:**
| Key | Type | Attributes |
|-----|------|------------|
| by_user | unique | [userId] |

---

### 14. USER_ASSET_ASSIGNMENTS
**Collection ID:** `user_asset_assignments`  
**Zweck:** User-Module Zuweisungen

| Attribute | Type | Size | Required | Default | Description |
|-----------|------|------|----------|---------|-------------|
| userId | string | 255 | ✅ | - | User-ID |
| moduleId | string | 255 | ✅ | - | Modul-ID |
| assignedAt | datetime | - | ❌ | - | Zuweisungszeitpunkt |
| assignedBy | string | 255 | ❌ | - | Zugewiesen von (Admin-ID) |
| isActive | boolean | - | ✅ | true | Aktiv? |

**Indexes:**
| Key | Type | Attributes |
|-----|------|------------|
| by_user | key | [userId] |
| by_module | key | [moduleId] |
| by_user_module | unique | [userId, moduleId] |
| by_active | key | [isActive] |

---

### 15. EDITOR_LIBRARY_CONFIG
**Collection ID:** `editor_library_config`  
**Zweck:** Editor-Bibliothek Konfiguration

| Attribute | Type | Size | Required | Default | Description |
|-----------|------|------|----------|---------|-------------|
| categoryName | string | 255 | ✅ | - | Kategorie Name |
| visibleInEditors | string[] | 50 | ✅ | - | Sichtbar in Editoren |

**Indexes:**
| Key | Type | Attributes |
|-----|------|------------|
| by_category | key | [categoryName] |

---

### 16. ENTITY_STATS
**Collection ID:** `ENTITY_STATS`  
**Zweck:** Entity Stat-Werte

| Attribute | Type | Size | Required | Default | Description |
|-----------|------|------|----------|---------|-------------|
| entityId | string | 255 | ✅ | - | Entity-ID |
| modId | string | 255 | ✅ | - | Mod-ID |
| statKey | string | 255 | ✅ | - | Stat-Schlüssel |
| value | double | - | ✅ | - | Stat-Wert |
| lastUpdated | datetime | - | ✅ | - | Letzte Aktualisierung |

**Indexes:**
| Key | Type | Attributes |
|-----|------|------------|
| by_entity | key | [entityId, statKey] |

---

### 17. CALCULATED_STATS
**Collection ID:** `CALCULATED_STATS`  
**Zweck:** Berechnete/Derived Stats

| Attribute | Type | Size | Required | Default | Description |
|-----------|------|------|----------|---------|-------------|
| entityId | string | 255 | ✅ | - | Entity-ID |
| modId | string | 255 | ✅ | - | Mod-ID |
| statKey | string | 255 | ✅ | - | Stat-Schlüssel |
| value | double | - | ✅ | - | Berechneter Wert |
| calculationNodeId | string | 255 | ✅ | - | Berechnungs-Node ID |
| lastCalculated | datetime | - | ✅ | - | Letzte Berechnung |

**Indexes:**
| Key | Type | Attributes |
|-----|------|------------|
| by_entity | key | [entityId, statKey] |

---

### 18. STAT_SCHEMAS
**Collection ID:** `STAT_SCHEMAS`  
**Zweck:** Stat-Definitionen pro Mod

| Attribute | Type | Size | Required | Default | Description |
|-----------|------|------|----------|---------|-------------|
| modId | string | 255 | ✅ | - | Mod-ID |
| templateId | string | 255 | ✅ | - | Template-ID |
| statKey | string | 255 | ✅ | - | Stat-Schlüssel |
| label | string | 255 | ✅ | - | Anzeige-Label |
| min | double | - | ✅ | - | Minimum Wert |
| max | double | - | ✅ | - | Maximum Wert |
| defaultValue | double | - | ✅ | - | Default Wert |
| category | string | 255 | ✅ | - | Stat-Kategorie |

**Indexes:**
| Key | Type | Attributes |
|-----|------|------------|
| by_mod | key | [modId, statKey] |

---

## ❌ FEHLENDE COLLECTIONS (MASTERPLAN)

Diese Collections werden laut MASTERPLAN Phase 1.5 (Drop System) und Phase 1.6 (Progression System) benötigt:

### 1. ASSET_REGISTRY (für BUG-002)
**Zweck:** Lokale Assets mit Appwrite synchronisieren  
**Benötigt für:** `AssetRegistryService.syncToDatabase()`  
**MASTERPLAN Referenz:** -

### 2. DROP_TABLES (MASTERPLAN 1.5)
**Zweck:** Konfiguration von Drop-Tabellen  
**Benötigt für:** DropManager, CreateDropTableNode, RollDropTableNode

### 3. LAUNCHER_DROP_RULES (MASTERPLAN 1.5)
**Zweck:** Drop-Regeln zwischen Launcher und Mods  
**Benötigt für:** Cross-Mod Drop Events, FireDropEventNode

### 4. ACHIEVEMENT_DEFINITIONS (MASTERPLAN 1.6)
**Zweck:** Master-Liste aller Achievements  
**Benötigt für:** UnlockAchievementNode, Achievement-UI

### 5. USER_ACHIEVEMENTS (MASTERPLAN 1.6)
**Zweck:** User-Achievement-Progress (Junction Table)  
**Benötigt für:** TrackAchievementProgressNode

### 6. USER_PROGRESSION (MASTERPLAN 1.6)
**Zweck:** XP, Level, Progression pro User  
**Benötigt für:** AddXPNode, LevelUpNode

---

## 📝 SCHEMA-DEFINITIONEN FÜR NEUE COLLECTIONS

### ASSET_REGISTRY Collection
**Collection ID:** `asset_registry`  
**Zweck:** Synchronisation von lokalen Assets mit Appwrite

| Attribute | Type | Size | Required | Default | Description |
|-----------|------|------|----------|---------|-------------|
| assetId | string | 36 | ✅ | - | UUID des Assets |
| projectId | string | 255 | ✅ | - | Projekt-Referenz |
| name | string | 255 | ✅ | - | Display Name |
| type | enum | - | ✅ | - | image, audio, video, json, other |
| localPath | string | 500 | ❌ | null | Pfad im localStorage/IndexedDB |
| cloudUrl | string | 500 | ❌ | null | Appwrite Storage URL |
| syncStatus | enum | - | ✅ | pending | pending, synced, error |
| fileSize | integer | - | ❌ | 0 | Dateigröße in Bytes |
| mimeType | string | 100 | ❌ | - | MIME Type |
| metadata | string | 10000 | ❌ | {} | JSON: Zusätzliche Metadaten |
| createdAt | datetime | - | ✅ | - | Erstellungszeitpunkt |
| updatedAt | datetime | - | ✅ | - | Letzte Änderung |

**Indexes:**
| Key | Type | Attributes |
|-----|------|------------|
| idx_project | key | [projectId] |
| idx_type | key | [type] |
| idx_syncStatus | key | [syncStatus] |
| idx_project_asset | unique | [projectId, assetId] |

---

### DROP_TABLES Collection
**Collection ID:** `drop_tables`  
**Zweck:** Drop-Tabellen Konfiguration

| Attribute | Type | Size | Required | Default | Description |
|-----------|------|------|----------|---------|-------------|
| tableId | string | 36 | ✅ | - | UUID der Drop-Table |
| name | string | 255 | ✅ | - | Display Name |
| modId | string | 255 | ✅ | - | Besitzer Mod-ID |
| triggerType | enum | - | ✅ | - | task_complete, achievement, manual, event |
| triggerCondition | string | 5000 | ❌ | - | JSON: Trigger-Bedingungen |
| entries | string | 50000 | ✅ | [] | JSON: Array von DropEntry |
| isActive | boolean | - | ✅ | true | Table aktiv? |
| priority | integer | - | ❌ | 0 | Ausführungs-Priorität |
| createdAt | datetime | - | ✅ | - | Erstellungszeitpunkt |
| updatedAt | datetime | - | ✅ | - | Letzte Änderung |

**DropEntry Schema (JSON in entries):**
```typescript
interface DropEntry {
  itemId: string;
  chance: number;        // 0.0 - 1.0
  quantity: { min: number; max: number };
  targetModId?: string;  // Cross-Mod Drop
  conditions?: Record<string, unknown>;
}
```

**Indexes:**
| Key | Type | Attributes |
|-----|------|------------|
| idx_modId | key | [modId] |
| idx_triggerType | key | [triggerType] |
| idx_active | key | [isActive] |

---

### LAUNCHER_DROP_RULES Collection
**Collection ID:** `launcher_drop_rules`  
**Zweck:** Cross-Mod Drop-Regeln

| Attribute | Type | Size | Required | Default | Description |
|-----------|------|------|----------|---------|-------------|
| ruleId | string | 36 | ✅ | - | UUID der Regel |
| sourceModId | string | 255 | ✅ | - | Quell-Mod (z.B. Launcher) |
| targetModId | string | 255 | ✅ | - | Ziel-Mod |
| eventType | enum | - | ✅ | - | task_complete, achievement_unlock, level_up, custom |
| dropTableId | string | 255 | ❌ | - | Referenz auf DROP_TABLES |
| rewardType | enum | - | ❌ | - | xp, item, currency, cosmetic |
| rewardConfig | string | 5000 | ❌ | - | JSON: Reward-Konfiguration |
| isEnabled | boolean | - | ✅ | true | Regel aktiviert? |
| createdAt | datetime | - | ✅ | - | Erstellungszeitpunkt |

**Indexes:**
| Key | Type | Attributes |
|-----|------|------------|
| idx_source | key | [sourceModId] |
| idx_target | key | [targetModId] |
| idx_event | key | [eventType] |
| idx_source_target | key | [sourceModId, targetModId] |

---

### ACHIEVEMENT_DEFINITIONS Collection
**Collection ID:** `achievement_definitions`  
**Zweck:** Master-Liste aller Achievements

| Attribute | Type | Size | Required | Default | Description |
|-----------|------|------|----------|---------|-------------|
| achievementId | string | 36 | ✅ | - | UUID des Achievements |
| modId | string | 255 | ✅ | - | Besitzer Mod-ID |
| name | string | 255 | ✅ | - | Achievement Name |
| description | string | 1000 | ❌ | - | Beschreibung |
| iconUrl | string | 500 | ❌ | - | Icon URL |
| category | string | 100 | ❌ | - | Kategorie |
| conditionType | enum | - | ✅ | - | reach_level, complete_tasks, collect_items, custom |
| conditionConfig | string | 5000 | ✅ | - | JSON: { type, value, target } |
| rewardConfig | string | 5000 | ❌ | - | JSON: { xp, items, titles } |
| isHidden | boolean | - | ❌ | false | Verstecktes Achievement |
| sortOrder | integer | - | ❌ | 0 | Sortierung |
| createdAt | datetime | - | ✅ | - | Erstellungszeitpunkt |

**Indexes:**
| Key | Type | Attributes |
|-----|------|------------|
| idx_modId | key | [modId] |
| idx_category | key | [category] |
| idx_hidden | key | [isHidden] |

---

### USER_ACHIEVEMENTS Collection
**Collection ID:** `user_achievements`  
**Zweck:** User-Achievement Junction Table

| Attribute | Type | Size | Required | Default | Description |
|-----------|------|------|----------|---------|-------------|
| oderId | string | 255 | ✅ | - | User-ID |
| achievementId | string | 255 | ✅ | - | Achievement-Referenz |
| progress | integer | - | ✅ | 0 | Progress (0-100) |
| isUnlocked | boolean | - | ✅ | false | Freigeschaltet? |
| unlockedAt | datetime | - | ❌ | - | Freischaltungs-Zeitpunkt |
| notified | boolean | - | ❌ | false | User benachrichtigt? |
| createdAt | datetime | - | ✅ | - | Erstellungszeitpunkt |
| updatedAt | datetime | - | ✅ | - | Letzte Änderung |

**Indexes:**
| Key | Type | Attributes |
|-----|------|------------|
| idx_user | key | [oderId] |
| idx_achievement | key | [achievementId] |
| idx_user_achievement | unique | [oderId, achievementId] |
| idx_unlocked | key | [isUnlocked] |

---

### USER_PROGRESSION Collection
**Collection ID:** `user_progression`  
**Zweck:** XP, Level, Progression pro User

| Attribute | Type | Size | Required | Default | Description |
|-----------|------|------|----------|---------|-------------|
| oderId | string | 255 | ✅ | - | User-ID |
| modId | string | 255 | ✅ | - | Mod-ID (Progression pro Mod) |
| xp | integer | - | ✅ | 0 | Aktuelle XP |
| level | integer | - | ✅ | 1 | Aktuelles Level |
| xpToNextLevel | integer | - | ✅ | 100 | XP bis Level-Up |
| totalXpEarned | integer | - | ✅ | 0 | Gesamt verdiente XP |
| prestigeLevel | integer | - | ❌ | 0 | Prestige-Level |
| titles | string | 5000 | ❌ | [] | JSON: Array von Title-IDs |
| createdAt | datetime | - | ✅ | - | Erstellungszeitpunkt |
| updatedAt | datetime | - | ✅ | - | Letzte Änderung |

**Indexes:**
| Key | Type | Attributes |
|-----|------|------------|
| idx_user | key | [oderId] |
| idx_mod | key | [modId] |
| idx_user_mod | unique | [oderId, modId] |
| idx_level | key | [level] |

---

## 📊 INDEX-STRATEGIE

### Query-Patterns und zugehörige Indexes

| Query Pattern | Collection | Index | Type |
|---------------|------------|-------|------|
| Alle Assets eines Projekts laden | ASSET_REGISTRY | idx_project | key |
| Unsynced Assets finden | ASSET_REGISTRY | idx_syncStatus | key |
| Drops für Mod laden | DROP_TABLES | idx_modId | key |
| Aktive Drop-Tables | DROP_TABLES | idx_active | key |
| Drop-Regeln zwischen Mods | LAUNCHER_DROP_RULES | idx_source_target | key |
| Achievements eines Mods | ACHIEVEMENT_DEFINITIONS | idx_modId | key |
| User Achievements laden | USER_ACHIEVEMENTS | idx_user | key |
| Unlocked Achievements | USER_ACHIEVEMENTS | idx_unlocked | key |
| User-Achievement Check | USER_ACHIEVEMENTS | idx_user_achievement | unique |
| Leaderboard nach Level | USER_PROGRESSION | idx_level | key |
| User Progression laden | USER_PROGRESSION | idx_user_mod | unique |

### Performance-Überlegungen

1. **Compound Indexes:** Für häufige AND-Queries (z.B. userId + achievementId)
2. **Unique Constraints:** Verhindert Duplikate bei Junction Tables
3. **Enum-Filter:** Schnelle Filterung nach Status/Type

---

## 🚀 MIGRATION-STATUS

| Collection | Migration | Status | Datum |
|------------|-----------|--------|-------|
| asset_registry | 001_create_asset_registry | ⏳ Pending | - |
| drop_tables | 002_create_drop_tables | ⏳ Pending | - |
| launcher_drop_rules | 002_create_drop_tables | ⏳ Pending | - |
| achievement_definitions | 003_create_progression | ⏳ Pending | - |
| user_achievements | 003_create_progression | ⏳ Pending | - |
| user_progression | 003_create_progression | ⏳ Pending | - |

---

## 📚 REFERENZEN

- **Schema Source:** `scripts/schema.ts`
- **MASTERPLAN:** `docs/MASTERPLAN.md` (Phase 1.5, 1.6)
- **Appwrite SDK Docs:** https://appwrite.io/docs/databases
- **Interface Contracts:** `docs/architecture/INTERFACE_CONTRACTS.d.ts`

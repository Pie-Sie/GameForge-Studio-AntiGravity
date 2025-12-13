# ⚠️ HISTORISCH - Multi-Database Template System (VERALTET)

**Status:** 🗄️ **ARCHIVIERT - NICHT MEHR VERWENDEN!**  
**Erstellt:** 2025-12-05  
**Archiviert:** 2025-12-06  
**Grund:** Integriert in `todo-Phase-1.5-Asset-Foundation.md`

---

## ⛔ WICHTIG: DIESE DATEI IST VERALTET!

**✅ AKTUELLE PLANUNGS-DATEI:**
- **`docs/plans/todo-Phase-1.5-Asset-Foundation.md`** (Task 1.5.9, 1.5.10, 1.5.11)
- **`docs/MASTERPLAN.md`** (Vision: Template = Standalone App)

**❌ NUTZE DIESE DATEI NICHT FÜR:**
- Implementierungs-Anweisungen
- Atomare Schritte
- Status-Updates

**📖 HISTORISCHER WERT:**
- Dokumentiert initiale Architektur-Überlegungen (2025-12-05)
- Zeigt Entwicklung von "Asset-DB" → "Template-DB" Konzept
- Standalone-App Architektur wurde hier erstmals formuliert

---

## 📋 URSPRÜNGLICHER INHALT (HISTORISCH)

**KERN-ÄNDERUNG (2025-12-05):**
"Asset-DB" wurde zu "Template-DB" umbenannt, da jedes Template 
eine **Standalone-App** mit eigener isolierter Datenbank ist!

---

## 🎯 ZIEL (AKTUALISIERT)

**Jedes Template (Standalone-App) bekommt seine EIGENE Datenbank** - nicht alle auf einer zentralen DB.

> **"Es soll eigentlich eine eigene Applikation dabei rauskommen die eigentlich auch 
> Standalone laufen könnte wenn es erlaubt wäre, es soll aber nur über den Launcher 
> gestartet werden können!"**

Beim **Template erstellen** kann der User:
1. Eine **existierende Datenbank** auswählen
2. Oder einen **Setup-Wizard** starten für:
   - Appwrite
   - Firebase
   - MongoDB
   - Supabase

---

## 📊 ARCHITEKTUR-ANALYSE (KORRIGIERT)

### Aktueller Stand (Problem)
```
┌─────────────────────────────────────────────────────────────────┐
│                     AKTUELLE ARCHITEKTUR                        │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   Template A ─┐                                                 │
│               │                                                 │
│   Template B ─┼──► gameforge-db (Appwrite)                     │
│               │    └── 24 Collections (ALLE Templates teilen!) │
│   Template C ─┘                                                 │
│                                                                 │
│   PROBLEM: Templates sind KEINE Standalone-Apps!                │
│   PROBLEM: Keine Isolation, keine eigene DB pro Template        │
└─────────────────────────────────────────────────────────────────┘
```

### Ziel-Architektur (Standalone-App)
```
┌─────────────────────────────────────────────────────────────────┐
│                 STANDALONE-APP ARCHITEKTUR                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   GameForge User-DB (zentral)                                  │
│   ├─► Assets (Marketplace)                                     │
│   ├─► Users                                                    │
│   └─► Purchases                                                │
│                                                                 │
│              ↓ KAUF-FLOW ↓                                     │
│                                                                 │
│   Template A (Standalone-App) ──► template-a-db (Appwrite)     │
│   ├── Eigenständig lauffähig (theoretisch)                     │
│   ├── NUR über Launcher startbar (Enforcement)                 │
│   └── Volle Daten-Isolation                                    │
│                                                                 │
│   Template B (Standalone-App) ──► template-b-db (Firebase)     │
│   └── Eigene Collections, eigene User-Daten                    │
│                                                                 │
│   Template C (Standalone-App) ──► template-c-db (Supabase)     │
│   └── Multi-Provider Support                                   │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🔧 TECHNISCHE KOMPONENTEN (Siehe todo-Phase-1.5-Asset-Foundation.md)
  createdAt: string;
}
```

### 3. Betroffene Dateien
- `src/core/data/dataService.ts` → Multi-Provider Support
- `src/core/data/providers/AppwriteProvider.ts` (NEU)
- `src/core/data/providers/FirebaseProvider.ts` (NEU)
- `src/core/data/providers/MongoDBProvider.ts` (NEU)
- `src/core/data/providers/SupabaseProvider.ts` (NEU)
- `src/core/data/DatabaseProviderFactory.ts` (NEU)
- `src/core/ui/dialogs/AssetCreationDialog.tsx` → DB Selection UI
- `src/core/ui/dialogs/DatabaseSetupWizard.tsx` (NEU)
- `src/core/services/AssetManagerService.ts` → Per-Asset DB Config
- `docs/architecture/INTERFACE_CONTRACTS.d.ts` → Neue Interfaces

---

## 📋 SUBTASKS

### Phase 1.5.7.1: Database Provider Interface (4h)
> ⚠️ **DEBUG-PFLICHT:** Führe [DEBUG-PFLICHT-BLOCK](#️-debug-pflicht-block-bei-jedem-task-ausführen) für jede Datei aus!

**Atomare Schritte:**
- [ ] 1.5.7.1.1: `IDatabaseProvider` Interface erstellen
- [ ] 1.5.7.1.2: `AppwriteProvider.ts` implementieren (refactor aus DataService)
- [ ] 1.5.7.1.3: `DatabaseProviderFactory.ts` erstellen
- [ ] 1.5.7.1.4: DataService refactoren für Provider-Pattern
- [ ] 1.5.7.1.5: Debug Flags + Trigger für alle neuen Dateien
- [ ] 1.5.7.1.6: INTERFACE_CONTRACTS.d.ts aktualisieren

**DURCHFÜHRUNGSPFLICHT ABLAUF:**
- Initialisiere die `.github\copilot-instructions.md` neu und halt dich strikt daran
- (STRIKT) AUSFÜHRUNG NACH `docs\workflows\DEVELOPMENT_PROTOCOL.md`
- (STRIKT) AUSFÜHRUNG VOR USER AUSGABE NACH `docs\workflows\SELF_VALIDATION_PROTOCOL.md`

**Target:** `src/core/data/`
**Perspectives:**
- *Critic:* Provider-Abstraction muss stabil sein - ALLE DB-Ops laufen darüber
- *Architect:* Factory Pattern für Provider-Erstellung, Singleton pro Asset

---

### Phase 1.5.7.2: Additional Providers (6h)
> ⚠️ **DEBUG-PFLICHT:** Führe [DEBUG-PFLICHT-BLOCK](#️-debug-pflicht-block-bei-jedem-task-ausführen) für jede Datei aus!

**Atomare Schritte:**
- [ ] 1.5.7.2.1: `FirebaseProvider.ts` implementieren
- [ ] 1.5.7.2.2: `MongoDBProvider.ts` implementieren (REST API)
- [ ] 1.5.7.2.3: `SupabaseProvider.ts` implementieren
- [ ] 1.5.7.2.4: Provider-Tests erstellen
- [ ] 1.5.7.2.5: Debug Flags + Trigger für alle Provider
- [ ] 1.5.7.2.6: DEBUG_TRIGGER_REGISTRY.json aktualisieren

**DURCHFÜHRUNGSPFLICHT ABLAUF:**
- Initialisiere die `.github\copilot-instructions.md` neu und halt dich strikt daran
- (STRIKT) AUSFÜHRUNG NACH `docs\workflows\DEVELOPMENT_PROTOCOL.md`
- (STRIKT) AUSFÜHRUNG VOR USER AUSGABE NACH `docs\workflows\SELF_VALIDATION_PROTOCOL.md`

**Target:** `src/core/data/providers/`
**Perspectives:**
- *Critic:* Jeder Provider MUSS dasselbe Interface erfüllen
- *Architect:* Connection Pooling, Error Handling per Provider

---

### Phase 1.5.7.3: Database Setup Wizard UI (4h)
> ⚠️ **DEBUG-PFLICHT:** Führe [DEBUG-PFLICHT-BLOCK](#️-debug-pflicht-block-bei-jedem-task-ausführen) für jede Datei aus!

**Atomare Schritte:**
- [ ] 1.5.7.3.1: `DatabaseSetupWizard.tsx` Grundstruktur
- [ ] 1.5.7.3.2: Step 1: Provider Selection (Appwrite/Firebase/MongoDB/Supabase)
- [ ] 1.5.7.3.3: Step 2: Connection Config (Endpoint, Project ID, API Key)
- [ ] 1.5.7.3.4: Step 3: Connection Test + Validation
- [ ] 1.5.7.3.5: Step 4: Collection Schema Setup
- [ ] 1.5.7.3.6: Integration in AssetCreationDialog
- [ ] 1.5.7.3.7: Debug Flags + Trigger

**DURCHFÜHRUNGSPFLICHT ABLAUF:**
- Initialisiere die `.github\copilot-instructions.md` neu und halt dich strikt daran
- (STRIKT) AUSFÜHRUNG NACH `docs\workflows\DEVELOPMENT_PROTOCOL.md`
- (STRIKT) AUSFÜHRUNG VOR USER AUSGABE NACH `docs\workflows\SELF_VALIDATION_PROTOCOL.md`

**Target:** `src/core/ui/dialogs/`
**Perspectives:**
- *Critic:* Wizard muss für JEDEN Provider funktionieren - unterschiedliche Config-Felder
- *Architect:* Provider-spezifische Validierung, Clear Error Messages

---

### Phase 1.5.7.4: AssetManagerService Integration (2h)
> ⚠️ **DEBUG-PFLICHT:** Führe [DEBUG-PFLICHT-BLOCK](#️-debug-pflicht-block-bei-jedem-task-ausführen) für jede Datei aus!

**Atomare Schritte:**
- [ ] 1.5.7.4.1: `AssetDatabaseConfig` in AssetManifest integrieren
- [ ] 1.5.7.4.2: `saveAsAsset()` mit DB-Config erweitern
- [ ] 1.5.7.4.3: `loadAsset()` mit DB-Provider-Switch erweitern
- [ ] 1.5.7.4.4: Per-Asset Provider-Instance Management
- [ ] 1.5.7.4.5: DATA_FLOW_MAP.md aktualisieren
- [ ] 1.5.7.4.6: ARCH_MANIFEST.json aktualisieren

**DURCHFÜHRUNGSPFLICHT ABLAUF:**
- Initialisiere die `.github\copilot-instructions.md` neu und halt dich strikt daran
- (STRIKT) AUSFÜHRUNG NACH `docs\workflows\DEVELOPMENT_PROTOCOL.md`
- (STRIKT) AUSFÜHRUNG VOR USER AUSGABE NACH `docs\workflows\SELF_VALIDATION_PROTOCOL.md`

**Target:** `src/core/services/AssetManagerService.ts`
**Perspectives:**
- *Critic:* Provider-Switch beim Asset Load MUSS nahtlos sein
- *Architect:* Lazy Loading der Provider, Connection Caching

---

## 🔗 3-PERSPEKTIVEN-ANALYSE

### KRITIKER 🔴
**Risiken:**
1. **Breaking Change**: DataService wird komplett refactored
2. **Migration**: Bestehende Assets nutzen zentrale DB
3. **Complexity**: 4 verschiedene Provider = 4x Maintenance
4. **Security**: API Keys müssen sicher gespeichert werden (nicht im Asset JSON!)

**Mitigations:**
- Backward Compatibility Layer für bestehende Assets
- API Keys in separatem Secure Storage (nicht in localStorage)
- Provider-Interface garantiert konsistentes Verhalten

### OPPORTUNIST 🟢
**Chancen:**
1. **Isolation**: Assets können komplett unabhängig deployed werden
2. **Flexibility**: User wählt bevorzugte DB-Technologie
3. **Scalability**: Jedes Asset kann eigene DB-Limits haben
4. **Marketplace Ready**: Assets können mit eigener DB verkauft werden

### ARCHITEKT 🔵
**Debug-Anforderungen:**
- `window.__DEBUG_DATABASE_PROVIDER__` für alle Provider
- `window.__DEBUG_DATABASE_WIZARD__` für Setup UI
- Connection Status im Admin Panel sichtbar
- Per-Asset DB Info im Asset Inspector

**Architektur-Entscheidungen:**
- Factory Pattern für Provider-Erstellung
- Interface-basierte Abstraktion
- Singleton pro Asset-DB-Verbindung
- Graceful Fallback bei Connection Failure

---

## 📊 ZEITPLAN

| Phase | Task | Zeit | Status |
|-------|------|------|--------|
| 1.5.7.1 | Database Provider Interface | 4h | ⏳ PENDING |
| 1.5.7.2 | Additional Providers | 6h | ⏳ PENDING |
| 1.5.7.3 | Database Setup Wizard UI | 4h | ⏳ PENDING |
| 1.5.7.4 | AssetManagerService Integration | 2h | ⏳ PENDING |
| **TOTAL** | | **16h** | |

---

## 📝 NOTIZEN

- Appwrite Provider wird aus bestehendem DataService extrahiert
- Firebase/MongoDB/Supabase sind initial "stub" Implementierungen
- Full Implementation der anderen Provider kann später erfolgen
- API Keys werden NICHT im Asset-Manifest gespeichert (Sicherheitsrisiko!)

# 📋 Phase 1.6: UI Navigation Documentation (4h)

**Status:** ⏳ PENDING
**Priorität:** 🟡 MEDIUM (Verbessert KI-User Kommunikation)
**Erstellt:** 2025-12-05
**Referenz:** `docs/workflows/PLANING PROTOCOL.md`

---

## 📊 Phase-Übersicht

| Task | Beschreibung | Status | Geschätzte Zeit |
|------|--------------|--------|-----------------|
| 1.6.1 | UI_NAVIGATION_MAP.md erstellen | ⏳ PENDING | 2h |
| 1.6.2 | ARCH_MANIFEST.json UI-Labels erweitern | ⏳ PENDING | 1h |
| 1.6.3 | Integration mit copilot-instructions.md | ⏳ PENDING | 1h |

**Gesamt:** 4h

---

## 🎯 Kritische Erkenntnisse (aus 3-Perspektiven-Analyse)

### KRITIKER:
- ❌ KI kann UI-Pfade nicht beschreiben ("Klicke auf X") ohne Dokumentation
- ❌ User-Validierung ist schwer wenn UI-Labels unbekannt
- ❌ Asset-Loader Dialog existiert NICHT als eigenständiger Button (wird über AssetManager gesteuert)

### OPPORTUNIST:
- ✅ ASCII-basierte Menüführung = Maschinenlesbar + Human-readable
- ✅ Zentrale Referenz für alle UI-Pfade
- ✅ Ermöglicht präzise Test-Anweisungen

### ARCHITEKT:
- ✅ Neue Datei: `docs/architecture/UI_NAVIGATION_MAP.md`
- ✅ Ergänzung: `ARCH_MANIFEST.json` → `uiComponents` Section mit Labels
- ✅ Pattern: ASCII Tree + Breadcrumb-Notation

---

## ⏳ Task 1.6.1: UI_NAVIGATION_MAP.md erstellen

**Target:** `docs/architecture/UI_NAVIGATION_MAP.md`

### Perspectives
- **Critic:** Ohne diese Datei kann KI keine präzisen Klick-Pfade beschreiben
- **Architect:** ASCII-Trees mit Breadcrumb-Notation für alle Hauptbereiche

### Atomare Schritte
- [ ] 1.6.1.1: Toolbar-Navigation dokumentieren (alle Buttons mit exakten Labels)
- [ ] 1.6.1.2: Admin Panel Navigation (Tabs, SubTabs)
- [ ] 1.6.1.3: Editor-Panel Navigation (UI Editor, Logic Graph, Windows Editor)
- [ ] 1.6.1.4: Dialog-Flows (AssetManager, AssetCreation, etc.)
- [ ] 1.6.1.5: Kontext-Menüs (RMB-Aktionen)

### Beispiel-Format:
```markdown
## 🗺️ TOOLBAR NAVIGATION

```
┌─────────────────────────────────────────────────────────────────┐
│ 📁 New │ 💾 Save │ 🔧 Admin │ 📦 Assets │ 👤 User │ ⚙️ Settings │
└─────────────────────────────────────────────────────────────────┘
     │         │         │         │
     │         │         │         └─► [📦 Assets] → AssetManagerPanel öffnet im rechten Bereich
     │         │         │                           ├─► Tab: "Available" (Marketplace Assets)
     │         │         │                           ├─► Tab: "Loaded" (Aktive Assets)
     │         │         │                           └─► Tab: "Custom" (Eigene Assets) ⚠️ BUG-009
     │         │         │
     │         │         └─► [🔧 Admin] → Admin Panel öffnet
     │         │                          ├─► Tab: "Widgets"
     │         │                          ├─► Tab: "Nodes"
     │         │                          ├─► Tab: "System Tests"
     │         │                          │       └─► SubTab: "🔍 Dataflow Debug"
     │         │                          └─► Tab: "Templates"
     │         │
     │         └─► [💾 Save] → Speichert aktuelles Projekt
     │
     └─► [📁 New] → Neues Projekt erstellen
```

## 🎯 BREADCRUMB NOTATION

Für präzise Klick-Anweisungen:

| Pfad | Beschreibung |
|------|-------------|
| `Toolbar → [📦 Assets]` | Öffnet AssetManager Panel |
| `Toolbar → [📦 Assets] → Tab: "Loaded"` | Zeigt geladene Assets |
| `Toolbar → [🔧 Admin] → [System Tests] → [🔍 Dataflow Debug]` | Debug Panel |
| `UI Editor → RMB auf Widget → "Change Category"` | Kontext-Menü Aktion |
```

---

## ⏳ Task 1.6.2: ARCH_MANIFEST.json UI-Labels erweitern

**Target:** `docs/architecture/ARCH_MANIFEST.json`

### Perspectives
- **Critic:** ARCH_MANIFEST hat keine UI-Label-Dokumentation
- **Architect:** Neue Section `uiComponents` mit exakten Button-Labels

### Atomare Schritte
- [ ] 1.6.2.1: Neue Section `"uiComponents"` hinzufügen
- [ ] 1.6.2.2: Toolbar-Buttons mit Labels dokumentieren
- [ ] 1.6.2.3: Panel-Tabs dokumentieren
- [ ] 1.6.2.4: Dialog-Trigger dokumentieren

### Beispiel-Format:
```json
{
  "uiComponents": {
    "toolbar": {
      "buttons": [
        {
          "id": "btn-assets",
          "label": "📦 Assets",
          "action": "openAssetManagerPanel",
          "visibleFor": ["superadmin", "template-admin"],
          "breadcrumb": "Toolbar → [📦 Assets]"
        }
      ]
    },
    "panels": {
      "assetManager": {
        "tabs": [
          { "id": "available", "label": "Available", "description": "Marketplace Assets" },
          { "id": "loaded", "label": "Loaded", "description": "Aktive Assets im Projekt" },
          { "id": "custom", "label": "Custom", "description": "Eigene gespeicherte Assets" }
        ]
      }
    }
  }
}
```

---

## ⏳ Task 1.6.3: Integration mit copilot-instructions.md

**Target:** `.github/copilot-instructions.md`

### Perspectives
- **Critic:** Ohne Referenz in copilot-instructions wird Datei ignoriert
- **Architect:** Pflicht-Dateien-Liste erweitern

### Atomare Schritte
- [ ] 1.6.3.1: UI_NAVIGATION_MAP.md zur Pflicht-Leseliste hinzufügen
- [ ] 1.6.3.2: Beispiel für User-Validierung mit Breadcrumb-Notation
- [ ] 1.6.3.3: Output-Template für UI-Anweisungen

---

## 📊 Deliverables

| Typ | Datei | Status |
|-----|-------|--------|
| Docs | `docs/architecture/UI_NAVIGATION_MAP.md` | ⏳ |
| Update | `docs/architecture/ARCH_MANIFEST.json` | ⏳ |
| Update | `.github/copilot-instructions.md` | ⏳ |

---

## 🔗 Abhängigkeiten

```
Phase 1.5 (Asset Foundation) ← Teilweise DONE
    ↓
Phase 1.6 (UI Navigation Docs) ← WIR SIND HIER (NEU)
    ↓
Phase 2+ (Alle weiteren Phasen profitieren von UI-Dokumentation)
```

---

## 📎 Referenzen

- **PLANING PROTOCOL.md:** Phase 0 Context Acquisition
- **ARCH_MANIFEST.json:** Bestehende Service-Dokumentation
- **copilot-instructions.md:** KI-Verhaltensregeln

---

*Erstellt gemäß PLANING PROTOCOL am 2025-12-05*


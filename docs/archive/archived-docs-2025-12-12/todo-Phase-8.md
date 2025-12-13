# 📋 Phase 8: Dokumentation & Onboarding (7h)

**Status:** ⏳ PENDING
**Priorität:** 🟢 ENDE
**Referenz:** `docs/workflows/DEVELOPMENT_PROTOCOL.md`, `docs/workflows/SELF_VALIDATION_PROTOCOL.md`

---

## 📊 Phase-Übersicht

| Task | Beschreibung | Status | Geschätzte Zeit |
|------|--------------|--------|-----------------|
| 8.1 | System-Dokumentation | ⏳ PENDING | 2h |
| 8.2 | Kontext-Dateien Finalisieren | ⏳ PENDING | 2h |
| 8.3 | MASTERPLAN-TODO.md Finalisieren | ⏳ PENDING | 1.5h |
| 8.4 | Onboarding Guide | ⏳ PENDING | 1.5h |

**Gesamt:** 7h

---

## ⏳ Task 8.1: System-Dokumentation

> ⚠️ **DEBUG-PFLICHT:** Prüfe ob alle Services in `DEBUG_TRIGGER_REGISTRY.json` eingetragen sind!

**Target:** `docs/systems/`

### Perspectives
- **Critic:** Doku ohne Beispiele = unverständlich
- **Architect:** README pro System, Mermaid Diagramme

### Atomare Schritte
- [ ] 8.1.1: ECS System Dokumentation
- [ ] 8.1.2: Graph System Dokumentation
- [ ] 8.1.3: Service Layer Dokumentation
- [ ] 8.1.4: UI System Dokumentation
- [ ] 8.1.5: Event System Dokumentation

### DEBUG-PFLICHT nach Abschluss
- [ ] Prüfe: Hat jedes System einen Debug-Flag Eintrag?
- [ ] Mermaid Diagramme für jeden Flow
- [ ] Architektur-Update: `DEBUG_TRIGGER_REGISTRY.json` validieren

---

## ⏳ Task 8.2: Kontext-Dateien Finalisieren

> ⚠️ **DEBUG-PFLICHT:** Cross-Reference aller 290 Files!

**Target:** `docs/architecture/`

### Perspectives
- **Critic:** Unvollständige Kontext-Dateien = LLM-Fehler
- **Architect:** ARCH_MANIFEST + DATA_FLOW_MAP + INTERFACE_CONTRACTS synchron

### Atomare Schritte
- [ ] 8.2.1: ARCH_MANIFEST.json validieren (290 Files)
- [ ] 8.2.2: DATA_FLOW_MAP.md neue Flows hinzufügen
- [ ] 8.2.3: INTERFACE_CONTRACTS.d.ts aktualisieren
- [ ] 8.2.4: DEBUG_TRIGGER_REGISTRY.json vervollständigen
- [ ] 8.2.5: Cross-Reference Check

### DEBUG-PFLICHT nach Abschluss
- [ ] Cross-Reference: Alle 290 Files in ARCH_MANIFEST?
- [ ] Alle Flows in DATA_FLOW_MAP?
- [ ] Alle Interfaces in INTERFACE_CONTRACTS?
- [ ] Alle Debug-Flags in DEBUG_TRIGGER_REGISTRY?

---

## ⏳ Task 8.3: MASTERPLAN-TODO.md Finalisieren

> ⚠️ **DEBUG-PFLICHT:** Single Source of Truth für Roadmap

**Target:** `docs/MASTERPLAN-TODO.md`

### Perspectives
- **Critic:** Unvollständiger Masterplan = keine Übersicht
- **Architect:** Single Source of Truth für Roadmap

### Atomare Schritte
- [ ] 8.3.1: Alle Phasen-Status aktualisieren
- [ ] 8.3.2: Zeitschätzungen aktualisieren
- [ ] 8.3.3: Dependencies dokumentieren
- [ ] 8.3.4: Milestones definieren

### DEBUG-PFLICHT nach Abschluss
- [ ] Alle Tasks aus ToDo.md übertragen?
- [ ] Fortschritt korrekt berechnet?
- [ ] Roadmap vollständig?

---

## ⏳ Task 8.4: Onboarding Guide

> ⚠️ **DEBUG-PFLICHT:** Debugging Guide mit allen `window.__DEBUG_*__` Flags!

**Target:** `docs/ONBOARDING.md`

### Perspectives
- **Critic:** Onboarding ohne Quick-Start = hohe Einstiegshürde
- **Architect:** 5-Minuten Quick-Start, Deep-Dive Sections

### Atomare Schritte
- [ ] 8.4.1: Quick-Start (5 min)
- [ ] 8.4.2: Architecture Overview
- [ ] 8.4.3: Development Setup
- [ ] 8.4.4: Common Tasks Guide
- [ ] 8.4.5: Debugging Guide
- [ ] 8.4.6: Contributing Guidelines

### DEBUG-PFLICHT nach Abschluss
- [ ] Alle Debug-Commands in Onboarding erwähnt?
- [ ] Link zu DEBUG_TRIGGER_REGISTRY.json?
- [ ] Debugging Guide verweist auf alle `window.__DEBUG_*__` Flags?

---

## 📊 Deliverables

| Typ | Datei | Status |
|-----|-------|--------|
| Doc | `docs/systems/README.md` | ⏳ |
| Doc | `docs/systems/ECS.md` | ⏳ |
| Doc | `docs/systems/GRAPH.md` | ⏳ |
| Doc | `docs/systems/SERVICES.md` | ⏳ |
| Doc | `docs/systems/UI.md` | ⏳ |
| Doc | `docs/systems/EVENTS.md` | ⏳ |
| Doc | `docs/ONBOARDING.md` | ⏳ |
| Update | `ARCH_MANIFEST.json` | ⏳ |
| Update | `DATA_FLOW_MAP.md` | ⏳ |
| Update | `INTERFACE_CONTRACTS.d.ts` | ⏳ |
| Update | `DEBUG_TRIGGER_REGISTRY.json` | ⏳ |
| Update | `MASTERPLAN-TODO.md` | ⏳ |

---

## 📎 Referenzen

- **DEVELOPMENT_PROTOCOL.md:** Phase 2 (DEBUG-PFLICHT-BLOCK)
- **DEBUG_TRIGGER_REGISTRY.json:** Alle Debug Flags
- **Main ToDo.md:** Line 3300+

---

*Extrahiert aus ToDo.md am 2025-12-03*

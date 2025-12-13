# 📋 Phase 4: Node-Reuse & Similarity (5h)

**Status:** ⏳ PENDING
**Priorität:** 🟡 NICE-TO-HAVE
**Referenz:** `docs/workflows/DEVELOPMENT_PROTOCOL.md`, `docs/workflows/SELF_VALIDATION_PROTOCOL.md`

---

## 📊 Phase-Übersicht

| Task | Beschreibung | Status | Geschätzte Zeit |
|------|--------------|--------|-----------------|
| 4.1 | API Spezifikation | ⏳ PENDING | 1h |
| 4.2 | NodeSimilarityService | ⏳ PENDING | 2.5h |
| 4.3 | Studio Integration | ⏳ PENDING | 1.5h |

**Gesamt:** 5h

---

## ⏳ Task 4.1: API Spezifikation

> ⚠️ **DEBUG-PFLICHT:** API-Calls mit Request/Response Logging!

**Target:** `docs/architecture/NODE_SIMILARITY_API.md`

### Perspectives
- **Critic:** API ohne Rate-Limiting = DDoS-Risiko
- **Architect:** REST API mit Embedding-basierter Suche

### Atomare Schritte
- [ ] 4.1.1: API Endpoints definieren
- [ ] 4.1.2: Request/Response Schemas
- [ ] 4.1.3: Similarity-Algorithmus dokumentieren
- [ ] 4.1.4: Rate Limiting Strategie

### DEBUG-PFLICHT nach Abschluss
- [ ] API-Logging planen: Request/Response mit Timing
- [ ] Rate-Limit Flow dokumentieren
- [ ] Architektur-Update: `NODE_SIMILARITY_API.md`, `DATA_FLOW_MAP.md`

---

## ⏳ Task 4.2: NodeSimilarityService

> ⚠️ **DEBUG-PFLICHT:** Debug Flag + EXECUTION FLOW + Registry Entry

**Target:** `src/core/services/NodeSimilarityService.ts`
**Debug Flag:** `window.__DEBUG_NODE_SIMILARITY__`
**Trigger Flag:** `window.__TRIGGER_NODE_SIMILARITY__`

### Perspectives
- **Critic:** Similarity ohne Threshold = zu viele/wenige Ergebnisse
- **Architect:** TF-IDF oder Embedding-basiert

### Atomare Schritte
- [ ] 4.2.1: NodeSimilarityService.ts Grundstruktur mit DEBUG-PFLICHT-BLOCK
- [ ] 4.2.2: extractFeatures(node): Feature[] implementieren
- [ ] 4.2.3: calculateSimilarity(features1, features2): number implementieren
- [ ] 4.2.4: findSimilar(nodeId, threshold): Node[] implementieren
- [ ] 4.2.5: Unit Tests

### DEBUG-PFLICHT nach Abschluss
- [ ] ASCII EXECUTION FLOW: `[Similarity] findSimilar(nodeId) → results[]`
- [ ] DataflowServiceRegistry.registerTriggerCallback()
- [ ] Entry in `DEBUG_TRIGGER_REGISTRY.json`
- [ ] Architektur-Update: `ARCH_MANIFEST.json`

---

## ⏳ Task 4.3: Studio Integration

> ⚠️ **DEBUG-PFLICHT:** UI Debug Flags

**Target:** `src/core/ui/NodeLibraryPanel.tsx`
**Debug Flag:** `window.__DEBUG_UI_SIMILARITY__`

### Perspectives
- **Critic:** Integration ohne UI = unsichtbar für User
- **Architect:** "Similar Nodes" Section in Library

### Atomare Schritte
- [ ] 4.3.1: "Find Similar" Button in Node Context Menu
- [ ] 4.3.2: Similar Nodes Panel
- [ ] 4.3.3: Click-to-Replace Funktion
- [ ] 4.3.4: UI Tests

### DEBUG-PFLICHT nach Abschluss
- [ ] ASCII EXECUTION FLOW
- [ ] UI-Interaction Flow dokumentieren
- [ ] Architektur-Update: UI Docs

---

## 📊 Deliverables

| Typ | Datei | Status |
|-----|-------|--------|
| Service | `NodeSimilarityService.ts` | ⏳ |
| Doc | `NODE_SIMILARITY_API.md` | ⏳ |
| UI | NodeLibraryPanel Integration | ⏳ |

---

## 📎 Referenzen

- **DEVELOPMENT_PROTOCOL.md:** Phase 2 (DEBUG-PFLICHT-BLOCK)
- **DEBUG_TRIGGER_REGISTRY.json:** Similarity-System Debug Flags
- **Main ToDo.md:** Line 2800+

---

*Extrahiert aus ToDo.md am 2025-12-03*

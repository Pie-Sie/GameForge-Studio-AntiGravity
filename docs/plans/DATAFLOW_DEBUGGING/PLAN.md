# DATAFLOW DEBUGGING SYSTEM

**Status:** IN_PROGRESS
**Erstellt:** 2025-11-30
**Geschätzte Dauer:** 24h (verteilt auf 11 Batches)
**Aktuelle Phase:** Phase 0 - Infrastruktur

---

## Übersicht

Implementierung eines zentralen Dataflow Debugging Systems im Admin-Bereich unter "System Tests → Dataflow Debugging". Das System ermöglicht die Aktivierung/Deaktivierung von Debug-Konsolen-Ausgaben für jeden Service einzeln über eine Blender-ähnliche Checkbox-Liste.

---

## Architektur

### Zentrale Komponenten

```
src/core/ui/admin/dataflow-debugging/
├── DataflowDebuggingPanel.tsx       # Hauptpanel im Admin-Bereich
├── DataflowServiceRegistry.ts       # Zentrale Registry aller Debug-Flags
├── DataflowServiceList.tsx          # Listenkomponente mit Checkboxen
├── DataflowServiceCategory.tsx      # Kategorisierte Service-Gruppen
├── dataflow-debugging.css           # Styling (Blender-Style)
└── types.ts                         # TypeScript Interfaces
```

### Debug-Flag Schema (pro Service)

```typescript
// In jeder Service-Datei am Anfang:
declare global {
  interface Window {
    __DEBUG_<SERVICE_NAME>__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_<SERVICE_NAME>__ ?? false;

// Verwendung im Code:
if (DEBUG()) console.log('[<SERVICE>] <Action>', { data });
```

---

## Batch-Aufteilung (329 TypeScript-Dateien)

| Batch | Dateien | Zeilen | Beschreibung |
|-------|---------|--------|--------------|
| **A** | 10 | 2099-759 | XXL Services (>700 LOC) |
| **B** | 15 | 724-489 | XL Services (500-724 LOC) |
| **C** | 25 | 482-336 | L Services (336-482 LOC) |
| **D** | 30 | 330-248 | M Services (248-330 LOC) |
| **E** | 40 | 246-178 | S Services (178-246 LOC) |
| **F** | 50 | 176-126 | XS Services (126-176 LOC) |
| **G** | 50 | 125-95 | XXS Services (95-125 LOC) |
| **H** | 40 | 94-63 | Mini Services (63-94 LOC) |
| **I** | 35 | 62-38 | Micro Services (38-62 LOC) |
| **J** | 25 | 37-16 | Nano Services (16-37 LOC) |
| **K** | 9 | <16 | Index/Config Files |

---

## Phasen

### Phase 0: Infrastruktur (2h) ✅ IN PROGRESS
- [x] Verzeichnisse erstellen
- [x] Plan-Dokumentation erstellen
- [ ] Basis-Komponenten erstellen (leere Files)
- [ ] Registry-Typen definieren
- [ ] In ToDo.md eintragen

### Phase 1: Admin Panel Integration (3h)
- [ ] DataflowDebuggingPanel.tsx implementieren
- [ ] In SystemTestPanel.tsx als SubTab integrieren
- [ ] Blender-Style CSS erstellen
- [ ] DataflowServiceRegistry.ts implementieren

### Phase 2-12: Service Debug-Flag Implementation (je 2h pro Batch)
- [ ] Batch A: XXL Services (tests.ts, LogicGraphGroupService.ts, etc.)
- [ ] Batch B: XL Services (LogicGraphPanel.tsx, etc.)
- [ ] Batch C: L Services
- [ ] Batch D: M Services
- [ ] Batch E: S Services
- [ ] Batch F: XS Services
- [ ] Batch G: XXS Services
- [ ] Batch H: Mini Services
- [ ] Batch I: Micro Services
- [ ] Batch J: Nano Services
- [ ] Batch K: Index/Config Files (optional)

---

## Kontext-Dateien Status
- [ ] ARCH_MANIFEST.json aktualisiert (mit Codelängen)
- [ ] DATA_FLOW_MAP.md aktualisiert
- [ ] INTERFACE_CONTRACTS.d.ts aktualisiert
- [ ] DEBUG_TRIGGER_REGISTRY.json aktualisiert

---

## Verknüpfter Bug-Tracker
→ Siehe `BUG_TRACKER.md`

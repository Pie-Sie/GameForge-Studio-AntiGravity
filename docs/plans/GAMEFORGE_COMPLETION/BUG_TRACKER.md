# Bug Tracker: GAMEFORGE_COMPLETION

## Bewertungs-Matrix

| Kriterium | SOFORT (Blocker) | SPÄTER (In Phase) | ENDE (Backlog) |
|-----------|------------------|-------------------|----------------|
| Blockiert aktuelle Phase? | ✅ JA | ❌ NEIN | ❌ NEIN |
| Betrifft kritischen Pfad? | ✅ JA | ⚠️ TEILWEISE | ❌ NEIN |
| Aufwand > 30min? | ❌ NEIN | ⚠️ EGAL | ✅ JA |
| Kann Workaround? | ❌ NEIN | ✅ JA | ✅ JA |

---

## Aktive Bugs (aus TODO.md übernommen)

### BUG-001: Widget Drop broken (BUG-WIDGET-002)

**Gefunden in:** Pre-Planning, bestehender Bug  
**Symptom:** Beim Drag & Drop von Widgets auf Canvas/Section passiert nichts  
**Betroffene Dateien:**
- `src/core/ui/UIEditorPanel.tsx` - Drop-Handler

#### Auto-Bewertung:
| Kriterium | Wert | Score |
|-----------|------|-------|
| Blockiert Phase? | JA - Kein Widget-Placement möglich | +10 |
| Kritischer Pfad? | JA - Core Editor Funktion | +10 |
| Aufwand > 30min? | NEIN (~2-3h aber essentiell) | +5 |
| Workaround möglich? | NEIN - Keine Alternative | +10 |
| **TOTAL** | | **35/35** |

#### Empfehlung: 🔴 SOFORT beheben
**Entscheidung:** SOFORT (Phase 1.1)
**Begründung:** Maximum Score - Core Funktion komplett broken, keine Workaround möglich

---

### BUG-002: Asset Registry Database Sync (BUG-AR-001)

**Gefunden in:** Pre-Planning, bestehender Bug  
**Symptom:** Assets werden nur in localStorage gespeichert, nicht in Appwrite Database  
**Betroffene Dateien:**
- `src/core/services/AssetRegistryService.ts` Line 259-290

#### Auto-Bewertung:
| Kriterium | Wert | Score |
|-----------|------|-------|
| Blockiert Phase? | JA - Persistence broken für Multi-Device | +10 |
| Kritischer Pfad? | JA - Asset Registry ist Core | +10 |
| Aufwand > 30min? | NEIN (~2h aber nötig) | +5 |
| Workaround möglich? | TEILWEISE - localStorage funktioniert lokal | 0 |
| **TOTAL** | | **25/35** |

#### Empfehlung: 🔴 SOFORT beheben
**Entscheidung:** SOFORT (Phase 1.2)
**Begründung:** Hoher Score - Core Persistence, aber lokaler Workaround existiert

---

### BUG-003: Nested Groups Reload (BUG-LG-010)

**Gefunden in:** Pre-Planning, bestehender Bug  
**Symptom:** Nested Gruppen werden beim Reload aufgehoben. Innere Gruppe wird hidden.  
**Betroffene Dateien:**
- `src/core/ui/LogicGraphGroups.tsx`
- Logic Graph Persistence Layer

#### Auto-Bewertung:
| Kriterium | Wert | Score |
|-----------|------|-------|
| Blockiert Phase? | NEIN - Flache Gruppen funktionieren | 0 |
| Kritischer Pfad? | NEIN - Edge Case | 0 |
| Aufwand > 30min? | JA - Komplexe Nested Logic | 0 |
| Workaround möglich? | JA - Keine Nested Groups nutzen | 0 |
| **TOTAL** | | **0/35** |

#### Empfehlung: 🟢 ENDE (Backlog)
**Entscheidung:** ENDE (Phase 7)
**Begründung:** Minimum Score - Workaround existiert, blockiert nichts

---

### BUG-004: Canvas Clear Bug (BUG-LG-014)

**Gefunden in:** Pre-Planning, bestehender Bug  
**Symptom:** Canvas wird nicht bereinigt bei Clear (alles wird nur gehidet)  
**Betroffene Dateien:**
- Canvas Clear Funktion (Location TBD)

#### Auto-Bewertung:
| Kriterium | Wert | Score |
|-----------|------|-------|
| Blockiert Phase? | NEIN - Clear funktioniert visuell | 0 |
| Kritischer Pfad? | TEILWEISE - Memory Leak Potential | +5 |
| Aufwand > 30min? | UNKLAR - Analyse nötig | 0 |
| Workaround möglich? | JA - Page Reload | 0 |
| **TOTAL** | | **5/35** |

#### Empfehlung: 🟢 ENDE (Backlog)
**Entscheidung:** ENDE (Phase 7)
**Begründung:** Niedriger Score - Memory Leak concern aber Workaround existiert

---

### BUG-005: Shift+LMB Range-Select (BUG-LG-022)

**Gefunden in:** Pre-Planning, bestehender Bug  
**Symptom:** Shift+LMB soll alle Items zwischen erstem und letztem selektieren  
**Betroffene Dateien:**
- `src/core/ui/LayersPanel.tsx`

#### Auto-Bewertung:
| Kriterium | Wert | Score |
|-----------|------|-------|
| Blockiert Phase? | NEIN - CTRL+Click funktioniert | 0 |
| Kritischer Pfad? | NEIN - QoL Feature | 0 |
| Aufwand > 30min? | NEIN - ~1h | +5 |
| Workaround möglich? | JA - CTRL+Click | 0 |
| **TOTAL** | | **5/35** |

#### Empfehlung: 🟢 ENDE (Backlog)
**Entscheidung:** ENDE (Phase 7)
**Begründung:** Niedriger Score - QoL, Workaround existiert

---

### BUG-006: Status-Badge nicht sichtbar (BUG-LG-ARCH-3-1)

**Gefunden in:** Pre-Planning, bestehender Bug  
**Symptom:** User sieht Status-Badge nicht im LayersPanel  
**Betroffene Dateien:**
- `src/core/ui/LayersPanel.tsx` Line 251-276

#### Auto-Bewertung:
| Kriterium | Wert | Score |
|-----------|------|-------|
| Blockiert Phase? | NEIN - Funktionalität unbeeinträchtigt | 0 |
| Kritischer Pfad? | NEIN - Visuelles Feedback | 0 |
| Aufwand > 30min? | NEIN - Vermutlich CSS Issue | +5 |
| Workaround möglich? | JA - Manuell Status prüfen | 0 |
| **TOTAL** | | **5/35** |

#### Empfehlung: 🟢 ENDE (Backlog)
**Entscheidung:** ENDE (Phase 7)
**Begründung:** Niedriger Score - Visuelles Issue, schneller Fix aber nicht kritisch

---

### BUG-007: RMB Context Menu (BUG-LG-ARCH-3-2)

**Gefunden in:** Pre-Planning, bestehender Bug  
**Symptom:** Right-Mouse-Button zeigt nur Browser Standard-Menü  
**Betroffene Dateien:**
- `src/core/ui/LayersPanel.tsx`

#### Auto-Bewertung:
| Kriterium | Wert | Score |
|-----------|------|-------|
| Blockiert Phase? | NEIN - Buttons existieren als Alternative | 0 |
| Kritischer Pfad? | NEIN - QoL Feature | 0 |
| Aufwand > 30min? | NEIN - onContextMenu Handler fehlt | +5 |
| Workaround möglich? | JA - Buttons nutzen | 0 |
| **TOTAL** | | **5/35** |

#### Empfehlung: 🟢 ENDE (Backlog)
**Entscheidung:** ENDE (Phase 7)
**Begründung:** Niedriger Score - Feature fehlt aber Workaround existiert

---

### BUG-008: Save Dialog Wording (BUG-SAVE-001)

**Gefunden in:** Pre-Planning, bestehender Bug  
**Symptom:** Im Save/Load Dialog werden Begriffe "Widget" verwendet statt "Assets"  
**Betroffene Dateien:**
- Save/Load Dialog Komponente

#### Auto-Bewertung:
| Kriterium | Wert | Score |
|-----------|------|-------|
| Blockiert Phase? | NEIN - Funktion unbeeinträchtigt | 0 |
| Kritischer Pfad? | NEIN - Nur Text | 0 |
| Aufwand > 30min? | NEIN - String Replace | +5 |
| Workaround möglich? | JA - Ignorieren | 0 |
| **TOTAL** | | **5/35** |

#### Empfehlung: 🟢 ENDE (Backlog)
**Entscheidung:** ENDE (Phase 7)
**Begründung:** Minimum Score - Rein kosmetisch

---

## Bug-Statistik

| Kategorie | Anzahl |
|-----------|--------|
| 🔴 SOFORT | 2 |
| 🟡 SPÄTER | 0 |
| 🟢 ENDE | 6 |
| **TOTAL** | **8** |

---

## Bug-Zuweisung zu Phasen

| Phase | Bugs |
|-------|------|
| Phase 1 | BUG-001, BUG-002 |
| Phase 7 | BUG-003, BUG-004, BUG-005, BUG-006, BUG-007, BUG-008 |

---

**Letztes Update:** 2025-11-29

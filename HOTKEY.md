# GameForge Studio - Hotkey Reference

> **Letzte Aktualisierung:** 2025-11-25

---

## 🎮 Logic Graph Panel (Canvas)

| Hotkey | Aktion | Implementierung |
|--------|--------|-----------------|
| `ESC` | Selection aufheben | `useLogicGraphKeyboard.ts` |
| `STRG+A` | Alle Nodes auswählen | `useLogicGraphKeyboard.ts` |
| `STRG+D` | Auswahl duplizieren (Nodes + Groups + Connections) | `useLogicGraphKeyboard.ts` |
| `STRG+G` | Gruppe erstellen (min. 2 Nodes) | `useLogicGraphKeyboard.ts` |
| `STRG+H` | Sichtbarkeit toggle (Hide/Show) | `useLogicGraphKeyboard.ts` |
| `DEL` / `Backspace` | Löschen (Priorität: Connection → Groups → Nodes) | `useLogicGraphKeyboard.ts` |
| `F` | Focus auf Selection (Zoom to Fit) | `useLogicGraphKeyboard.ts` |

### Canvas Selection (Nodes/Groups)
| Hotkey | Aktion | Implementierung |
|--------|--------|-----------------|
| `Shift+LMB` / `STRG+LMB` | Multi-Select toggle | `LogicGraphNodes.tsx`, `LogicGraphGroups.tsx` |

---

## 📁 Layers Panel

| Hotkey | Aktion | Implementierung |
|--------|--------|-----------------|
| `STRG+LMB` | Einzelnes Item zur Auswahl hinzufügen/entfernen (Toggle) | `LayersPanel.tsx` → `handleItemClick()` |
| `Shift+LMB` | Range-Select (alle Items zwischen zuletzt ausgewähltem und aktuellem) | `LayersPanel.tsx` → `handleItemClick()` |
| `LMB` (ohne Modifier) | Einzelauswahl (ersetzt aktuelle Auswahl) | `LayersPanel.tsx` → `handleItemClick()` |

---

## 📝 Dialog Inputs

| Hotkey | Aktion | Implementierung |
|--------|--------|-----------------|
| `STRG+A` | Text auswählen (in Input) | `DialogStyles.ts` → `handleDialogInputKeyDown()` |
| `Enter` | Dialog bestätigen | `DialogStyles.ts` → `handleDialogInputEnter()` |
| `DEL` | Text löschen (verhindert Node-Deletion) | `DialogStyles.ts` → `handleDialogInputKeyDown()` |

---

## 🔢 Number/Unit Inputs

| Hotkey | Aktion | Implementierung |
|--------|--------|-----------------|
| `Shift + Drag` | Fine-Tune (0.1x Sensitivität) | `NumberInput.tsx`, `UnitInput.tsx` |

---

## 📍 Implementierungs-Referenzen

### Services & Hooks

| Datei | Pfad | Beschreibung |
|-------|------|--------------|
| `useLogicGraphKeyboard.ts` | `src/core/ui/logic-graph/hooks/` | Haupt-Keyboard-Handler für Canvas |
| `LayersPanel.tsx` | `src/core/ui/` | Layers Panel mit Multi-Select |
| `LogicGraphNodes.tsx` | `src/core/ui/logic-graph/components/` | Node Click-Handler |
| `LogicGraphGroups.tsx` | `src/core/ui/logic-graph/` | Group Click-Handler |
| `DialogStyles.ts` | `src/core/ui/logic-graph/dialogs/` | Dialog Input-Handler |
| `NumberInput.tsx` | `src/core/ui/inputs/` | Numerische Eingaben |
| `UnitInput.tsx` | `src/core/ui/inputs/` | Einheiten-Eingaben |

---

## 🔮 Geplante Hotkeys (TODO)

| Hotkey | Geplante Aktion | Status |
|--------|-----------------|--------|
| `STRG+Z` | Undo | ❌ Nicht implementiert |
| `STRG+Y` | Redo | ❌ Nicht implementiert |
| `STRG+S` | Speichern | ❌ Nicht implementiert |
| `STRG+C` | Kopieren | ❌ Nicht implementiert |
| `STRG+V` | Einfügen | ❌ Nicht implementiert |
| `STRG+X` | Ausschneiden | ❌ Nicht implementiert |

---

## ⚠️ Bekannte Einschränkungen

1. **Browser-Konflikte:** `STRG+G` wird von Browser-"Find" verwendet → `preventDefault()` aktiv
2. **Input-Focus:** Hotkeys sind deaktiviert wenn ein Input-Feld fokussiert ist (außer spezifische Dialog-Hotkeys)
3. **Multi-Monitor:** Zoom-to-Fit berücksichtigt nur sichtbaren Viewport

---

*Generiert für GameForge Studio v0.5*

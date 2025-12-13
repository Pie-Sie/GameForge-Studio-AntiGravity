# UI Bugs Fix Attempt 2 (2025-11-15)

## Bug 1: Inspector Scrollbalken fehlt 🔧 IN ARBEIT
**Problem:** Inspector Panel hat keinen Scrollbalken bei langen Property-Listen

**Analyse:** 
- TabSystem.tsx → `tabContentInner` hatte `overflow: 'hidden'` ❌
- RightSidebar.tsx → Inspector Content hatte `height: 100%` + `overflowY: auto` (funktioniert nicht mit flex parent!)

**Fix Versuch 2:**
1. TabSystem → `overflow: 'auto'` (damit TabSystem selbst scrollt)
2. RightSidebar → Inspector Content `height` entfernt (natural height, damit TabSystem den Overflow erkennt)

**Dateien geändert:**
- `src/core/ui/TabSystem.tsx` Zeile 152 → `overflow: 'auto'`
- `src/core/ui/RightSidebar.tsx` Zeile 310-320 → height entfernt, overflowY entfernt

## Bug 2: Canvas Bottom-Abstand UI vs Windows Editor 🔧 IN ARBEIT
**Problem:** Windows Editor Canvas - Add Button bei letzter Section NICHT sichtbar (UI Editor ist OK!)

**Analyse:**
- UI Editor (Main View): UIEditorPanel wird direkt gerendert → document ist scrollContainer
- Windows Editor: UIEditorPanel ist in TabSystem → tabContentInner ist scrollContainer
- useDynamicSpacer berechnet unterschiedliche Höhen je nach scrollContainer!

**Root Cause:** useDynamicSpacer funktioniert anders in TabSystem vs. Main View

**NÄCHSTER SCHRITT:** Browser-Test mit Diagnose-Script ausführen!

---

## 📋 MANUELLE TESTS ERFORDERLICH

### Test 1: Inspector Scrollbar
1. Browser öffnen: http://localhost:3000
2. Right Sidebar → Inspector Tab öffnen
3. Widget mit vielen Properties selektieren (z.B. ProgressBar)
4. **ERWARTUNG:** Scrollbar erscheint rechts im Inspector Panel
5. **F12 Console Test:**
   ```javascript
   const inspector = document.querySelector('#DEBUG_INSPECTOR_CONTENT');
   console.log('Inspector scrollHeight:', inspector.scrollHeight);
   console.log('Inspector clientHeight:', inspector.clientHeight);
   console.log('Overflow?', inspector.scrollHeight > inspector.clientHeight);
   ```

### Test 2: Windows Editor Add Button
1. Browser öffnen: http://localhost:3000
2. Main View → "Windows" Tab wählen
3. Neues Window erstellen (+ Button)
4. 3-4 Sections hinzufügen
5. Zum Ende scrollen
6. **ERWARTUNG:** "Add Section" Button am Ende ist SICHTBAR und KLICKBAR
7. **F12 Console Test:** 
   ```javascript
   // Kopiere Inhalt von scripts/diagnose-ui-bugs.js in Console
   ```

### Test 3: Diagnose-Script ausführen
1. Browser F12 Console öffnen
2. Datei öffnen: `scripts/diagnose-ui-bugs.js`
3. Gesamten Inhalt kopieren
4. In Console einfügen und Enter
5. **Output analysieren:**
   - Inspector overflow-y sollte "auto" oder "scroll" sein
   - Windows Canvas Add Button sollte SICHTBAR sein
   - Dynamic Spacer Höhe vergleichen zwischen UI & Windows Editor

---

## 🔍 DIAGNOSE-SCRIPT ERSTELLT

Datei: `scripts/diagnose-ui-bugs.js`
- Analysiert Inspector Scrollbar Setup
- Analysiert Canvas Bottom-Abstand
- Vergleicht UI Editor vs Windows Editor
- Zeigt Add Button Sichtbarkeit

**WICHTIG:** Script manuell in Browser Console ausführen für vollständige Diagnose!

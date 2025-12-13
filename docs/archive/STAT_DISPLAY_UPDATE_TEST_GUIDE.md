# StatDisplay Widget - Test Guide (Update 2024-11-12)

## ✅ Durchgeführte Fixes & Erweiterungen

### 1. Bug: Label-Änderungen werden nicht übernommen
**Problem:** Wenn User das Label löscht, bleibt der alte Wert (aus `statData.statName`) stehen.

**Ursache:** Falsy-Check in Zeile 121: `const displayLabel = label || statData?.statName`  
→ Leerer String `""` wird als falsy behandelt!

**Fix:** Expliziter null/undefined Check:
```typescript
const displayLabel = (label !== undefined && label !== null) 
    ? label 
    : (statData?.statName || 'Stat');
```

**Status:** ✅ FIXED

---

### 2. Feature: `showLabel` Property
**Zweck:** Label-Div komplett ausblenden (kein Platzhalter!)

**Default-Verhalten:**
- **Manual Mode:** `showLabel = true` (zeige Label)
- **Node Mode:** `showLabel = false` (kein Label, nur Wert)

**Implementierung:**
```typescript
const shouldShowLabel = showLabel !== undefined 
    ? showLabel 
    : (nodeMode === 'manual' || !nodeMode);

// Rendering
{shouldShowLabel && displayLabel && (
    <div>{displayLabel}</div>
)}
```

**Status:** ✅ IMPLEMENTED

---

### 3. Feature: Erweiterte Typography (Label + Value getrennt)

**Neue Style-Properties:**

#### VALUE Typography:
- `fontSize` (px) - Value Schriftgröße
- `fontWeight` (normal/bold/600/700/800)
- `fontFamily` (z.B. "Arial", "Courier New")
- `textAlign` (left/center/right)
- `letterSpacing` (z.B. "0.05em", "2px")

#### LABEL Typography:
- `labelFontSize` (px)
- `labelFontWeight` (normal/bold/600/700)
- `labelFontFamily`
- `labelTextAlign` (left/center/right)
- `labelLetterSpacing`

**Status:** ✅ IMPLEMENTED

---

## 🧪 Manuelle Tests

### Test 1: Label Bug Fix (Empty String)
1. **Öffne UI Editor**
2. **Drag Stat Display Widget** in Window
3. **Inspector:** Setze Label = "Health"
4. **Verifiziere:** Label zeigt "Health"
5. **Inspector:** Lösche Label komplett (empty string)
6. **Erwartung:** ❌ VORHER: Label bleibt "Health" / ✅ JETZT: Label leer oder "Stat" (default)

---

### Test 2: `showLabel` Property
**A) Manual Mode (Default: true)**
1. **Inspector:** nodeMode = "manual"
2. **Verifiziere:** `showLabel` ist nicht explizit gesetzt
3. **Erwartung:** ✅ Label ist sichtbar
4. **Inspector:** showLabel = false
5. **Erwartung:** ✅ Label-Div komplett weg (kein Platzhalter!)

**B) Node Mode (Default: false)**
1. **Inspector:** nodeMode = "combined", combinedNodeId = "calc-hp-node"
2. **Verifiziere:** `showLabel` ist nicht explizit gesetzt
3. **Erwartung:** ✅ Label NICHT sichtbar (nur Wert)
4. **Inspector:** showLabel = true
5. **Erwartung:** ✅ Label wieder sichtbar

---

### Test 3: Separate Typography (Label vs Value)
1. **Inspector:** Setze Properties:
   - `fontSize` = 32px (Value groß)
   - `labelFontSize` = 10px (Label klein)
   - `fontWeight` = "bold" (Value fett)
   - `labelFontWeight` = "normal" (Label normal)
   - `textAlign` = "center" (Value zentriert)
   - `labelTextAlign` = "left" (Label links)
2. **Erwartung:**
   - ✅ Value: 32px, bold, centered
   - ✅ Label: 10px, normal, left-aligned

**Advanced:**
3. **Inspector:** Setze:
   - `fontFamily` = "Courier New" (Value)
   - `labelFontFamily` = "Arial" (Label)
   - `letterSpacing` = "0.1em" (Value)
   - `labelLetterSpacing` = "0.05em" (Label)
4. **Erwartung:**
   - ✅ Value: Courier New Font, 0.1em letter-spacing
   - ✅ Label: Arial Font, 0.05em letter-spacing

---

### Test 4: 3-Mode System (Bestehend, sollte weiterhin funktionieren)
**A) Manual Mode**
1. **Inspector:** nodeMode = "manual", currentValue = 75, maxValue = 100
2. **Erwartung:** ✅ Zeigt "75"

**B) Combined Mode**
1. **Inspector:** nodeMode = "combined", combinedNodeId = "calc-hp-node"
2. **Erwartung:** ✅ Subscribes zu `node:value:calc-hp-node`, zeigt empfangenen Wert

**C) Separate Mode**
1. **Inspector:** nodeMode = "separate", currentValueNodeId = "get-current-hp", maxValueNodeId = "get-max-hp"
2. **Erwartung:** ✅ Subscribes zu `get-current-hp`, zeigt current value

---

## 🔍 Debugging

### Problem: Label bleibt stehen trotz Löschung
**Check:**
```javascript
// Browser Console:
console.log('Label Prop:', label);
console.log('Label is undefined:', label === undefined);
console.log('Label is null:', label === null);
console.log('Label is empty string:', label === '');
```

**Erwartung:**
- Gelöscht: `label === ''` (empty string)
- Display: `displayLabel === ''` (nicht mehr statData.statName!)

---

### Problem: `showLabel` funktioniert nicht
**Check:**
```javascript
console.log('showLabel:', showLabel);
console.log('nodeMode:', nodeMode);
console.log('shouldShowLabel:', shouldShowLabel);
```

**Erwartung:**
- Manual + showLabel undefined → `shouldShowLabel = true`
- Node + showLabel undefined → `shouldShowLabel = false`
- Explicit showLabel = false → `shouldShowLabel = false` (egal welcher Mode)

---

## 📊 Verifizierung

### ✅ Erfolgs-Kriterien:
1. Label-Änderungen apply sofort (keine cached statData.statName)
2. `showLabel = false` entfernt Label-Div komplett
3. Label und Value haben SEPARATE Typography-Einstellungen
4. Alle 3 Node-Modi funktionieren weiterhin
5. Keine Console Errors

---

## 🚨 Bekannte Limitierungen

### 1. Multi-Value Table (NICHT IMPLEMENTIERT!)
**User-Anfrage:** "Mehrere Stats gleichzeitig in einer Tabelle anzeigen"  
**Status:** ❌ NOCH NICHT UMGESETZT  
**Grund:** Aktuelles StatDisplay Widget = Single Value  
**Next Step:** Task 4 - Erstelle MultiStatTableWidget oder erweitere StatDisplay mit `stats: Array<{label, nodeId}>`

### 2. DisplayNodeValueWidget nicht in DB
**Problem:** Widget existiert im Code, aber nicht in db-seed.json  
**Status:** ⚠️ User sieht es nicht im UI Editor  
**Fix:** Widget in db-seed.json hinzufügen + seed script ausführen

---

## 📝 Nächste Schritte

1. **User-Test:** Alle Tests oben durchführen, Bugs melden
2. **Multi-Value Table:** Konzept klären (neue Component oder StatDisplay erweitern?)
3. **DisplayNodeValueWidget:** In DB seeden wenn User es braucht
4. **Alle Node-Widgets:** `showLabel` Standard implementieren (ProgressBar, PercentageDisplay, etc.)

---

## 🔗 Relevante Dateien

- `src/core/ui/widgets/StatDisplayWidget.tsx` - Widget Component (FIXED)
- `src/core/services/WidgetManifestService.ts` - Properties + Styles Definition (UPDATED)
- `src/core/data/db-seed.json` - Database Seed (UPDATED)
- `scripts/update-stat-display-seed.ts` - Automation Script
- `scripts/seed-widgets.ts` - Seeding Script (EXECUTED)

---

## ✅ Automated Tasks Completed

1. ✅ `scripts/add-isLocked-attribute.ts` erstellt + ausgeführt
   - **Result:** Attribut `isLocked` (boolean, default=false, Status=available)
2. ✅ `scripts/update-stat-display-seed.ts` erstellt + ausgeführt
   - **Result:** db-seed.json mit 10 neuen Properties aktualisiert
3. ✅ `npx tsx scripts/seed-widgets.ts` ausgeführt
   - **Result:** 14 Widgets erfolgreich geseeded, 0 Fehler

---

## 🎯 Summary

**Fixed:** Label-Bug (falsy check)  
**Added:** showLabel Property (auto default per mode)  
**Extended:** Separate Typography für Label + Value (5 neue Properties pro Type)  
**Verified:** Scripts automatisch ausgeführt, Database aktualisiert  
**Next:** User-Testing + Multi-Value Table Konzept

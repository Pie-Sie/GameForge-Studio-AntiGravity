# MANUEL MODE TEST GUIDE - ProgressBar & PercentageDisplay Widgets

**Session:** 2025-11-12  
**Ziel:** Validierung der visuellen Updates bei Manuel Mode nach useMemo-Fix

---

## ✅ Was wurde gefixt?

### Problem
- **ProgressBarWidget** und **PercentageDisplayWidget** zeigten keine visuellen Updates im Manuel Mode
- `calculatePercentage()` wurde nur einmalig beim ersten Render aufgerufen
- React wusste nicht, dass Re-Rendering nötig ist wenn `currentValue`, `maxValue` oder `minValue` sich ändern

### Lösung
- **useMemo()** Hook implementiert in beiden Widgets
- Dependencies korrekt gesetzt: `[currentVal, maxVal, min, calculationMethod]`
- React rendert jetzt automatisch neu wenn sich State-Werte ändern

### Geänderte Dateien
- `src/core/ui/widgets/ProgressBarWidget.tsx` - Line 1 (import useMemo), Line 133-156 (useMemo percentage)
- `src/core/ui/widgets/PercentageDisplayWidget.tsx` - Line 1 (import useMemo), Line 61-87 (useMemo percentage)

---

## 🧪 TEST 1: ProgressBar Widget - Manuel Mode

### Vorbereitung
1. Anwendung starten: `npm run dev`
2. Im Browser öffnen: http://localhost:5173
3. **UI Editor** Tab öffnen
4. Neues Section erstellen (falls leer)

### Test-Schritte

#### Schritt 1: ProgressBar Widget hinzufügen
1. Library Panel öffnen (linke Sidebar)
2. Kategorie **"Layout"** aufklappen
3. **"Progress Bar"** Widget per Drag & Drop in eine Column ziehen
4. Widget sollte erscheinen mit Standard-Werten (50%)

#### Schritt 2: Inspector Einstellungen prüfen
1. ProgressBar Widget im Canvas anklicken
2. Rechte Sidebar (Inspector) sollte Properties zeigen:
   - **Node Mode**: Manual (Static) ✅ Sollte vorausgewählt sein
   - **Current Value**: 50
   - **Min Value**: 0
   - **Max Value**: 100
   - **Calculation Method**: Percentage (0-100)

#### Schritt 3: VISUELLE VALIDIERUNG - Current Value ändern
**KRITISCHER TEST:** Prozentsatz-Anzeige MUSS sich LIVE aktualisieren!

1. Im Inspector: **Current Value** auf `25` ändern
   - ✅ **ERWARTUNG:** Balken wird schmaler, Text zeigt "25%"
   - ❌ **BUG:** Balken bleibt bei 50%, keine Änderung

2. **Current Value** auf `75` ändern
   - ✅ **ERWARTUNG:** Balken wird breiter, Text zeigt "75%"

3. **Current Value** auf `0` ändern
   - ✅ **ERWARTUNG:** Balken leer (0% Breite), Text zeigt "0%"

4. **Current Value** auf `100` ändern
   - ✅ **ERWARTUNG:** Balken voll (100% Breite), Text zeigt "100%"

#### Schritt 4: Max Value Anpassungen
1. **Max Value** auf `200` ändern, **Current Value** = `100`
   - ✅ **ERWARTUNG:** Balken zeigt 50% (100/200)

2. **Max Value** auf `50` ändern, **Current Value** = `25`
   - ✅ **ERWARTUNG:** Balken zeigt 50% (25/50)

#### Schritt 5: Min Value Anpassungen
1. **Min Value** = `20`, **Current Value** = `60`, **Max Value** = `100`
   - ✅ **ERWARTUNG:** Balken zeigt 50% ((60-20)/(100-20) = 40/80)

2. **Current Value** = `10` (unter Min!)
   - ✅ **ERWARTUNG:** Balken zeigt 0% (Clamping auf Min funktioniert)

#### Schritt 6: Calculation Method wechseln
1. **Calculation Method** auf "Division (*100)" ändern
   - **Current Value** = `50`, **Max Value** = `200`
   - ✅ **ERWARTUNG:** Balken zeigt 25% (50/200*100)

2. **Calculation Method** auf "Ratio (0-1)" ändern
   - ✅ **ERWARTUNG:** Gleiche Berechnung wie Division (25%)

---

## 🧪 TEST 2: PercentageDisplay Widget - Manuel Mode

### Vorbereitung
1. UI Editor geöffnet (aus Test 1)
2. Neue Column oder Section erstellen

### Test-Schritte

#### Schritt 1: PercentageDisplay Widget hinzufügen
1. Library Panel → **"Layout"** Kategorie
2. **"Percentage Display"** Widget drag & drop
3. Widget erscheint mit Text: "50%" (Standard)

#### Schritt 2: Inspector Properties
1. Widget anklicken → Inspector zeigt:
   - **Node Mode**: Manual (Static)
   - **Current Value**: 50
   - **Max Value**: 100
   - **Prefix**: "" (leer)
   - **Suffix**: "%"
   - **Decimal Places**: 0

#### Schritt 3: VISUELLE VALIDIERUNG - Text Updates
**KRITISCHER TEST:** Text MUSS sich SOFORT aktualisieren!

1. **Current Value** auf `25` ändern
   - ✅ **ERWARTUNG:** Text ändert zu "25%"

2. **Current Value** auf `75` ändern
   - ✅ **ERWARTUNG:** Text ändert zu "75%"

3. **Prefix** auf "HP: " ändern
   - ✅ **ERWARTUNG:** Text zeigt "HP: 75%"

4. **Suffix** auf " Health" ändern
   - ✅ **ERWARTUNG:** Text zeigt "HP: 75 Health"

#### Schritt 4: Decimal Places Test
1. **Decimal Places** auf `1` ändern
2. **Current Value** = `66`, **Max Value** = `100`
   - ✅ **ERWARTUNG:** Text zeigt "HP: 66.0 Health"

3. **Current Value** = `33`, **Max Value** = `100`
   - Mit **Calculation Method** = "Percentage"
   - ✅ **ERWARTUNG:** Text zeigt "HP: 33.0 Health"

4. **Decimal Places** auf `2` ändern
5. **Current Value** = `50`, **Max Value** = `150`
   - **Calculation Method** = "Division (*100)"
   - ✅ **ERWARTUNG:** Text zeigt "HP: 33.33 Health" (50/150*100)

#### Schritt 5: Styling Test
1. Inspector → **Styles** → **Typography**
2. **Font Size** auf `24` ändern
   - ✅ **ERWARTUNG:** Text wird größer

3. **Font Weight** auf "bold" ändern
   - ✅ **ERWARTUNG:** Text wird fett

4. **Text Color** auf Rot (#ff0000) ändern
   - ✅ **ERWARTUNG:** Text wird rot

---

## 📊 Erwartete Ergebnisse

### ✅ ERFOLG Kriterien
- [ ] ProgressBar Balken ändert Breite LIVE bei Current Value Änderung
- [ ] ProgressBar Prozentsatz-Text updated SOFORT
- [ ] PercentageDisplay Text updated SOFORT bei Value-Änderung
- [ ] Prefix/Suffix Änderungen zeigen sich LIVE
- [ ] Decimal Places funktionieren korrekt (0, 1, 2)
- [ ] Min/Max Clamping funktioniert (Werte außerhalb Range werden korrigiert)
- [ ] Alle 3 Calculation Methods funktionieren (Percentage, Division, Ratio)

### ❌ FEHLER Indikatoren
- Balken/Text bleibt statisch bei 50% trotz Value-Änderung → **useMemo nicht aktiv**
- Text zeigt alte Werte nach Inspector-Änderung → **React Re-Rendering fehlt**
- Console Error "Cannot read property..." → **Props nicht korrekt gemapped**
- Widget verschwindet nach Value-Änderung → **Styles Bug**

---

## 🐛 Debugging bei Fehlern

### Wenn Widget NICHT updated:

1. **Browser Console öffnen** (F12)
2. Nach Fehlern suchen (rote Meldungen)

3. **React DevTools prüfen** (Falls installiert):
   - ProgressBarWidget Component finden
   - Props prüfen: `currentValue`, `maxValue` sollten sich ändern
   - State prüfen: `currentVal`, `maxVal` sollten mit Props übereinstimmen

4. **EventBus Logger prüfen**:
   - Console sollte zeigen: `🔗 EventBus: ui-widget:update-prop`
   - Payload sollte neue Werte enthalten

5. **useMemo Dependencies Check**:
   - In ProgressBarWidget.tsx Line ~155: Dependencies Array prüfen
   - Muss enthalten: `[currentVal, maxVal, min, calculationMethod]`

### Wenn Balken falsch berechnet wird:

1. **Calculation Method prüfen**: Ist "Percentage" ausgewählt?
   - Percentage: (current - min) / (max - min) * 100
   - Division: (current / max) * 100
   - Ratio: (current / max) * 100

2. **Min/Max Range prüfen**: Min < Current < Max?

3. **Clamping Test**: Current = -10 sollte zu 0% führen (Min = 0)

---

## 🔄 Nach Test: Feedback Format

Bitte berichte Ergebnisse so:

```
✅ TEST 1.3 ERFOLGREICH: Current Value 25 → Balken zeigt 25%
✅ TEST 1.4 ERFOLGREICH: Current Value 75 → Balken zeigt 75%
❌ TEST 2.3 FEHLER: Prefix "HP: " wird nicht angezeigt
✅ TEST 2.4 ERFOLGREICH: Decimal Places funktionieren
```

**Bei Fehlern bitte Screenshot + Console Logs anhängen!**

---

## 📝 Technische Details (für Entwickler)

### useMemo Implementation
```typescript
const percentage = useMemo(() => {
    // Calculation logic...
    return result;
}, [currentVal, maxVal, min, calculationMethod]);
```

### Warum useMemo?
- **Alte Variante:** `const percentage = calculatePercentage()` - Einmalig bei Mount
- **Neue Variante:** `useMemo(() => {...}, [deps])` - Re-berechnet bei Dependency-Änderung
- React triggert Re-Render automatisch wenn useMemo neuen Wert zurückgibt

### Dependencies Explained
- `currentVal` / `runtimeCurrentValue` - Ändert sich bei Inspector Update
- `maxVal` / `runtimeMaxValue` - Ändert sich bei Inspector Update  
- `min` / `minValue` - Ändert sich bei Inspector Update
- `calculationMethod` - Ändert sich bei Dropdown Selection

Alle diese Werte triggern useMemo → Neuberechnung → Re-Render → UI Update!

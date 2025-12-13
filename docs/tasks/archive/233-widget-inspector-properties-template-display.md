# Task: Widget Inspector Properties für Template Display Widget

**ID:** 233
**Ziel:** Inspector-Properties für das Template Display konfigurieren und an Functional-/Visual-Widget binden – gemäß GFS-GUI-001 (Trennung von Logik und Darstellung).

## Verbindliche Guidelines
- Widget Inspector steuert NUR Properties; keine Datenbeschaffung
- VisualWidget konsumiert Props/Context; FunctionalWidget liefert Daten
- Styling-Anpassungen ausschließlich via CSS Modules (Variablen)

## Anforderungen
1. **Template Selector (Dropdown + Search)**
   - Dropdown-Liste aller Live-Templates (Daten aus Context, NICHT fetch im Inspector)
   - Filter/Search im Dropdown
   - Anzeige: Name + Owner
   - Schreibt `selectedTemplateId` in Widget-Properties

2. **Random Mode (Checkbox)**
   - Checkbox „Show Random Template” toggelt `randomMode`
   - Deaktiviert Template Selector bei Aktivierung

3. **Rotation Interval (Sekunden)**
   - Numeric Input (min 3, max 300)
   - Aktiv nur wenn `randomMode === true`
   - Schreibt `rotationInterval`

4. **Auto-Rotation Binding**
   - Die eigentliche Wechsel-Logik liegt im FunctionalWidget (useEffect)
   - Inspector ändert nur Props; kein Timer im Inspector

5. **Integration im Inspector Panel**
   - Section „Template Display Settings”
   - Conditional Rendering (Interval nur bei Random)
   - EventBus/State-Management zur Synchronisierung mit Widget-Instance

## Akzeptanzkriterien
- Inspector führt zu sofort sichtbaren Änderungen im VisualWidget
- Kein Netzwerkaufruf im Inspector
- Properties persistieren korrekt (Speichern/Laden)

## Checkliste der atomaren Schritte
- [ ] **Schritt 1:** `ITemplateDisplayProperties` in `types.ts` definieren/erweitern
- [ ] **Schritt 2:** Selector-UI (Dropdown + Search) implementieren (verbrauch Context)
- [ ] **Schritt 3:** Checkbox „Random Mode” + Disable-Logik
- [ ] **Schritt 4:** Numeric Input „Rotation Interval” (Grenzen + Validierung)
- [ ] **Schritt 5:** Inspector-Section einhängen und State mit Widget verknüpfen (EventBus/Props)
- [ ] **Schritt 6:** Sichttest: Random + Interval ändern und Verhalten prüfen

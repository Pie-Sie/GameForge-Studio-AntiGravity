# Task: Logout Button Widget

**ID:** 234
**Ziel:** Implementierung eines Logout Button Widgets zur Integration in Templates (insbesondere Launcher).

## Verbindliche Guidelines
- Referenz: `docs/development-guidline-widgets.json`
- StandardWidget (PRÄSENTATION):
    - Keine Datenbeschaffung; nutzt `AuthContext`
    - Styling ausschließlich via CSS Modules (`LogoutButton.module.css`)
    - Keine globalen CSS-Klassen

## Anforderungen

1.  **Logout Button Component:**
    *   Einfaches Button-Widget
    *   Click Handler ruft Auth.logout() auf
    *   Redirect zu Login-Seite nach Logout
    *   Visuelles Feedback beim Click (Loading State)

2.  **Widget Manifest Integration:**
    *   Kategorie: "System Widgets" oder "User Interface"
    *   Widget-Typ: "logout-button"
    *   Icon: 🚪 oder ähnliches Logout-Symbol
    *   Beschreibung: "Logout button for user authentication"

3.  **Styling & Customization (CSS Modules):**
    *   CSS-Datei: `LogoutButton.module.css`
    *   CSS-Variablen für:
        - Button Farben (Background, Hover, Active)
        - Text Farbe und Schriftgröße
        - Padding und Border Radius
        - Icon Größe und Position
    *   Inspector-Properties für visuelle Anpassung

4.  **Inspector Properties:**
    *   Button Text (Default: "Logout")
    *   Show Icon (Checkbox)
    *   Button Style (Dropdown: Primary, Secondary, Danger)
    *   Size (Dropdown: Small, Medium, Large)

5.  **Auth Integration:**
    *   Import und Verwendung von AuthContext
    *   Error Handling bei Logout-Fehlern
    *   Optional: Confirmation Dialog vor Logout

## Akzeptanzkriterien
- Button nutzt `AuthContext` und triggert Logout ohne Seiteneffekte
- Styling via CSS Modules, keine Inline-Styles außer minimalen dynamischen Werten
- Manifest-Eintrag vorhanden (Kategorie/Typ)

## Checkliste der atomaren Schritte

- [ ] **Schritt 1:** Widget Component - LogoutButton.tsx erstellen mit Auth Integration
- [ ] **Schritt 2:** Auth.logout() Integration - Logout-Logik mit Error Handling
- [ ] **Schritt 3:** CSS Module - `LogoutButton.module.css` mit Variablen erstellen
- [ ] **Schritt 4:** Inspector Properties - ILogoutButtonProps Interface definieren
- [ ] **Schritt 5:** Inspector Integration - Property Section zu WidgetInspector hinzufügen
- [ ] **Schritt 6:** Widget Manifest Update - Eintrag in ui-widget-manifest.json
- [ ] **Schritt 7:** Optional: Confirmation Dialog - "Are you sure?" Modal vor Logout

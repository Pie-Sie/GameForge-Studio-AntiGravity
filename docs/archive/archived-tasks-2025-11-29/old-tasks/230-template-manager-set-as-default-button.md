# Task: Template Manager - "Set as Default" Button

**ID:** 230
**Ziel:** Implementierung des "Set as Default" Buttons im Template Manager, um einen Launcher als Standard-Template für neue User zu definieren.

## Anforderungen

1.  **"Set as Default" Button:**
    *   Neuer Button in der TemplateManager-Tabelle neben den bestehenden Actions
    *   Nur für Templates mit `isLive: true` verfügbar
    *   Visuelles Feedback wenn ein Template bereits als Default markiert ist
    *   Nur ein Template kann gleichzeitig als Default Launcher gesetzt sein

2.  **Project Schema Extension:**
    *   Neues Flag `isDefaultLauncher: boolean` zum Project Interface hinzufügen
    *   Beim Setzen eines neuen Default Launchers muss das alte automatisch deaktiviert werden

3.  **Auto-Zuweisung an neue User:**
    *   Bei User-Registrierung wird der Default Launcher automatisch zu `defaultTemplates` hinzugefügt
    *   Nur wenn ein Default Launcher definiert ist
    *   User sieht beim ersten Login direkt den Launcher

4.  **API Integration:**
    *   Neuer Endpoint `PATCH /projects/:id/set-default-launcher`
    *   Validierung: Nur SuperAdmins dürfen Default Launcher setzen
    *   Transaktionale Update-Logik (altes Flag entfernen, neues setzen)

## Checkliste der atomaren Schritte

- [ ] **Schritt 1:** Project Schema erweitern - `isDefaultLauncher` Flag zu types.ts hinzufügen
- [ ] **Schritt 2:** TemplateManager UI erweitern - "Set as Default" Button implementieren mit Icon
- [ ] **Schritt 3:** API Client erweitern - `setDefaultLauncher(projectId)` Methode in projectApiClient.ts
- [ ] **Schritt 4:** Backend Logic - Endpoint implementieren mit Validierung und transaktionaler Logik
- [ ] **Schritt 5:** User Registration Hook - Auto-Zuweisung bei neuen Usern implementieren
- [ ] **Schritt 6:** Visual Feedback - Default Launcher in Tabelle hervorheben (z.B. mit Icon oder Badge)

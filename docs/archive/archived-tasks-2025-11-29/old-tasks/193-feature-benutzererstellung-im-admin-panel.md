# Task: Benutzererstellung und Rollenzuweisung im Admin Panel

**ID:** 193
**Ziel:** Erweiterung des Admin-Panels um die Funktionalität, neue Benutzer manuell zu erstellen und ihnen Rollen zuzuweisen.

## Anforderungen

1.  **"Add User"-Button:** Ein neuer Button im `UserManagementPanel` soll einen Dialog oder ein Formular zum Erstellen eines neuen Benutzers öffnen.
2.  **Erstellungs-Formular:** Das Formular soll Felder für E-Mail, Passwort und eine Multi-Select-Box zur Auswahl der Rollen enthalten.
3.  **API-Integration:** Das Formular soll den `DataService` verwenden, um einen neuen Benutzer in der `users`-Sammlung zu erstellen.
4.  **UI-Update:** Nach erfolgreicher Erstellung soll die Benutzerliste im `UserManagementPanel` automatisch aktualisiert werden.
5.  **Rollen-Auswahl:** Die Multi-Select-Box soll die verfügbaren Rollen dynamisch aus der `roles`-Sammlung laden.

## Checkliste der atomaren Schritte

- [ ] **Schritt 1:** Implementierung der UI für das Erstellungsformular (z.B. in einem Modal).
- [ ] **Schritt 2:** Implementierung der Logik zum Laden der Rollen und zum Speichern des neuen Benutzers über den `DataService`.

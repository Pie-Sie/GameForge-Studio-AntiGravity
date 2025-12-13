# Task: Vollständige Rollen- und Berechtigungsverwaltung im Admin Panel

**ID:** 194
**Ziel:** Erweiterung des `RoleManagementPanel`, um nicht nur Rollen zu erstellen, sondern auch Berechtigungen zu verwalten und diese den Rollen zuzuweisen.

## Anforderungen

1.  **"Add Role"-Button:** Der Button zum Erstellen von Rollen soll beibehalten werden.
2.  **Rollen-Detailansicht:** Ein Klick auf eine Rolle in der Liste soll eine Detailansicht oder ein Bearbeitungsformular öffnen.
3.  **Berechtigungs-Zuweisung:** In der Detailansicht soll eine Liste aller verfügbaren Berechtigungen (Permissions) angezeigt werden (z.B. als Checkboxen). Der Administrator soll auswählen können, welche Berechtigungen die Rolle haben soll.
4.  **API-Integration:** Das Speichern der Änderungen soll den `DataService` nutzen, um das `permissions`-Array der entsprechenden Rolle in der `roles`-Sammlung zu aktualisieren.
5.  **Berechtigungs-Quelle:** Die Liste der verfügbaren Berechtigungen soll aus einer (ggf. hartcodierten oder über den `DataService` geladenen) Quelle stammen.

## Checkliste der atomaren Schritte

- [ ] **Schritt 1:** Überarbeitung des `RoleManagementPanel`, um eine klickbare Liste von Rollen anzuzeigen, die eine Detailansicht öffnet.
- [ ] **Schritt 2:** Implementierung der Detailansicht mit der Checkbox-Liste für Berechtigungen und der Speicherlogik über den `DataService`.

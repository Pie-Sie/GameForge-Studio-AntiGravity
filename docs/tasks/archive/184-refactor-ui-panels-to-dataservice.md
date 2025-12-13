# Task: Refaktorierung: UI-Panels auf `DataService` umstellen

**ID:** 184
**Ziel:** Anpassung aller UI-Komponenten, die bisher Daten aus statischen JSON-Dateien oder den alten simulierten Services geladen haben, sodass sie stattdessen den neuen zentralen `DataService` verwenden.

## Anforderungen

1.  **`LibraryPanel.tsx`:** Die `useEffect`-Hook zum Laden der Manifeste (`template-manifest.json`, `ui-widget-manifest.json`) muss entfernt werden. Stattdessen sollen die Daten über den `DataService` von der Mock-API geladen werden (z.B. `dataService.getAll('widgets')`). Hierfür müssen die Manifest-Inhalte in die `db.json` migriert werden.
2.  **`TaskManagementPanel.tsx`:** Diese Komponente verwendet derzeit den alten, client-seitigen `TasksService`. Alle Aufrufe (`getAllTasks`, `createTask`, `deleteTask`) müssen auf die entsprechenden Methoden im neuen, zentralen `DataService` umgestellt werden.
3.  **Weitere Panels:** Alle anderen Panels, die Daten laden (z.B. `UserManagementPanel`, `RoleManagementPanel`), müssen ebenfalls auf den `DataService` umgestellt werden.

## Checkliste der atomaren Schritte

- [ ] **Schritt 1:** Migriere die Inhalte von `ui-widget-manifest.json` und `template-manifest.json` in die `db.json` als `widgets` und `entityTemplates`-Arrays.
- [ ] **Schritt 2:** Refaktoriere `LibraryPanel.tsx`, um die Daten über `dataService.getAll('widgets')` und `dataService.getAll('entityTemplates')` zu laden.
- [ ] **Schritt 3:** Refaktoriere `TaskManagementPanel.tsx`, um den `DataService` anstelle des alten `TasksService` zu verwenden.
- [ ] **Schritt 4:** Refaktoriere die übrigen Admin-Panels, um den `DataService` zu verwenden.
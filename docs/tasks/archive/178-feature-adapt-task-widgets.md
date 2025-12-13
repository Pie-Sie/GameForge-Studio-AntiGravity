# Task: Task-Widgets anpassen und Asset-Zuordnung

**ID:** 178.2
**Ziel:** Anpassung der `TaskListWidget`- und `CreateTaskFormWidget`-Komponenten für die Verwendung im Window-Editor und deren korrekte Zuordnung zum "Selforganisation"-Asset.

## Anforderungen

1.  **Asset-Zuordnung:** Die beiden Widgets (`task-list` und `create-task-form`) müssen im `ui-widget-manifest.json` dem Asset "Selforganisation" zugeordnet werden.
2.  **Editor-Einschränkung:** Es muss eine Logik implementiert werden, die verhindert, dass Asset-spezifische Widgets (wie diese beiden) im allgemeinen `UIEditorPanel` platziert werden können. Ihre Verwendung soll auf den `WindowEditorPanel` beschränkt sein.
3.  **Zukünftige Architektur-Notiz:** Die Anforderung, dass nur ein Asset gleichzeitig bearbeitet werden kann und dass Node-Attribute pro Asset gelten, wird zur Kenntnis genommen und für die zukünftige Implementierung eines dedizierten Asset-Management-Systems vorgemerkt.

## Checkliste der atomaren Schritte

- [ ] **Schritt 1:** Bearbeite die `src/core/assets/ui-widget-manifest.json` und füge den Widgets 'task-list' und 'create-task-form' die Eigenschaft `"asset": "Selforganisation"` hinzu.
- [ ] **Schritt 2:** Implementiere eine Logik im `UIEditorPanel` (`handleWidgetDrop`), die prüft, ob ein Widget eine `asset`-Eigenschaft hat, und dessen Platzierung verhindert, wenn man sich nicht im `WindowEditorPanel` befindet.

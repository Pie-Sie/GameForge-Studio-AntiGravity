# Task: Wiederherstellung der Toolbar-Funktionalität

**ID:** 214
**Ziel:** Die Buttons in der Haupt-Toolbar (Logout, Save, Load etc.) sollen wieder funktionsfähig gemacht werden.

## Anforderungen

1.  **`index.tsx` anpassen:** Die Komponente `MainApplication` muss überarbeitet werden.
2.  **Handler implementieren:** Es müssen `useCallback`-Hooks für die Aktionen `onSave`, `onLoad`, `onLogout`, `onUndo`, `onRedo` etc. implementiert werden.
3.  **Props durchreichen:** Die implementierten Handler müssen als Props an die `<Toolbar />`-Komponente übergeben werden.
4.  **Logout-Funktion:** Der `onLogout`-Handler muss die `logout`-Funktion aus dem `useAuth`-Hook aufrufen.
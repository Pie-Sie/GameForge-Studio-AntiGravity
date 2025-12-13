### Test 6.4: RMB Disconnect Setting

**Schritte:**
1. Öffne den Logic Graph Editor.
2. In der Toolbar: finde die Checkbox „RMB Disconnect“.
3. Deaktiviere die Checkbox.
4. Rechtsklick auf eine Verbindungslinie.
5. Aktiviere die Checkbox wieder.
6. Rechtsklick erneut auf eine Verbindungslinie.

**Erwartetes Ergebnis:**
- [ ] Schritt 3-4: Kein GameForge-Kontextmenü erscheint; Verbindung kann nicht per RMB getrennt werden ✅/❌
- [ ] Schritt 5-6: Kontextmenü erscheint (🔌 Disconnect sichtbar) ✅/❌

**Falls Kontextmenü trotz Deaktivierung erscheint:**
1. Prüfe localStorage Schlüssel `settings:connection-rmb-enabled` (sollte `false` sein), aktualisiere via Toggle erneut.
2. Prüfe, ob die Verbindungslinie `rmbEnabled={false}` erhält (Komponente `ConnectionLine`).

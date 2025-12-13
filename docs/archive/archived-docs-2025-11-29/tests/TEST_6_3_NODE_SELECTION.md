### Test 6.3: Node auswählen und löschen

**Schritte:**
1. Öffne den Logic Graph Editor (Canvas mit mindestens zwei Nodes sichtbar).
2. Klicke auf einen Node (Header oder Body, NICHT auf Ports).
3. Drücke `ESC`.
4. Klicke erneut auf denselben Node.
5. Klicke in eine freie Canvas-Fläche.
6. Klicke erneut auf denselben Node.
7. Drücke `Entf` (oder `Backspace`).
8. Wiederhole für zweiten Node: Klick → Rechtsklick → "Delete Node" wählen.

**Erwartetes Ergebnis:**
- [ ] Nach Schritt 2: Node erhält blauen Border (strokeWidth 3px, Farbe #4da3ff) ✅/❌
- [ ] Nach Schritt 3 (ESC): Border verschwindet, Node ist deselektiert ✅/❌
- [ ] Nach Schritt 5 (Canvas-Klick): Border verschwindet, Node ist deselektiert ✅/❌
- [ ] Nach Schritt 7 (Delete): Node wird entfernt, alle verbundenen Connections ebenfalls gelöscht ✅/❌
- [ ] Nach Schritt 8 (RMB Delete): Node wird entfernt inkl. Connections ✅/❌
- [ ] Node-Counter und Connection-Counter werden nach Deletion aktualisiert ✅/❌

**Falls keine Hervorhebung erscheint:**
1. Stelle sicher, dass du auf den Node-Body klickst, NICHT auf einen Port (Ports starten Connection-Drag).
2. Prüfe Browser Console auf Fehler beim Rendern der `Node`-Komponente.

**Falls Löschen nicht funktioniert:**
1. **Keyboard Delete:** Stelle sicher, dass der Browser-Tab fokussiert ist (Fenster aktiv).
2. **Context Menu Delete:** Rechtsklick muss genau auf Node-Body sein, nicht auf freier Fläche.
3. **Connections:** Prüfe ob alle Connections zum gelöschten Node ebenfalls entfernt wurden (via `graph.removeNode()` Cascading-Delete).

**Falls Node-Drag nach Klick nicht mehr funktioniert:**
1. Das ist KEIN Bug: onClick stoppt Propagation für Selection. Node-Drag funktioniert weiterhin via MouseDown auf Header.

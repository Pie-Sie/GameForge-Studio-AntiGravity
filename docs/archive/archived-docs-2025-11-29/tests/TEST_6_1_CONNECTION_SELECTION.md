### Test 6.1: Verbindung auswählen und löschen

**Schritte:**
1. Öffne den Logic Graph Editor in der App (Canvas sichtbar, mindestens zwei Nodes mit einer Connection vorhanden).
2. Klicke auf eine Verbindungslinie zwischen zwei Nodes.
3. Drücke `ESC`, um die Auswahl aufzuheben.
4. Klicke erneut auf dieselbe Verbindungslinie.
5. Klicke in eine freie Fläche des Canvas (kein Node, keine Linie).
6. Klicke erneut auf dieselbe Verbindungslinie.
7. Drücke die `Entf`-Taste (alternativ `Backspace`).

**Erwartetes Ergebnis:**
- [ ] Nach Schritt 2: Die Verbindung wird visuell hervorgehoben (blauer Strich, größere Linienbreite) ✅/❌
- [ ] Nach Schritt 3: Die Hervorhebung verschwindet (keine Auswahl) ✅/❌
- [ ] Nach Schritt 5: Die Hervorhebung verschwindet (keine Auswahl) ✅/❌
- [ ] Nach Schritt 7: Die ausgewählte Verbindung ist entfernt; die Anzahl der Verbindungen wird aktualisiert ✅/❌

**Falls keine Hervorhebung erscheint:**
1. Prüfe, ob der Klick wirklich die Linie trifft (breiter unsichtbarer Klickbereich ist aktiv). Zoome ggf. näher heran.
2. Öffne die Browser-Konsole und prüfe auf Fehler beim Rendern der `ConnectionLine`-Komponente.

**Falls Löschen per Taste nicht funktioniert:**
1. Stelle sicher, dass der Browser-Tab aktiv ist (Fenster fokussiert), dann `Entf`/`Backspace` erneut drücken.
2. Prüfe Console Errors auf Events (Keyboard Listener) im `LogicGraphPanel`.

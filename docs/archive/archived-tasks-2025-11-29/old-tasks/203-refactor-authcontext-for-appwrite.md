# Task: Refaktorierung des `AuthContext` zur Verwendung der Appwrite Authentifizierung

**ID:** 203
**Ziel:** Umstellung der Authentifizierungslogik in `AuthContext.tsx` von der simulierten, `DataService`-basierten Methode auf das offizielle Authentifizierungssystem von Appwrite.

## Anforderungen

1.  **SDK-Integration:** Der `AuthContext` muss das `appwrite` (Web SDK) importieren und einen `Account`-Client initialisieren.
2.  **Session-Prüfung bei App-Start:** In einem `useEffect`-Hook beim ersten Laden der `AuthProvider` muss `account.get()` aufgerufen werden.
    *   Bei Erfolg wird der Benutzerzustand (`user`) mit den Daten aus der Antwort gefüllt.
    *   Bei einem Fehler (keine aktive Session) wird sichergestellt, dass der Benutzerzustand `null` ist.
3.  **Login-Funktion Refaktorierung:** Die `login`-Funktion muss umgeschrieben werden. Anstatt den `DataService` abzufragen, soll sie `account.createEmailPasswordSession(email, password)` aufrufen. Nach erfolgreichem Login muss `account.get()` aufgerufen werden, um die vollständigen Benutzerdaten zu laden und im State zu setzen.
4.  **Logout-Funktion Refaktorierung:** Die `logout`-Funktion muss `account.deleteSession('current')` aufrufen, um die aktive Session zu beenden.
5.  **Entfernung von altem Code:** Die Logik, die JWTs manuell im `localStorage` speichert und parst, muss entfernt werden, da das Appwrite SDK das Session-Management automatisch übernimmt.

## Checkliste der atomaren Schritte

- [ ] **Schritt 1:** Initialisierung des Appwrite Account SDK Clients im `AuthContext.tsx`.
- [ ] **Schritt 2:** Implementierung der `useEffect`-Hook zur Überprüfung der aktiven Session mit `account.get()` bei App-Start.
- [ ] **Schritt 3:** Refaktorierung der `login`-Funktion zur Verwendung von `account.createEmailPasswordSession`.
- [ ] **Schritt 4:** Refaktorierung der `logout`-Funktion zur Verwendung von `account.deleteSession`.
- [ ] **Schritt 5:** Bereinigung des Codes von der manuellen `localStorage`-Token-Verwaltung.
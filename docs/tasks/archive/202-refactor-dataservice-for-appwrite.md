# Task: Refaktorierung des `DataService` zur Verwendung des Appwrite SDKs

**ID:** 202
**Ziel:** Vollständige Umstellung des `dataService.ts` von der `LocalStorage`-Simulation auf echte API-Aufrufe an eine Appwrite-Datenbank über das Appwrite Web SDK.

## Anforderungen

1.  **SDK-Integration:** Der `DataService` muss das `appwrite` (Web SDK) importieren und einen `Client`- sowie einen `Databases`-Client initialisieren. Die Konfiguration (`endpoint`, `projectId`) muss aus Umgebungsvariablen geladen werden.
2.  **Datenbank- und Collection-IDs:** Der Service benötigt Konstanten für die zu verwendende Datenbank-ID (z.B. "GameForgeDB") und die verschiedenen Collection-IDs.
3.  **CRUD-Methoden-Refaktorierung:** Alle bestehenden generischen CRUD-Methoden müssen umgeschrieben werden:
    *   `getAll<T>` wird zu `databases.listDocuments(dbId, collectionId)`.
    *   `getById<T>` wird zu `databases.getDocument(dbId, collectionId, id)`.
    *   `create<T>` wird zu `databases.createDocument(dbId, collectionId, documentId, data)`. `documentId` sollte `ID.unique()` sein.
    *   `update<T>` wird zu `databases.updateDocument(dbId, collectionId, id, data)`.
    *   `delete` wird zu `databases.deleteDocument(dbId, collectionId, id)`.
4.  **Query-Funktionalität:** Die `find`-Methode muss umgeschrieben werden, um die `Query`-Klasse von Appwrite zu verwenden, z.B. `databases.listDocuments(dbId, collectionId, [Query.equal('userId', 123)])`.
5.  **Fehlerbehandlung:** Die Fehlerbehandlung muss an die von Appwrite geworfenen `AppwriteException`-Objekte angepasst werden.
6.  **Entfernung von altem Code:** Die `initialize`-Methode, die `db-seed.json` lädt, sowie alle direkten `LocalStorage`-Zugriffe werden entfernt.

## Checkliste der atomaren Schritte

- [ ] **Schritt 1:** Initialisierung des Appwrite Web SDK Clients im `dataService.ts`.
- [ ] **Schritt 2:** Refaktorierung der `getAll`-Methode.
- [ ] **Schritt 3:** Refaktorierung der `getById`-Methode.
- [ ] **Schritt 4:** Refaktorierung der `create`-Methode.
- [ ] **Schritt 5:** Refaktorierung der `update`-Methode.
- [ ] **Schritt 6:** Refaktorierung der `delete`-Methode.
- [ ] **Schritt 7:** Refaktorierung der `find`-Methode zur Verwendung von `Query`.
# Task 230: Validierungsschritte für "Set as Default Launcher"

Dieses Dokument enthält alle Schritte zur manuellen Validierung der Implementierung von Task 230.

## Voraussetzungen

- Appwrite-Datenbank läuft (lokal oder Cloud)
- Node.js und npm installiert
- `.env`-Datei mit korrekten Appwrite-Zugangsdaten konfiguriert

---

## 1. Backend-API Validierung

### 1.1 API-Server starten

```powershell
npm run api
```

**Erwartetes Ergebnis:**
```
✓ Server running on http://localhost:3002
✓ Project routes registered: ...
```

### 1.2 Health-Check testen

```powershell
curl http://localhost:3002/health
```

**Erwartetes Ergebnis:**
```json
{
  "status": "ok",
  "timestamp": "2025-01-XX...",
  "database": "gameforge-db",
  "environment": "development"
}
```

---

... (truncated for brevity)

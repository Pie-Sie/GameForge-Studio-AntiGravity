# Appwrite Collection Schema: ASSET_REGISTRY

**Collection Name:** `ASSET_REGISTRY`  
**Purpose:** Speichert aktuelle Asset Registry für externe Duplicate Detection  
**Update:** Auto-Sync via EventBus (`asset:registered`, `asset:updated`, `asset:deleted`)

---

## 📋 Attributes

| Attribute | Type | Size | Required | Default | Description |
|-----------|------|------|----------|---------|-------------|
| `assetId` | string | 128 | ✅ Yes | - | Unique asset identifier (e.g., "button", "calculate-stat") |
| `name` | string | 256 | ✅ Yes | - | Display name (e.g., "Button", "CalculateStatNode") |
| `description` | string | 2048 | ✅ Yes | - | Detailed description (für Semantic Search) |
| `category` | string | 64 | ✅ Yes | - | Category (e.g., "widgets", "stats", "gameplay") |
| `type` | string | 32 | ✅ Yes | - | Asset type: "widget", "node", or "function" |
| `metadata` | string | 4096 | ❌ No | `{}` | JSON string with version, author, tags, properties |
| `lastUpdated` | datetime | - | ✅ Yes | now() | Timestamp of last update |

---

## 🔑 Indexes

### Primary Index
- **Type:** Unique
- **Attribute:** `assetId`
- **Purpose:** Verhindert Duplikate, schnelle Lookups

### Secondary Indexes
- **Index 1:** `type` (für Filterung: nur Widgets, nur Nodes, etc.)
- **Index 2:** `category` (für Category-basierte Suche)
- **Index 3:** `lastUpdated` (für Sortierung nach Update-Zeit)

---

## 🔐 Permissions

### Read Permissions
- ✅ **Role: Any** - Jeder kann Registry lesen (für externe Systeme)
- ✅ **Role: Guest** - Auch nicht-authentifizierte User

### Write Permissions
- ✅ **Role: SUPERADMIN** - Nur SUPERADMIN kann Registry schreiben
- ❌ **Role: User** - Keine Write-Rechte für normale User

---

## 📊 Document Structure Example

```json
{
    "$id": "unique_document_id",
    "$collectionId": "ASSET_REGISTRY",
    "$databaseId": "gameforge_studio",
    "$createdAt": "2025-11-14T12:34:56.789Z",
    "$updatedAt": "2025-11-14T12:34:56.789Z",
    "$permissions": [],
    "assetId": "button",
    "name": "Button",
    "description": "Generic customizable button widget with image/CSS styling and target support (Node/Window/Popup).",
    "category": "widgets",
    "type": "widget",
    "metadata": "{\"version\":\"1.0.0\",\"author\":\"GameForge Studio\",\"tags\":[\"button\",\"ui\",\"input\"],\"properties\":[\"label\",\"imageUrl\",\"targetType\",\"targetId\"]}",
    "lastUpdated": "2025-11-14T12:34:56.789Z"
}
```

---

## 🔄 Auto-Sync Workflow

```
┌─────────────────────────────────────────────────────────────┐
│ EVENT TRIGGER (EventBus)                                    │
│                                                             │
│ Developer registriert neues Widget:                        │
│   EventBus.publish('asset:registered', { id: 'tooltip' }) │
│                                                             │
│         ↓                                                   │
│                                                             │
│ AssetRegistryService.setupAutoSync():                      │
│   - invalidateCache()                                      │
│   - getRegistry() (fresh data)                             │
│   - syncToDatabase()                                       │
│                                                             │
│         ↓                                                   │
│                                                             │
│ Appwrite Database:                                         │
│   - Query: WHERE assetId = 'tooltip'                       │
│   - IF exists: UPDATE document                             │
│   - IF not exists: CREATE document                         │
│                                                             │
│         ↓                                                   │
│                                                             │
│ EventBus.publish('asset-registry:synced', { stats })       │
│   - Externe Systeme können subscriben                      │
│   - UI kann Notification anzeigen                          │
└─────────────────────────────────────────────────────────────┘
```

---

## 🛠️ Manual Sync (SUPERADMIN UI)

### Button Location
**Admin Panel → Asset Management → "Registry aktualisieren"**

### Button Action
```typescript
async function handleManualSync() {
    try {
        setLoading(true);
        
        // Run sync script
        const result = await AssetRegistryService.getInstance().syncToDatabase();
        
        if (result.success) {
            showNotification({
                type: 'success',
                message: `Registry synchronized: ${result.stats.total} assets`,
                duration: 5000
            });
        } else {
            showNotification({
                type: 'error',
                message: result.message,
                duration: 10000
            });
        }
    } catch (error) {
        showNotification({
            type: 'error',
            message: 'Sync failed: ' + error.message,
            duration: 10000
        });
    } finally {
        setLoading(false);
    }
}
```

---

## 🔍 External System Query Examples

### JavaScript/TypeScript (Appwrite SDK)

```typescript
import { Client, Databases, Query } from 'appwrite';

const client = new Client()
    .setEndpoint('https://gameforge.example.com/v1')
    .setProject('gameforge-studio');

const databases = new Databases(client);

// Get all widgets
async function getAllWidgets() {
    const response = await databases.listDocuments(
        'gameforge_studio',
        'ASSET_REGISTRY',
        [Query.equal('type', 'widget')]
    );
    
    return response.documents.map(doc => ({
        id: doc.assetId,
        name: doc.name,
        description: doc.description,
        category: doc.category,
        metadata: JSON.parse(doc.metadata)
    }));
}

// Search by description (full-text search)
async function searchAssets(searchTerm: string) {
    const response = await databases.listDocuments(
        'gameforge_studio',
        'ASSET_REGISTRY',
        [Query.search('description', searchTerm)]
    );
    
    return response.documents;
}

// Get single asset
async function getAssetById(assetId: string) {
    const response = await databases.listDocuments(
        'gameforge_studio',
        'ASSET_REGISTRY',
        [Query.equal('assetId', assetId)]
    );
    
    return response.documents[0] || null;
}
```

---

## 📚 Migration Script

```bash
# Create collection
npx tsx scripts/create-asset-registry-collection.ts

# Initial sync
npx tsx scripts/sync-asset-registry-to-db.ts

# Force overwrite (bei Schema-Änderungen)
npx tsx scripts/sync-asset-registry-to-db.ts --force
```

---

## 🐛 Troubleshooting

**Problem:** Sync schlägt fehl mit "Collection not found"
- **Lösung:** Collection ASSET_REGISTRY manuell in Appwrite Console erstellen oder Migration Script ausführen

**Problem:** Alte Daten in Database
- **Lösung:** `npx tsx scripts/sync-asset-registry-to-db.ts --force`

**Problem:** Asset nicht in Database obwohl registriert
- **Lösung:** EventBus Event `asset:registered` manuell publishen oder Manual Sync triggern

---

## ✅ Vorteile Database-Sync vs API

| Feature | Database Sync | REST API |
|---------|--------------|----------|
| **Performance** | ✅ Direkt aus DB (< 10ms) | ❌ HTTP Request (50-100ms) |
| **Skalierbarkeit** | ✅ Appwrite Query Engine | ❌ App muss HTTP Server hosten |
| **Offline Access** | ✅ Database Export möglich | ❌ App muss laufen |
| **Security** | ✅ Appwrite Permissions | ❌ Custom Auth Layer |
| **Real-time** | ✅ Appwrite Realtime Subscribe | ❌ Polling nötig |
| **Caching** | ✅ Appwrite Cache | ❌ Custom Cache Layer |

---

## 🔄 Future Enhancements

- **Full-Text Search:** Appwrite Full-Text Search für bessere Semantic Matching
- **Realtime Updates:** External Systems subscriben zu Collection Changes
- **Versioning:** `version` Attribute für Asset-Versionierung
- **Deprecation:** `deprecated: boolean` Flag für veraltete Assets
- **Dependencies:** `dependencies: string[]` Array für Asset-Abhängigkeiten

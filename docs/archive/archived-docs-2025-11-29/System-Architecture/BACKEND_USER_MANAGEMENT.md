````markdown
# Backend-Service für User-Management

## Übersicht
Das Client SDK (appwrite) kann keine Admin-Operationen durchführen. Für vollständiges User-Management wird ein Backend-Service benötigt.

## Erforderliche Funktionen

### 1. User-Management API

#### Benutzer auflisten
```typescript
// Backend Endpoint: GET /api/users
// Optional: Nur User mit aktiven Modulen anzeigen
import { Users, Databases, Query } from 'node-appwrite';

async function listUsersWithActiveModules() {
    const users = new Users(client);
    const databases = new Databases(client);
    
    // Alle Benutzer abrufen
    const allUsers = await users.list();
    
    // Aktive Module abrufen
    const activeModules = await databases.listDocuments(
        GAMEFORGE_DB_ID,
        'MODULES',
        [Query.equal('isActive', true)]
    );
    const activeModuleIds = activeModules.documents.map(m => m.$id);
    
    // User-Asset-Zuweisungen abrufen
    const assignments = await databases.listDocuments(
        GAMEFORGE_DB_ID,
        'USER_ASSET_ASSIGNMENTS'
    );
    
    // Filtern: Nur User die mindestens ein aktives Modul zugewiesen haben
    const filteredUsers = allUsers.users.filter(user => {
        const userAssignment = assignments.documents.find(a => a.userId === user.$id);
        if (!userAssignment) return false;
        
        // Hat der User ein aktives Modul?
        const hasActiveModule = userAssignment.assetIds.some(assetId => 
            activeModuleIds.includes(assetId)
        );
        return hasActiveModule;
    });
    
    return filteredUsers;
}
```

#### Benutzer erstellen
```typescript
// Backend Endpoint: POST /api/users
async function createUser(email: string, password: string, name: string) {
    const users = new Users(client);
    const user = await users.create(
        ID.unique(),
        email,
        undefined, // phone
        password,
        name
    );
    return user;
}
```

#### Labels/Rollen aktualisieren
```typescript
// Backend Endpoint: PATCH /api/users/:userId/labels
async function updateUserLabels(userId: string, labels: string[]) {
    const users = new Users(client);
    const user = await users.updateLabels(userId, labels);
    return user;
}
```

#### Benutzer löschen
```typescript
// Backend Endpoint: DELETE /api/users/:userId
async function deleteUser(userId: string) {
    const users = new Users(client);
    await users.delete(userId);
}
```

### 2. Asset-Zuweisungen

#### User-Asset-Mapping Collection erstellen
```typescript
// Collection: USER_ASSET_ASSIGNMENTS
interface UserAssetAssignment {
    userId: string;      // Appwrite Auth User ID
    assetIds: string[];  // Array von Module IDs
    createdAt: string;
    updatedAt: string;
}
```

#### Assets einem User zuweisen
```typescript
// Backend Endpoint: PUT /api/users/:userId/assets
async function assignAssetsToUser(userId: string, assetIds: string[]) {
    const databases = new Databases(client);
    
    // Prüfe ob Mapping existiert
    const existing = await databases.listDocuments(
        GAMEFORGE_DB_ID,
        'USER_ASSET_ASSIGNMENTS',
        [Query.equal('userId', userId)]
    );
    
    if (existing.total > 0) {
        // Update
        await databases.updateDocument(
            GAMEFORGE_DB_ID,
            'USER_ASSET_ASSIGNMENTS',
            existing.documents[0].$id,
            { assetIds, updatedAt: new Date().toISOString() }
        );
    } else {
        // Create
        await databases.createDocument(
            GAMEFORGE_DB_ID,
            'USER_ASSET_ASSIGNMENTS',
            ID.unique(),
            {
                userId,
                assetIds,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            }
        );
    }
}
```

### 3. Template-Zuweisungen

#### User-Template-Mapping Collection
```typescript
// Collection: USER_TEMPLATE_ASSIGNMENTS
interface UserTemplateAssignment {
    userId: string;           // Appwrite Auth User ID
    templateIds: string[];    // Array von Entity Template IDs
    defaultTemplateId: string; // Standard-Template
    createdAt: string;
    updatedAt: string;
}
```

#### Templates einem User zuweisen
```typescript
// Backend Endpoint: PUT /api/users/:userId/templates
async function assignTemplatesToUser(
    userId: string, 
    templateIds: string[], 
    defaultTemplateId: string
) {
    const databases = new Databases(client);
    
    await databases.createDocument(
        GAMEFORGE_DB_ID,
        'USER_TEMPLATE_ASSIGNMENTS',
        ID.unique(),
        {
            userId,
            templateIds,
            defaultTemplateId,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        }
    );
}
```

## Implementierungs-Optionen

### Option 1: Node.js Express Backend
```bash
mkdir backend
cd backend
npm init -y
npm install express node-appwrite dotenv cors
```

```typescript
// backend/server.ts
import express from 'express';
import { Client, Users, Databases } from 'node-appwrite';
import dotenv from 'dotenv';
import cors from 'cors';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const client = new Client()
    .setEndpoint(process.env.APPWRITE_ENDPOINT!)
    .setProject(process.env.APPWRITE_PROJECT_ID!)
    .setKey(process.env.APPWRITE_API_KEY!); // API Key mit Server-Rechten!

const users = new Users(client);
const databases = new Databases(client);

// List all users
app.get('/api/users', async (req, res) => {
    try {
        const response = await users.list();
        res.json(response.users);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Create user
app.post('/api/users', async (req, res) => {
    try {
        const { email, password, name } = req.body;
        const user = await users.create(
            ID.unique(),
            email,
            undefined,
            password,
            name
        );
        res.json(user);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update user labels
app.patch('/api/users/:userId/labels', async (req, res) => {
    try {
        const { userId } = req.params;
        const { labels } = req.body;
        const user = await users.updateLabels(userId, labels);
        res.json(user);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Delete user
app.delete('/api/users/:userId', async (req, res) => {
    try {
        const { userId } = req.params;
        await users.delete(userId);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.listen(3001, () => {
    console.log('Backend running on http://localhost:3001');
});
```

### Option 2: Appwrite Functions
Erstelle Appwrite Cloud Functions für jede Operation:
- `usersList`
- `usersCreate`
- `usersUpdateLabels`
- `usersDelete`

### Option 3: Serverless (Vercel/Netlify)
```typescript
// api/users/list.ts
import { Users } from 'node-appwrite';

export default async function handler(req, res) {
    const client = new Client()
        .setEndpoint(process.env.APPWRITE_ENDPOINT)
        .setProject(process.env.APPWRITE_PROJECT_ID)
        .setKey(process.env.APPWRITE_API_KEY);
    
    const users = new Users(client);
    const response = await users.list();
    res.json(response.users);
}
```

## Frontend-Integration

Nach Backend-Erstellung, ersetze `appwriteUserService.ts`:

```typescript
// src/core/auth/appwriteUserService.ts
const BACKEND_URL = 'http://localhost:3001/api';

export const appwriteUserService = {
    async listUsers(): Promise<AppwriteAuthUser[]> {
        const response = await fetch(`${BACKEND_URL}/users`);
        return response.json();
    },
    
    async createUser(email: string, password: string, name: string, labels: string[]): Promise<AppwriteAuthUser> {
        const response = await fetch(`${BACKEND_URL}/users`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password, name })
        });
        const user = await response.json();
        
        // Update labels separat
        if (labels.length > 0) {
            await this.updateUserLabels(user.$id, labels);
        }
        
        return user;
    },
    
    async updateUserLabels(userId: string, labels: string[]): Promise<AppwriteAuthUser> {
        const response = await fetch(`${BACKEND_URL}/users/${userId}/labels`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ labels })
        });
        return response.json();
    },
    
    async deleteUser(userId: string): Promise<void> {
        await fetch(`${BACKEND_URL}/users/${userId}`, {
            method: 'DELETE'
        });
    }
};
```

## Sicherheit

### API-Key Schutz
- **NIEMALS** API-Key im Frontend verwenden
- API-Key nur im Backend/Server-Side Code
- Backend-Endpunkte mit Authentication schützen

### Authentifizierung
```typescript
// Middleware für geschützte Routen
async function authenticateAdmin(req, res, next) {
    const sessionToken = req.headers.authorization?.replace('Bearer ', '');
    
    if (!sessionToken) {
        return res.status(401).json({ error: 'Unauthorized' });
    }
    
    try {
        // Validiere Session mit Appwrite
        const account = new Account(client);
        const session = await account.getSession(sessionToken);
        
        // Prüfe ob User admin/superadmin ist
        const user = await account.get();
        if (!user.labels.includes('admin') && !user.labels.includes('superadmin')) {
            return res.status(403).json({ error: 'Forbidden' });
        }
        
        next();
    } catch (error) {
        res.status(401).json({ error: 'Invalid session' });
    }
}

// Verwende Middleware
app.use('/api/users', authenticateAdmin);
```

## Nächste Schritte

1. **Backend erstellen**: Wähle eine der Optionen (Express, Appwrite Functions, Serverless)
2. **Collections anlegen**: USER_ASSET_ASSIGNMENTS, USER_TEMPLATE_ASSIGNMENTS
3. **Frontend anpassen**: appwriteUserService.ts auf Backend-API umstellen
4. **UserManagementPanel erweitern**: UI für Create/Delete/Label-Update
5. **Asset-Zuweisung UI**: Checkboxen für verfügbare Assets pro User
6. **Template-Zuweisung UI**: Multi-Select für Templates mit Default-Markierung

## Umgebungsvariablen

```env
# .env (Backend)
APPWRITE_ENDPOINT=https://cloud.appwrite.io/v1
APPWRITE_PROJECT_ID=your-project-id
APPWRITE_API_KEY=your-api-key-with-users-write-permission
GAMEFORGE_DB_ID=gameforge-db
PORT=3001
```



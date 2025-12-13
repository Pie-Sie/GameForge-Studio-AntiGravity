````markdown
# User System Architektur - GameForge Studio

## 🎯 KRITISCHE ENTSCHEIDUNG: Appwrite Auth Labels verwenden

### ✅ EMPFOHLENE LÖSUNG: **Appwrite Auth mit Labels**

**Begründung:**
1. ✅ **OAuth Support:** Microsoft, Google, GitHub Login out-of-the-box
2. ✅ **Zentrale Authentifizierung:** Ein System für alle Login-Methoden
3. ✅ **Labels für Rollen:** `user.labels` Array ist dafür designed
4. ✅ **Security:** Appwrite managed Sessions, Tokens, OAuth flows
5. ✅ **Keine Duplikation:** Kein Sync zwischen Auth und DB nötig

---

## 📊 AKTUELLER STATUS (CHAOS)

### Problem: Zwei User-Systeme parallel
```typescript
// ❌ FALSCH - Alt (wird entfernt):
user.roles?.some(role => role.name === 'superadmin')

// ✅ RICHTIG - Neu (Appwrite Auth):
user.labels?.includes('superadmin')
```

### Betroffene Dateien:
- ✅ **FIXED:** `src/core/ui/Toolbar.tsx` - Admin Button
- ✅ **FIXED:** `src/core/ui/LibraryPanel.tsx` - Widget Filtering
- ✅ **FIXED:** `src/core/ui/admin/AdminDashboard.tsx` - Superadmin Check
- ✅ **FIXED:** `src/core/ui/RightSidebar.tsx` - Template Filtering
- ⚠️ **TODO:** `src/core/ui/admin/UserManagementPanel.tsx` - Verwendet DB Users (muss auf Appwrite Users API umgestellt werden)
- ⚠️ **TODO:** `src/server/services/UsersService.ts` - DB Service (obsolet)
- ⚠️ **TODO:** `src/server/services/AuthService.ts` - Custom Auth (obsolet)

---

## 🔑 APPWRITE LABELS FÜR ROLLEN

### Verfügbare Labels (in Appwrite Console setzen):
```typescript
'superadmin'    // Volle Kontrolle über System
'admin'         // Admin-Bereich Zugriff
'templateadmin' // Template-Verwaltung
'user'          // Standard User
```

**WICHTIG:** Appwrite erlaubt **KEINE Unterstriche** in Labels!
- ❌ `super_admin` → Nicht erlaubt
- ✅ `superadmin` → Korrekt

### Code-Beispiele:

```typescript
// ✅ Admin Check (Toolbar, AdminDashboard):
const isAdmin = user?.labels?.includes('admin') || 
                user?.labels?.includes('superadmin') || 
                false;

// ✅ Superadmin Check (AdminDashboard):
const isSuperAdmin = user?.labels?.includes('superadmin') || false;

// ✅ Template Admin Check:
const isTemplateAdmin = user?.labels?.includes('templateadmin') || 
                       user?.labels?.includes('admin') || 
                       user?.labels?.includes('superadmin') || 
                       false;
```

---

## 🗄️ DATABASE USERS COLLECTION - NEUE ROLLE

Die `users` Collection wird **NICHT für Auth/Rollen** verwendet, sondern für:

### ✅ User-Einstellungen & Preferences
```typescript
interface UserProfile {
    userId: string;          // Appwrite Auth User ID
    displayName: string;     // Custom Display Name
    avatar: string;          // Avatar URL
    bio: string;             // User Bio
    preferences: {
        theme: 'dark' | 'light';
        language: string;
        notifications: boolean;
    };
    statistics: {
        projectsCreated: number;
        lastLogin: Date;
    };
}
```

### ❌ NICHT für:
- Authentifizierung (→ Appwrite Auth)
- Rollen (→ Appwrite Labels)
- Sessions (→ Appwrite Sessions)

---

## 🔄 MIGRATIONS-PLAN

### Phase 1: ✅ ABGESCHLOSSEN
- [x] Alle `user.roles` → `user.labels` ändern
- [x] Toolbar.tsx fixed
- [x] LibraryPanel.tsx fixed
- [x] AdminDashboard.tsx fixed
- [x] RightSidebar.tsx fixed

### Phase 2: 🔨 IN ARBEIT
- [ ] UserManagementPanel auf Appwrite Users API umstellen
- [ ] Appwrite SDK Users Liste verwenden
- [ ] Labels über Appwrite API setzen/ändern

### Phase 3: 🗑️ CLEANUP
- [ ] `src/server/services/UsersService.ts` entfernen
- [ ] `src/server/services/AuthService.ts` entfernen
- [ ] `users` Collection Schema umbauen zu UserProfile
- [ ] `roles` Collection entfernen (Labels reichen)

---

## 📝 APPWRITE LABELS SETZEN

### Via Appwrite Console:
1. Appwrite Console öffnen
2. Auth → Users → User auswählen
3. Labels Tab → Label hinzufügen
4. `superadmin`, `admin`, oder `user` eingeben

### Via API (TODO):
```typescript
// UserManagementPanel wird umgebaut um Labels zu setzen
await account.updateLabels(['superadmin', 'admin']);
```

---

## 🚨 KRITISCHE PUNKTE

### 1. OAuth Flows (Microsoft, Google)
- ✅ Appwrite Auth handled OAuth automatisch
- ✅ Labels können nach OAuth-Login gesetzt werden
- ❌ DB Users müssten manuell angelegt werden (nicht praktikabel)

### 2. Keine Duplikation
- ✅ Appwrite Auth ist Single Source of Truth
- ✅ Kein Sync zwischen Auth und DB nötig
- ✅ Labels sind Teil des Auth-Users

### 3. Security
- ✅ Appwrite managed Tokens, Sessions, CSRF
- ✅ OAuth Flows sind sicher implementiert
- ✅ Labels sind Teil des authentifizierten User-Objekts

---

## 🎯 FAZIT

**Appwrite Auth mit Labels ist die richtige Lösung für:**
- ✅ Authentifizierung (Email/Password, OAuth)
- ✅ Rollen-Management (via Labels)
- ✅ Session-Management

**Database Users Collection bleibt für:**
- ✅ User-Profile (Display Name, Avatar, Bio)
- ✅ User-Einstellungen (Theme, Language)
- ✅ User-Statistiken (Projects Created, Last Login)

**Wird entfernt:**
- ❌ Custom AuthService.ts
- ❌ Custom UsersService.ts (Rollen-Teil)
- ❌ roles Collection (Labels reichen)

---


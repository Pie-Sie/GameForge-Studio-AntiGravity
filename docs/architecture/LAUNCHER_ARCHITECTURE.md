# LAUNCHER_ARCHITECTURE.md - GameForge Studio

> **Version:** 1.0.0  
> **Erstellt:** 2025-11-30  
> **Status:** Phase 0.7 - Architektur-Klärung

---

## 📋 INHALTSVERZEICHNIS

1. [Executive Summary](#executive-summary)
2. [Launcher-Konzept](#launcher-konzept)
3. [Kommunikations-Architektur](#kommunikations-architektur)
4. [API-Endpunkte](#api-endpunkte)
5. [Datenflüsse](#datenflüsse)
6. [Interface Contracts](#interface-contracts)
7. [Debug-Strategie](#debug-strategie)

---

## 📊 EXECUTIVE SUMMARY

### Was ist der "Launcher"?

Der **Launcher** ist selbst ein **Mod** - die zentrale **Self-Organization Plattform**, die:

1. Andere Mods verwaltet (Install, Update, Remove)
2. Cross-Mod-Kommunikation ermöglicht (DROP-System)
3. User-Progression zentral trackt (XP, Level, Achievements)
4. Den Mod-Store bereitstellt

```
┌─────────────────────────────────────────────────────────────────┐
│                     LAUNCHER (Master-Mod)                       │
├─────────────────────────────────────────────────────────────────┤
│  📋 To-Do System          │  🎮 Gamification                   │
│  📅 Habit Tracker          │  ⬆️  XP & Levels                   │
│  ⏱️  Pomodoro Timer         │  🏆 Achievements                   │
│  📊 Gantt Chart           │  🛒 Mod-Store                       │
│                           │                                     │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │              🔗 DROP-SYSTEM (Event Bridge)                 │ │
│  │  Task Complete → DROP Event → Game Mod erhält Item        │ │
│  │  Game Achievement → REWARD Event → Launcher XP            │ │
│  └────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
         │                           │
         ▼                           ▼
    ┌─────────┐                ┌─────────┐
    │ Mod A   │                │ Mod B   │
    │(Pet RPG)│                │(Fitness)│
    └─────────┘                └─────────┘
```

---

## 🎯 LAUNCHER-KONZEPT

### Launcher vs. Studio

| Aspekt | GameForge Studio | Launcher |
|--------|------------------|----------|
| **Zweck** | Mod-Erstellung (Editor) | Mod-Nutzung (Runtime) |
| **User** | Template Admins | End-Users |
| **Modus** | Design Time | Run Time |
| **Zugriff** | Web-App (localhost:3000) | Desktop/Mobile App |

### Launcher als Default Template

In der aktuellen Architektur ist der Launcher ein **Project** mit `isDefaultLauncher: true`:

```typescript
// src/server/projectService.ts
interface ProjectDoc {
  $id: string;
  name: string;
  isDefaultLauncher?: boolean;  // ← Markiert als Launcher
  isLive?: boolean;
  assetId?: string;
  ownerId?: string;
}
```

**Aktueller Service-Stand:**
- `getDefaultLauncher()` - Holt aktuellen Launcher
- `setDefaultLauncher(projectId)` - Setzt neuen Default
- `unsetDefaultLauncher(projectId)` - Entfernt Default-Flag

---

## 🔄 KOMMUNIKATIONS-ARCHITEKTUR

### Option A: Shared Database (AKTUELL)

```
┌─────────────────────────────────────────────────────────────────┐
│                      APPWRITE DATABASE                          │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐  │
│  │   USERS     │  │  PROJECTS   │  │  DROP_TABLES            │  │
│  └─────────────┘  └─────────────┘  └─────────────────────────┘  │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐  │
│  │   TASKS     │  │ ACHIEVEMENTS│  │  USER_PROGRESSION       │  │
│  └─────────────┘  └─────────────┘  └─────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
         ▲                                       ▲
         │ Read/Write                            │ Read/Write
         │                                       │
    ┌─────────┐                           ┌─────────────┐
    │ STUDIO  │                           │  LAUNCHER   │
    │ (Edit)  │                           │  (Runtime)  │
    └─────────┘                           └─────────────┘
```

**Vorteile:**
- Einfach zu implementieren
- Keine separate API nötig
- Real-time Sync via Appwrite Realtime

**Nachteile:**
- Tight Coupling zur DB-Struktur
- Keine Isolation zwischen Studio/Launcher

### Option B: REST API Layer (EMPFOHLEN)

```
┌─────────────────────────────────────────────────────────────────┐
│                      API GATEWAY                                │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │  /api/launcher/drops      - Drop-System                    ││
│  │  /api/launcher/progress   - User Progression               ││
│  │  /api/launcher/mods       - Installed Mods                 ││
│  │  /api/launcher/events     - Cross-Mod Events               ││
│  └─────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
         ▲                                       ▲
         │ HTTP/REST                             │ HTTP/REST
         │                                       │
    ┌─────────┐                           ┌─────────────┐
    │ STUDIO  │                           │  LAUNCHER   │
    └─────────┘                           └─────────────┘
```

**Vorteile:**
- Klare API-Grenzen
- Versionierung möglich
- Bessere Security (Permissions pro Endpoint)

### Option C: WebSocket Real-time (FÜR EVENTS)

```
┌─────────────────────────────────────────────────────────────────┐
│                   WEBSOCKET EVENT HUB                           │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │  Channel: drops/{userId}      - Real-time Drop Events      ││
│  │  Channel: progress/{userId}   - XP/Level Updates           ││
│  │  Channel: achievements/{userId} - Achievement Unlocks      ││
│  └─────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
         ▲                                       ▲
         │ WebSocket                             │ WebSocket
         │                                       │
    ┌─────────┐                           ┌─────────────┐
    │  Mod A  │                           │  Mod B      │
    └─────────┘                           └─────────────┘
```

---

## 📡 API-ENDPUNKTE

### Empfohlene Launcher API (Phase 2+)

```typescript
/**
 * LAUNCHER API - Endpunkte
 * Base URL: /api/launcher
 */

// === DROP SYSTEM ===
POST   /api/launcher/drops/fire
       Body: { eventType, sourceModId, targetModId?, dropTableId?, context }
       → Fires a drop event

GET    /api/launcher/drops/{userId}
       → List pending drops for user

POST   /api/launcher/drops/{dropId}/claim
       → User claims a drop

// === PROGRESSION ===
GET    /api/launcher/progress/{userId}
       → Get user's XP, level, titles

POST   /api/launcher/progress/{userId}/xp
       Body: { amount, source, modId }
       → Add XP to user

// === INSTALLED MODS ===
GET    /api/launcher/mods/{userId}
       → List installed mods

POST   /api/launcher/mods/{userId}/install
       Body: { modId, version }
       → Install mod for user

DELETE /api/launcher/mods/{userId}/{modId}
       → Uninstall mod

// === CROSS-MOD EVENTS ===
POST   /api/launcher/events/broadcast
       Body: { eventType, sourceModId, payload }
       → Broadcast event to subscribed mods

GET    /api/launcher/events/subscriptions/{modId}
       → List event subscriptions for mod
```

---

## 🔀 DATENFLÜSSE

### Flow 1: Task Complete → Drop → Mod

```
┌─────────────────────────────────────────────────────────────────┐
│                    TASK COMPLETION FLOW                         │
└─────────────────────────────────────────────────────────────────┘

   User                Launcher             Drop System           Mod
    │                     │                      │                 │
    │  Complete Task      │                      │                 │
    │ ──────────────────► │                      │                 │
    │                     │                      │                 │
    │                     │  Fire DROP Event     │                 │
    │                     │ ───────────────────► │                 │
    │                     │                      │                 │
    │                     │                      │  Roll Drop Table│
    │                     │                      │ ───────────────►│
    │                     │                      │                 │
    │                     │                      │  Item Dropped   │
    │                     │◄─────────────────────│◄────────────────│
    │                     │                      │                 │
    │  Notification       │                      │                 │
    │◄──────────────────  │                      │                 │
    │  "You got Rare Egg!"│                      │                 │
```

### Flow 2: Mod Achievement → Launcher Reward

```
┌─────────────────────────────────────────────────────────────────┐
│                 MOD ACHIEVEMENT REWARD FLOW                     │
└─────────────────────────────────────────────────────────────────┘

   Mod                 Event Hub            Launcher          User DB
    │                      │                    │                 │
    │  Achievement Unlocked│                    │                 │
    │ ────────────────────►│                    │                 │
    │                      │                    │                 │
    │                      │  REWARD Event      │                 │
    │                      │ ──────────────────►│                 │
    │                      │                    │                 │
    │                      │                    │  Add XP         │
    │                      │                    │ ───────────────►│
    │                      │                    │                 │
    │                      │                    │  Update Level   │
    │                      │                    │ ───────────────►│
    │                      │                    │                 │
    │                      │  Sync Complete     │                 │
    │◄─────────────────────│◄───────────────────│                 │
```

---

## 📝 INTERFACE CONTRACTS

### LauncherAPI Interface

```typescript
/**
 * Launcher API Interface
 * Location: docs/architecture/INTERFACE_CONTRACTS.d.ts
 */

export interface LauncherAPI {
  // Drop System
  fireDrop(event: DropEvent): Promise<DropResult>;
  getPendingDrops(userId: string): Promise<PendingDrop[]>;
  claimDrop(dropId: string): Promise<ClaimedDrop>;
  
  // Progression
  getUserProgress(userId: string): Promise<UserProgression>;
  addXP(userId: string, amount: number, source: string): Promise<XPResult>;
  
  // Mods
  getInstalledMods(userId: string): Promise<InstalledMod[]>;
  installMod(userId: string, modId: string): Promise<InstallResult>;
  uninstallMod(userId: string, modId: string): Promise<void>;
  
  // Events
  broadcast(event: CrossModEvent): Promise<void>;
  subscribe(modId: string, eventTypes: string[]): Promise<Subscription>;
}

export interface DropEvent {
  eventType: 'task_complete' | 'achievement' | 'manual' | 'event';
  sourceModId: string;
  targetModId?: string;
  dropTableId?: string;
  context: Record<string, any>;
}

export interface CrossModEvent {
  eventType: string;
  sourceModId: string;
  targetModId?: string;  // undefined = broadcast
  payload: Record<string, any>;
  timestamp: string;
}

export interface UserProgression {
  userId: string;
  modId: string;
  xp: number;
  level: number;
  xpToNextLevel: number;
  totalXpEarned: number;
  prestigeLevel?: number;
  titles?: string[];
}
```

---

## 🔧 DEBUG-STRATEGIE

### Debug Flags

```typescript
// In Browser Console aktivieren:
window.__DEBUG_LAUNCHER_API__ = true;
window.__DEBUG_DROP_SYSTEM__ = true;
window.__DEBUG_CROSS_MOD_EVENTS__ = true;
```

### Expected Logs

```
[LauncherAPI] POST /drops/fire { eventType: 'task_complete', sourceModId: 'launcher' }
[DropSystem] Rolling table 'rare_items' for user 'user-42'
[DropSystem] Result: { itemId: 'rare-egg', quantity: 1 }
[CrossModEvent] Broadcasting to 'pet-rpg': ITEM_DROPPED
```

### Debug Trigger Registry

```json
{
  "launcher_fire_drop": {
    "command": "window.GameForge.debug.fireDrop('task_complete', 'launcher', 'pet-rpg')",
    "expected_log": "[DropSystem] Rolling table"
  },
  "launcher_add_xp": {
    "command": "window.GameForge.debug.addXP('user-42', 100, 'test')",
    "expected_log": "[Progression] XP added"
  }
}
```

---

## 🎯 ENTSCHEIDUNG & NÄCHSTE SCHRITTE

### Empfohlene Architektur

**Phase 1 (Aktuell):** Shared Database
- Launcher ist ein Project mit `isDefaultLauncher: true`
- Direkte Appwrite-Zugriffe

**Phase 2 (Drop System):** REST API + Events
- API Gateway für Launcher-Kommunikation
- WebSocket für Real-time Events

**Phase 3 (Mod Store):** Full API Layer
- Versionierte API
- Rate Limiting
- Mod Permissions

### Offene Fragen

1. **Launcher Runtime:** Wird der Launcher eine separate App oder läuft er im gleichen Build wie Studio?
2. **Offline Support:** Soll der Launcher offline funktionieren?
3. **Multi-Launcher:** Kann ein User mehrere Launcher haben?

---

## 📝 ÄNDERUNGSLOG

| Datum | Version | Änderung |
|-------|---------|----------|
| 2025-11-30 | 1.0.0 | Initial Architecture Documentation |

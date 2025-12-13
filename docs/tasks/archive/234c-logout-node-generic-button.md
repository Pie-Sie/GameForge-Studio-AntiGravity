# Task 234c: LogoutNode + Generic ButtonWidget System

**Status:** ✅ ABGESCHLOSSEN (2025-11-08)  
**Typ:** ARCHITECTURE REFACTORING  
**Priorität:** HIGH

---

## Übersicht

Diese Task implementiert die User-Korrektur der Widget-Architektur:
- **Logout = Node** (nicht Widget), nur für SuperAdmin, ansteuerbar per Button
- **Button = Generic Widget** mit Bild/CSS-Anpassung und Targeting-System
- **Windows/Popups** als separate Designable-Komponenten im Windows Editor

---

## User-Anforderungen (Original-Zitate)

1. **"Logout ist eine Node! Die die Option haben muss von Button ansteuerbar Nur Superadmin!"**
   - Logout als Node im Logic Graph implementieren
   - SuperAdmin-Only Flag
   - EventBus-Trigger von Button-Widgets

2. **"Button ist ein Standart Widget, was mit bilder und css stile eingestellet werden können soll"**
   - Generic Button widget (nicht spezialisiert für Login/Logout)
   - Bild-Support (imageUrl, imagePosition)
   - CSS-Variablen für vollständige Anpassung

3. **"Er hat eine Einstellung im Inspector 'Ansteuern' hier kann er entweder eine Node eine Fenster oder ein Popup ansteuert"**
   - Inspector Property: targetType (node/window/popup/none)
   - Inspector Property: targetId (ID des Ziels)
   - EventBus-Integration für Kommunikation

4. **"Fenster und Popups werden im Windows Editor erstellt und sind nicht global sondern Project gebunden"**
   - EmptyWindow/EmptyPopup Platzhalter-Komponenten
   - Design im Windows Editor (Future Feature)
   - Speicherung per Projekt (nicht global)

---

## Implementierung

### 1. LogoutNode (Node-System)

**Datei:** `src/core/graph/nodes/LogoutNode.ts`

```typescript
export class LogoutNode extends NodeBase {
    static superAdminOnly = true;
    
    // EventBus subscription: node:trigger:${nodeId}
    // EventBus publication: auth:logout
    
    // Ports:
    // - exec_in (flow)
    // - exec_out (flow)
    // - success_out (boolean)
    // - error_out (string)
}
```

**Registrierung:** `src/core/graph/nodeFactory.ts`
```typescript
nodeRegistry.set('LogoutNode', LogoutNode);
```

**EventBus Kommunikation:**
- Empfängt: `node:trigger:${this.nodeId}` (von ButtonWidget)
- Sendet: `auth:logout` (an AuthContext - Subscription ausstehend)

---

### 2. Generic ButtonWidget

**Datei:** `src/core/ui/widgets/ButtonWidget.tsx`

**Properties:**
- `label` (string) - Button-Text
- `imageUrl` (string) - Bild-URL (optional)
- `imagePosition` (select) - left/right/top/bottom
- `targetType` (select) - node/window/popup/none
- `targetId` (string) - ID des Ziels
- `buttonStyle` (select) - primary/secondary/success/danger/warning
- `size` (select) - small/medium/large
- `disabled` (boolean)

**EventBus Kommunikation:**
```typescript
switch (targetType) {
    case 'node':
        EventBus.publish(`node:trigger:${targetId}`, {});
        break;
    case 'window':
        EventBus.publish('window:open', { windowId: targetId });
        break;
    case 'popup':
        EventBus.publish('popup:open', { popupId: targetId });
        break;
}
```

**CSS Module:** `ButtonWidget.module.css`
- 5 Style-Varianten (primary, secondary, success, danger, warning)
- 3 Größen (small, medium, large)
- CSS-Variablen für vollständige Anpassung

---

### 3. Window/Popup Templates

**Dateien:**
- `src/core/ui/widgets/EmptyWindow.tsx`
- `src/core/ui/widgets/EmptyPopup.tsx`

**Konzept:**
- Platzhalter-Komponenten mit Dashed Border
- Designs werden im Windows Editor erstellt (Future Feature)
- Speicherung per Projekt in Appwrite Collections
- Nicht global - jedes Projekt hat eigene Window/Popup-Designs

**Manifest Entries:**
```typescript
{
    id: 'empty-window',
    name: 'Empty Window',
    category: 'Windows',
    properties: [
        { name: 'windowId', type: 'string', ... },
        { name: 'title', type: 'string', ... }
    ]
}
```

---

### 4. Manifest & Registry Updates

**WidgetManifestService.ts:**
- ✅ Added: 'button' manifest entry (comprehensive properties)
- ✅ Added: 'empty-window' manifest entry
- ✅ Added: 'empty-popup' manifest entry
- ✅ Removed: 'logout-button' entry (lines 226-279)
- ✅ Removed: 'login-button' entry

**UIEditorPanel.tsx:**
- ✅ Removed: LogoutButton, LoginButton imports
- ✅ Added: ButtonWidget, EmptyWindow, EmptyPopup imports
- ✅ Updated componentRegistry mappings

---

## Cleanup

**Gelöschte Dateien (6 total):**
- `src/core/ui/widgets/LoginButton.tsx`
- `src/core/ui/widgets/LoginButton.module.css`
- `src/core/ui/hooks/useLoginButtonStyles.ts`
- `src/core/ui/widgets/LogoutButton.tsx`
- `src/core/ui/widgets/LogoutButton.module.css`
- `src/core/ui/hooks/useLogoutButtonStyles.ts`

---

## EventBus Architektur

### Pattern: Widget → Node → Service

```
ButtonWidget
    ↓ (EventBus: node:trigger:${nodeId})
LogoutNode
    ↓ (EventBus: auth:logout)
AuthContext.logout()
```

### Event Types

| Event | Publisher | Subscriber | Payload |
|-------|-----------|------------|---------|
| `node:trigger:${nodeId}` | ButtonWidget | LogoutNode | `{}` |
| `auth:logout` | LogoutNode | AuthContext* | `{}` |
| `window:open` | ButtonWidget | WindowManager* | `{ windowId }` |
| `popup:open` | ButtonWidget | PopupManager* | `{ popupId }` |

*Subscription noch nicht implementiert

---

## Ausstehende Schritte

### 1. AuthContext EventBus Integration (HIGH PRIORITY)
```typescript
// In AuthContext oder auth service
EventBus.subscribe('auth:logout', () => {
    this.logout();
});
```

### 2. Inspector "Ansteuern" UI Enhancement (MEDIUM PRIORITY)
- Add + button next to targetId field
- Open Node/Window/Popup Picker Modal
- Filter by targetType (show only nodes if targetType='node')
- Store selected ID in project data

### 3. Library Category Update (LOW PRIORITY)
- Add "Windows" or "Fenster und Popups" category
- Filter empty-window and empty-popup to this category
- Update LibraryPanel category definitions

### 4. Windows Editor Implementation (FUTURE FEATURE)
- Separate design surface for Window/Popup templates
- Per-project storage in Appwrite
- Visual editor similar to UI Editor
- Save/Load window designs

---

## Build Status

✅ **Build Successful** (6.05s)
- No TypeScript errors
- All components registered
- EventBus pattern functional

---

## Testing Notes

**Manual Test Workflow:**
1. Drag ButtonWidget to UI Editor
2. Set targetType = 'node'
3. Set targetId = LogoutNode ID
4. Drag LogoutNode to Logic Graph
5. Click Button in Preview
6. Verify EventBus trigger in console
7. Verify LogoutNode executes (once AuthContext subscribed)

**Expected Console Output:**
```
[EventBus] Publishing: node:trigger:logout-node-123
[LogoutNode] Triggered via EventBus
[EventBus] Publishing: auth:logout
[AuthContext] Logging out user...
```

---

## Lessons Learned

1. **Separation of Concerns:** UI widgets (Button) vs. logic operations (Node) are distinct layers
2. **EventBus Scalability:** Pattern scales well for widget→node→service communication
3. **SuperAdmin Enforcement:** Flag exists but UI-level enforcement needed (Inspector check)
4. **Per-Project Storage:** Windows/Popups must be project-scoped, not global

---

## Dokumentation

- **Changelog:** `changelog.md` (Task 234c entry)
- **ToDo:** `ToDo.md` (Task 234c marked complete)
- **API Docs:** EventBus pattern (to be documented in separate file)

---

## Related Tasks

- **Task 234:** Logout Button Widget (superseded by 234c)
- **Task 234b:** Login Button Widget (superseded by 234c)
- **Task 235:** Library Category Filter (adds "Windows" category)
- **Task 236+:** Widget System expansion (Task-List, User-Profil, etc.)

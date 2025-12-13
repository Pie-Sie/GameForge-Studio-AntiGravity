# 🔍 DATAFLOW: Editor Visibility System (Database Tab Missing Debug)

**Problem:** Database Tab erscheint nicht in MainViewTabs trotz Admin Panel Aktivierung
**Erstellt:** 2025-12-05
**Status:** DEBUGGING

---

## 🎯 Erwarteter Datenfluss

```mermaid
sequenceDiagram
    participant User
    participant Browser as Browser (F5 Reload)
    participant AuthContext
    participant MainViewTabs
    participant EditorVisibilityService
    participant Appwrite as Appwrite DB
    participant DOM

    User->>Browser: F5 (Page Reload)
    Browser->>AuthContext: useAuth() → user laden
    AuthContext-->>MainViewTabs: user = {labels: ['template-admin']}
    
    MainViewTabs->>MainViewTabs: useState(['scene', 'ui-editor', ..., 'database'])
    Note over MainViewTabs: Initial State hat 'database'
    
    MainViewTabs->>MainViewTabs: useEffect TRIGGER
    MainViewTabs->>MainViewTabs: Bestimme roleName aus user.labels
    Note over MainViewTabs: roleName = 'template-admin'
    
    MainViewTabs->>EditorVisibilityService: getInstance()
    MainViewTabs->>EditorVisibilityService: loadRoleVisibility('template-admin')
    
    EditorVisibilityService->>Appwrite: getAll('EDITOR_VISIBILITY_CONFIG')
    Appwrite-->>EditorVisibilityService: [{roleName: 'template-admin', visibleEditors: [...]}]
    
    EditorVisibilityService->>EditorVisibilityService: roleVisibility = [..., 'database']
    EditorVisibilityService->>EditorVisibilityService: recalculateAssetVisibility()
    EditorVisibilityService->>EditorVisibilityService: recalculateCombined()
    EditorVisibilityService-->>MainViewTabs: getCombinedVisibility() → ['scene', ..., 'database']
    
    MainViewTabs->>MainViewTabs: setVisibleEditors(['scene', ..., 'database'])
    MainViewTabs->>MainViewTabs: Filter allTabs mit visibleEditors
    MainViewTabs->>DOM: Render Tabs → [UI Editor][Logic Graph][Windows][🗄️ Database]
    
    User->>DOM: Sieht Database Tab ✅
```

---

## ⚠️ Aktueller (Fehlerhafter) Zustand

**Symptome:**
- ✅ Admin Panel zeigt "Database Editor" als aktiviert (Checkbox checked)
- ❌ MainViewTabs rendert KEINEN "🗄️ Database" Tab
- ❌ Console zeigt KEINE `[MainViewTabs] 📊 Loaded visible editors` Logs
- ❌ F5 Reload ändert nichts

**Hypothesen:**
1. ❓ MainViewTabs Component wird nicht gemountet (useEffect läuft nicht)
2. ❓ EditorVisibilityService gibt falsche Daten zurück
3. ❓ DB-Config wurde nicht korrekt gespeichert
4. ❓ User-Labels fehlen oder sind falsch
5. ❓ visibleEditors State-Update schlägt fehl

---

## 🧪 DEBUG INSTRUMENTATION

### Schritt 1: MainViewTabs Instrumentierung

**Datei:** `index.tsx` (MainViewTabs Component)

```typescript
const MainViewTabs: React.FC<{ activeTab: MainView, onTabChange: (tabId: MainView) => void }> = ({ activeTab, onTabChange }) => {
    const { user } = useAuth();
    const [visibleEditors, setVisibleEditors] = useState<MainView[]>(['scene', 'ui-editor', 'logic-graph', 'layers', 'windows', 'database']);
    const [isLoading, setIsLoading] = useState(true);

    // 🔍 DEBUG LOG 1: Render
    console.log('[MainViewTabs] 🔍 RENDER', {
        timestamp: new Date().toISOString(),
        visibleEditors,
        activeTab,
        userLabels: user?.labels
    });

    useEffect(() => {
        // 🔍 DEBUG LOG 2: useEffect Start
        console.log('[MainViewTabs] 🔍 useEffect TRIGGERED', {
            timestamp: new Date().toISOString(),
            userName: user?.name,
            userLabels: user?.labels
        });

        const loadVisibleEditors = async () => {
            if (!user) {
                console.log('[MainViewTabs] ⚠️ No user - clearing editors');
                setVisibleEditors([]);
                setIsLoading(false);
                return;
            }

            // 🔍 DEBUG LOG 3: Role Detection
            let roleName = 'moderator';
            if (user.labels?.includes('superadmin')) roleName = 'superadmin';
            else if (user.labels?.includes('template-admin')) roleName = 'template-admin';
            else if (user.labels?.includes('template-mod')) roleName = 'template-mod';
            else if (user.labels?.includes('template-designer')) roleName = 'template-designer';
            else if (user.labels?.includes('admin')) roleName = 'admin';
            
            console.log('[MainViewTabs] 🔍 Detected Role:', roleName);

            try {
                // 🔍 DEBUG LOG 4: Service Call Start
                console.log('[MainViewTabs] 🔍 Calling EditorVisibilityService...');
                
                const visibilityService = EditorVisibilityService.getInstance();
                await visibilityService.loadRoleVisibility(roleName);
                visibilityService.recalculateAssetVisibility();
                const editors = visibilityService.getCombinedVisibility() as MainView[];
                
                // 🔍 DEBUG LOG 5: Service Response
                console.log('[MainViewTabs] 📊 Loaded visible editors for role', roleName, ':', editors);
                
                setVisibleEditors(editors);
            } catch (err) {
                // 🔍 DEBUG LOG 6: Error
                console.error('[MainViewTabs] ❌ Failed to load editor visibility:', err);
                setVisibleEditors(['scene', 'ui-editor', 'logic-graph', 'layers', 'windows', 'database']);
            } finally {
                setIsLoading(false);
            }
        };

        loadVisibleEditors();
    }, [user]);

    // 🔍 DEBUG LOG 7: Tab Filtering
    const allTabs: { id: MainView; label: string }[] = [
        { id: 'scene', label: 'Scene' },
        { id: 'ui-editor', label: 'UI Editor' },
        { id: 'logic-graph', label: 'Logic Graph' },
        { id: 'layers', label: 'Layers' },
        { id: 'windows', label: 'Windows' },
        { id: 'database', label: '🗄️ Database' },
    ];

    const tabs = allTabs.filter(tab => visibleEditors.includes(tab.id));
    console.log('[MainViewTabs] 🔍 Filtered Tabs:', {
        allTabs: allTabs.map(t => t.id),
        visibleEditors,
        filteredTabs: tabs.map(t => t.id)
    });

    // ... rest of component
};
```

---

### Schritt 2: EditorVisibilityService Instrumentierung

**Datei:** `src/core/services/EditorVisibilityService.ts`

```typescript
public async loadRoleVisibility(userRole: string): Promise<EditorType[]> {
    console.log('[EditorVisibility] 🔍 loadRoleVisibility START', { userRole });
    
    try {
        const configs = await dataService.getAll<any>('EDITOR_VISIBILITY_CONFIG');
        console.log('[EditorVisibility] 🔍 DB Response:', {
            totalConfigs: configs.length,
            roles: configs.map(c => c.roleName)
        });
        
        const roleConfig = configs.find((c: any) => c.roleName === userRole);
        console.log('[EditorVisibility] 🔍 Found Config for', userRole, ':', roleConfig);
        
        if (roleConfig?.visibleEditors) {
            this.roleVisibility = roleConfig.visibleEditors as EditorType[];
        } else {
            console.warn('[EditorVisibility] ⚠️ No config found, using defaults');
            this.roleVisibility = ['scene', 'ui-editor', 'logic-graph', 'layers', 'windows', 'database'];
        }
        
        console.log('[EditorVisibility] ✅ Role visibility set:', this.roleVisibility);
        this.recalculateCombined();
        return this.roleVisibility;
    } catch (error) {
        console.error('[EditorVisibility] ❌ Error loading role visibility:', error);
        return ['scene', 'ui-editor', 'logic-graph', 'layers', 'windows', 'database'];
    }
}
```

---

## 🎯 AUTO-TRIGGER Setup (6 Sekunden nach Page Load)

**Ziel:** Automatisch nach 6 Sekunden alle Debug-Logs ausgeben

```typescript
// In index.tsx nach App-Mount
useEffect(() => {
    const autoDebug = setTimeout(() => {
        console.log('🎯 AUTO-TRIGGER (6s): MainViewTabs Debug');
        console.log('====================================');
        console.log('User:', user);
        console.log('Visible Editors:', visibleEditors);
        console.log('Active Tab:', activeTab);
        console.log('====================================');
    }, 6000);
    
    return () => clearTimeout(autoDebug);
}, []);
```

---

## 📋 Erwartete Console-Logs (bei korrekter Funktion)

```
[MainViewTabs] 🔍 RENDER { timestamp, visibleEditors: [..., 'database'], activeTab: 'ui-editor', userLabels: ['template-admin'] }
[MainViewTabs] 🔍 useEffect TRIGGERED { timestamp, userName: 'Admin', userLabels: ['template-admin'] }
[MainViewTabs] 🔍 Detected Role: template-admin
[MainViewTabs] 🔍 Calling EditorVisibilityService...
[EditorVisibility] 🔍 loadRoleVisibility START { userRole: 'template-admin' }
[EditorVisibility] 🔍 DB Response: { totalConfigs: 7, roles: ['superadmin', 'template-admin', ...] }
[EditorVisibility] 🔍 Found Config for template-admin : { roleName: 'template-admin', visibleEditors: ['scene', ..., 'database'] }
[EditorVisibility] ✅ Role visibility set: ['scene', 'ui-editor', 'logic-graph', 'layers', 'windows', 'database']
[MainViewTabs] 📊 Loaded visible editors for role template-admin : ['scene', 'ui-editor', 'logic-graph', 'layers', 'windows', 'database']
[MainViewTabs] 🔍 Filtered Tabs: { allTabs: [6 items], visibleEditors: [6 items], filteredTabs: [6 items with 'database'] }
```

---

## 🔧 Manual Debug Commands

```javascript
// 1. Check User
console.log('User:', window.__USER__ || 'Not available');

// 2. Check EditorVisibilityService
const svc = EditorVisibilityService.getInstance();
console.log('Combined Visibility:', svc.getCombinedVisibility());

// 3. Check DB Config
dataService.getAll('EDITOR_VISIBILITY_CONFIG').then(configs => {
    console.log('DB Configs:', configs);
    const adminConfig = configs.find(c => c.roleName === 'template-admin');
    console.log('Template Admin Config:', adminConfig);
});

// 4. Force Re-render
window.location.reload();
```

---

## ✅ Success Criteria

1. Console zeigt alle 7 Debug-Logs
2. `visibleEditors` Array enthält `'database'`
3. `filteredTabs` Array enthält `{ id: 'database', label: '🗄️ Database' }`
4. DOM rendert "🗄️ Database" Tab
5. Klick auf Tab öffnet DatabaseEditor Component

# StatDisplayWidget + CalculateStatNode Test Guide

**Task W1.1 Test - Nach Updates (November 11, 2025)**

## ✅ Was wurde gefixt:

### 1. **CalculateStatNode hinzugefügt zu node-manifest.json**
- ✅ Node ist jetzt im Node Panel unter **"Game Logic"** Kategorie sichtbar
- ✅ Name: "Calculate Stat"
- ✅ Description: "Calculates stat values with base + max + modifier for StatDisplayWidget integration."

### 2. **StatDisplayWidget in Library**
- ✅ Widget ist registriert in **"Funktionen (Visuale Komponenten)"** Kategorie
- ✅ Name: "Stat Display" 
- ✅ Description: "Display stat values from CalculateStatNode with multiple visual formats"

## 📋 **Test-Schritte:**

### **Schritt 1: Prüfe Node Panel**
1. Gehe zu **Logic Graph** Tab (links im Panel)
2. Öffne **Node Library Panel** (links)
3. Schaue unter **"Game Logic"** Kategorie 
4. ✅ **"Calculate Stat"** Node sollte sichtbar sein

### **Schritt 2: Prüfe Widget Library**  
1. Gehe zu **UI Editor** Tab  
2. Öffne **Library Panel** (links)
3. Schaue unter **"Funktionen (Visuale Komponenten)"** Kategorie
4. ✅ **"Stat Display"** Widget sollte sichtbar sein

### **Schritt 3: End-to-End Test**
1. **Logic Graph**: Erstelle CalculateStatNode
   - Drag & Drop "Calculate Stat" auf Canvas
   - Notiere die Node ID (z.B. in Inspector)

2. **UI Editor**: Erstelle StatDisplayWidget  
   - Drag & Drop "Stat Display" in Layout
   - Wähle Widget aus → öffnet Inspector
   - Configure "Calculate Stat Node ID" mit der Node ID

3. **Test Connection**:
   - Ändere Werte im CalculateStatNode 
   - Widget sollte live updates erhalten
   - Test verschiedene Display Formats: text, bar, circle, badge

## 🔧 **Falls Problem weiterhin besteht:**

### **Debugging Console Commands:**
```javascript
// 1. Prüfe Widget Registry
console.log('Widget Registry:', Object.keys(componentRegistry));

// 2. Prüfe Node Registry  
console.log('Node Factory Registry:', nodeRegistry);

// 3. Prüfe Widget Manifest
console.log('Widget Manifest:', WidgetManifestService.getInstance().getManifest());

// 4. Test EventBus
EventBus.getInstance().publish('test:message', { data: 'hello' });
```

### **Files Updated:**
- ✅ `src/core/graph/node-manifest.json` - CalculateStatNode hinzugefügt
- ✅ `src/core/graph/nodeFactory.ts` - CalculateStatNode registriert  
- ✅ `src/core/services/WidgetManifestService.ts` - StatDisplayWidget registriert
- ✅ `src/core/ui/UIEditorPanel.tsx` - StatDisplayWidget in componentRegistry

## 🎯 **Erwartetes Ergebnis:**

Nach diesem Fix sollten beide Komponenten sichtbar und testbar sein:
- **CalculateStatNode** → Logic Graph → Game Logic Category
- **StatDisplayWidget** → UI Editor → Funktionen (Visuale Komponenten) Category

Das Widget-Node Communication Pattern ist etabliert und ready für User Testing!
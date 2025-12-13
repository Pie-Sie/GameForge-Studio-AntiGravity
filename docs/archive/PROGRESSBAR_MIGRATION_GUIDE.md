# ProgressBar Widget Migration - Browser Console Script

## Problem
Existing ProgressBar widgets haben alte Props-Schema (5 properties).  
Neues Manifest hat 11 properties, aber existing widgets wurden nicht migriert.

## Lösung 1: Widget löschen + neu erstellen (EMPFOHLEN)
1. Altes ProgressBar Widget im UI Editor löschen (Delete Button)
2. Neues ProgressBar aus Library ziehen (Layout Kategorie)
3. Neues Widget hat automatisch 11 Properties aus Manifest ✅

## Lösung 2: Browser Console Migration Script

**Führe diesen Code in der Browser Console aus (F12 → Console Tab):**

```javascript
// ProgressBar Widget Migration Script
(function migrateProgressBarWidgets() {
    console.log('🔄 Migrating ProgressBar widgets to new schema...\n');
    
    // Load layout from localStorage
    const layoutStr = localStorage.getItem('ui-editor-layout');
    if (!layoutStr) {
        console.log('❌ No layout found in localStorage');
        return;
    }
    
    const layout = JSON.parse(layoutStr);
    let migratedCount = 0;
    let totalProgressBars = 0;
    
    // New default props (11 properties)
    const newDefaultProps = {
        nodeMode: 'manual',
        combinedNodeId: '',
        currentValueNodeId: '',
        maxValueNodeId: '',
        calculationMethod: 'percentage',
        currentValue: 50,
        minValue: 0,
        maxValue: 100,
        label: '',
        showPercentage: true,
        barHeight: '20px'
    };
    
    // Iterate through all sections and columns
    layout.sections.forEach((section) => {
        section.columns.forEach((column) => {
            column.widgets.forEach((widget) => {
                if (widget.componentType === 'progress-bar') {
                    totalProgressBars++;
                    
                    console.log(`📊 Widget ${widget.id}:`);
                    console.log(`   Old props:`, Object.keys(widget.props));
                    
                    // Migrate old props to new schema
                    const migratedProps = { ...newDefaultProps };
                    
                    // Map old property names to new schema
                    if (widget.props.nodeId !== undefined) {
                        migratedProps.combinedNodeId = widget.props.nodeId;
                        migratedProps.nodeMode = 'combined'; // Assume combined if nodeId exists
                    }
                    if (widget.props.label !== undefined) {
                        migratedProps.label = widget.props.label;
                    }
                    if (widget.props.showPercentage !== undefined) {
                        migratedProps.showPercentage = widget.props.showPercentage;
                    }
                    if (widget.props.minValue !== undefined) {
                        migratedProps.minValue = widget.props.minValue;
                    }
                    if (widget.props.maxValue !== undefined) {
                        migratedProps.maxValue = widget.props.maxValue;
                    }
                    if (widget.props.currentValue !== undefined) {
                        migratedProps.currentValue = widget.props.currentValue;
                    }
                    
                    // Update widget props
                    widget.props = migratedProps;
                    
                    console.log(`   ✅ Migrated to:`, Object.keys(migratedProps));
                    console.log(`   🎯 NodeMode: ${migratedProps.nodeMode}\n`);
                    
                    migratedCount++;
                }
            });
        });
    });
    
    // Save updated layout
    if (migratedCount > 0) {
        localStorage.setItem('ui-editor-layout', JSON.stringify(layout));
        console.log(`\n✅ Migration complete!`);
        console.log(`   📊 Total ProgressBar widgets: ${totalProgressBars}`);
        console.log(`   ✅ Migrated: ${migratedCount}`);
        console.log(`\n🔄 Please refresh the page (F5) to see changes.`);
    } else {
        console.log(`\n✅ No ProgressBar widgets found to migrate.`);
    }
})();
```

## Nach Migration
1. **Seite neu laden (F5)**
2. **UI Editor öffnen**
3. **ProgressBar Widget auswählen**
4. **Inspector prüfen → sollte jetzt 11 Properties zeigen:**
   - nodeMode (dropdown)
   - combinedNodeId
   - currentValueNodeId
   - maxValueNodeId
   - calculationMethod (dropdown)
   - currentValue
   - minValue
   - maxValue
   - label
   - showPercentage
   - barHeight

## Warum passiert das?
- Widgets werden beim Drop mit `defaultProps` aus Manifest erstellt
- Widget-Props werden in localStorage gespeichert
- **Wenn Manifest sich ändert, werden existing widgets NICHT automatisch aktualisiert**
- Inspector zeigt Props aus localStorage, nicht aus Manifest

## Zukünftige Vermeidung
- **TODO:** Version-Check System implementieren
- **TODO:** Auto-Migration bei Manifest-Changes
- **TODO:** Widget-Props-Schema-Version in localStorage speichern

/**
 * QUICK TEST GUIDE: Save/Load Function System
 * 
 * Problem: User erstellt Nodes OHNE Group → Save findet keine Nodes
 * Solution: Nodes MÜSSEN in Group sein BEVOR Save
 * 
 * WORKFLOW (SCHRITT-FÜR-SCHRITT):
 */

// ============================================
// TEST SETUP (im Logic Graph Editor)
// ============================================

// SCHRITT 1: Nodes erstellen
// - Erstelle 2-3 Nodes (CounterNode, AddNode, etc.)
// - Positioniere sie nebeneinander

// SCHRITT 2: Nodes selektieren
// - Halte SHIFT + Klicke auf jede Node (Multi-Select)
// - ODER: Drag-Box um alle Nodes ziehen

// SCHRITT 3: Group erstellen (KRITISCH!) - FIX: Jetzt verfügbar!
// - Rechtsklick auf Canvas → "📦 Create Group (X nodes)" Button erscheint
// - Dialog öffnet sich: Group Name eingeben (z.B. "Test Function")
// - Klicke "Create Group" Button oder drücke Enter
// - Group Box erscheint um selektierte Nodes
// - LayersPanel zeigt neue Group an

// SCHRITT 4: Verify Group
// - Group Box erscheint um Nodes
// - LayersPanel zeigt Group an

// ============================================
// TEST SAVE
// ============================================

// SCHRITT 5: Save Dialog öffnen
// - Klicke 💾 Save Button (Toolbar)

// SCHRITT 6: Group auswählen
// - Dropdown zeigt "Test Function" Group
// - Wähle Group aus

// SCHRITT 7: Function Details eingeben
// - Function Name: "test-save-load"
// - Description: "Testing node config save/load"
// - Klicke "Save Function" Button

// SCHRITT 8: Verify Save
// - Success Toast erscheint: "✅ Function saved: test-save-load"
// - Console Check:
console.log('[TEST] Verify save:');
const savedData = JSON.parse(localStorage.getItem('gfs-function:default-project:test-save-load'));
console.log('  - Saved nodes count:', savedData?.nodes?.length || 0);
console.log('  - Saved connections count:', savedData?.connections?.length || 0);
console.log('  - Group nodeIds count:', savedData?.group?.nodeIds?.length || 0);

// ❌ WENN savedData.nodes.length === 0:
//    → Group hat keine Nodes zugeordnet
//    → WIEDERHOLE Schritt 3 (Group MUSS Nodes enthalten!)

// ============================================
// TEST LOAD
// ============================================

// SCHRITT 9: Canvas leeren
// - Selektiere alle Nodes (Strg+A)
// - Delete (Entf Taste)
// - Canvas sollte leer sein

// SCHRITT 10: Load Dialog öffnen
// - Klicke 📂 Load Button (Toolbar)
// - Function Card "test-save-load" erscheint

// SCHRITT 11: Function laden
// - Klicke auf "test-save-load" Card
// - Success Toast erscheint: "✅ Function loaded: test-save-load"

// SCHRITT 12: Verify Load
// - Nodes erscheinen an Original-Positionen
// - Group Box wird visualisiert
// - Console Check:
console.log('[TEST] Verify load:');
const graph = (window as any).__GAMEFORGE_GRAPH__;
if (graph) {
    console.log('  - Loaded nodes count:', graph.nodes.size);
    console.log('  - Loaded connections count:', graph.connections.size);
    
    // Check if node config restored
    const nodes = Array.from(graph.nodes.values());
    if (nodes.length > 0) {
        const firstNode = nodes[0] as any;
        console.log('  - First node config:', {
            type: firstNode.type,
            config: firstNode.config,
            operation: firstNode.operation,
            initialValue: firstNode.initialValue,
        });
    }
}

// ✅ SUCCESS CRITERIA:
//    - graph.nodes.size === savedData.nodes.length
//    - Node config properties restored (operation, initialValue, etc.)
//    - Group visible in LayersPanel

// ============================================
// TROUBLESHOOTING
// ============================================

// PROBLEM: "data.nodes is null"
// → Group erstellt OHNE Nodes zu selektieren
// → FIX: Delete Group, selektiere Nodes DANN Create Group

// PROBLEM: "createNode failed"
// → Node-Type nicht in nodeFactory registriert
// → FIX: Verwende nur registrierte Nodes (CounterNode, AddNode, CalculateStatNode)

// PROBLEM: "No nodes loaded"
// → createNode() returned undefined (Node-Type unknown)
// → CHECK Console: "[nodeFactory] Node type 'X' not found in registry"

// PROBLEM: "Config not restored"
// → Node wurde mit createNode() erstellt (neue Instanz, keine config)
// → FIX: (Already implemented - config should restore automatically)

// ============================================
// KNOWN LIMITATIONS (Phase 0A)
// ============================================

// - ValueNode existiert NOCH NICHT (Phase 1.X geplant)
// - Keine Inspector-based Config-Editing (UI folgt später)
// - Keine Asset-Creation aus Functions (Phase 2)

console.log('[TEST GUIDE] Ready for testing!');

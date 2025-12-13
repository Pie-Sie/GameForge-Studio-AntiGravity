/**
 * AUTO-QA: Connection State Diagnostic
 * 
 * Copy-paste this entire script into browser console to diagnose connection issues
 * 
 * Usage: 
 * 1. Open http://localhost:3000
 * 2. Open DevTools (F12)
 * 3. Paste this script
 * 4. Share the output with the AI assistant
 */

(function diagnoseConnections() {
    console.log('\n%c=== CONNECTION DIAGNOSTIC v1.0 ===', 'background: #2196F3; color: white; padding: 4px 8px; font-weight: bold;');

    const graph = window.GameForge?.graph;
    const projectId = 'default-project';
    // FIXED: Use correct localStorage key format: layerLibrary_${projectId}
    const layerLibraryKey = `layerLibrary_${projectId}`;
    const layerLibraryData = localStorage.getItem(layerLibraryKey);

    // Also try alternate keys
    const altKey1 = `layer-library-${projectId}`;
    const altKey2 = 'layerLibrary_default';
    console.log('  Trying keys:');
    console.log('    - Primary:', layerLibraryKey, localStorage.getItem(layerLibraryKey) ? '✅' : '❌');
    console.log('    - Alt 1:', altKey1, localStorage.getItem(altKey1) ? '✅' : '❌');
    console.log('    - Alt 2:', altKey2, localStorage.getItem(altKey2) ? '✅' : '❌');

    // List all localStorage keys containing 'layer'
    const allLayerKeys = Object.keys(localStorage).filter(k => k.toLowerCase().includes('layer'));
    console.log('    - All layer* keys:', allLayerKeys);

    // 1. CHECK GRAPH STATE
    console.log('\n%c1. GRAPH STATE', 'color: #4CAF50; font-weight: bold;');
    if (graph) {
        console.log('  ✅ Graph available');
        console.log('  📊 Nodes count:', graph.nodes?.size || 0);
        console.log('  🔗 Connections count:', graph.connections?.size || 0);

        if (graph.connections?.size > 0) {
            console.log('  Connections:');
            graph.connections.forEach((conn, id) => {
                const fromNode = graph.nodes.get(conn.fromNodeId);
                const toNode = graph.nodes.get(conn.toNodeId);
                console.log(`    - ${id.substring(0, 8)}... : ${conn.fromNodeId?.substring(0, 8)}(${fromNode ? '✅' : '❌'}) → ${conn.toNodeId?.substring(0, 8)}(${toNode ? '✅' : '❌'})`);
            });
        }

        if (graph.nodes?.size > 0) {
            console.log('  Nodes:');
            graph.nodes.forEach((node, id) => {
                console.log(`    - ${id.substring(0, 8)}... : ${node.nodeType || 'Unknown'} at (${node.x?.toFixed(0)}, ${node.y?.toFixed(0)})`);
            });
        }
    } else {
        console.log('  ❌ Graph NOT available at window.GameForge.graph');
    }

    // 2. CHECK LAYER LIBRARY PERSISTENCE
    console.log('\n%c2. LAYER LIBRARY PERSISTENCE', 'color: #FF9800; font-weight: bold;');
    if (layerLibraryData) {
        try {
            const data = JSON.parse(layerLibraryData);
            const items = data.items || [];
            const groups = items.filter(i => i.type === 'group');
            const nodes = items.filter(i => i.type === 'node');

            console.log('  ✅ LayerLibrary found');
            console.log('  📊 Total items:', items.length);
            console.log('  📦 Groups:', groups.length);
            console.log('  🔵 Nodes:', nodes.length);

            groups.forEach(g => {
                const gd = g.metadata?.groupData || {};
                console.log(`\n  Group: "${g.name}" (${g.id.substring(0, 20)}...)`);
                console.log(`    - isLoaded: ${g.metadata?.isLoaded}`);
                console.log(`    - nodeIds (layer): ${gd.nodeIds?.length || 0}`);
                console.log(`    - canvasNodeIds: ${gd.canvasNodeIds?.length || 0}`);
                console.log(`    - connections: ${gd.connections?.length || 0}`);

                if (gd.connections?.length > 0) {
                    console.log('    Saved connections:');
                    gd.connections.forEach(c => {
                        console.log(`      - ${c.id?.substring(0, 8)}... : ${c.fromNodeId?.substring(0, 8)} → ${c.toNodeId?.substring(0, 8)} (${c.fromPortId} → ${c.toPortId})`);
                    });
                }

                if (gd.canvasNodeIds?.length > 0) {
                    console.log('    Saved canvasNodeIds:');
                    gd.canvasNodeIds.forEach(id => console.log(`      - ${id.substring(0, 8)}...`));
                }
            });

        } catch (e) {
            console.log('  ❌ Failed to parse LayerLibrary:', e.message);
        }
    } else {
        console.log('  ❌ LayerLibrary NOT found in localStorage');
    }

    // 3. CHECK CANVAS SESSION MAPPINGS
    console.log('\n%c3. CANVAS SESSION MAPPINGS', 'color: #9C27B0; font-weight: bold;');
    const canvasSession = window.GameForge?.canvasSession || window.__GAMEFORGE_CANVAS_SESSION__;
    if (canvasSession) {
        console.log('  ✅ CanvasSessionService available');
        // Try to access internal state
        const mappings = canvasSession.layerToCanvasMap || canvasSession._layerToCanvasMap;
        if (mappings) {
            console.log('  Layer → Canvas mappings:', mappings.size);
        }
    } else {
        console.log('  ⚠️ CanvasSessionService not exposed on window');
    }

    // 4. DIAGNOSIS
    console.log('\n%c4. DIAGNOSIS', 'color: #E91E63; font-weight: bold;');

    const graphConnCount = graph?.connections?.size || 0;
    let savedConnCount = 0;
    if (layerLibraryData) {
        try {
            const data = JSON.parse(layerLibraryData);
            data.items?.filter(i => i.type === 'group').forEach(g => {
                savedConnCount += g.metadata?.groupData?.connections?.length || 0;
            });
        } catch (e) { }
    }

    if (graphConnCount === 0 && savedConnCount > 0) {
        console.log('  🔴 PROBLEM: Connections saved but NOT in graph!');
        console.log('     → Connections are persisted but not being restored');
        console.log('     → Check CanvasSessionService.loadGroupItem() logic');
    } else if (graphConnCount > 0 && savedConnCount === 0) {
        console.log('  🟡 WARNING: Connections in graph but NOT saved');
        console.log('     → Will be lost on reload');
    } else if (graphConnCount === 0 && savedConnCount === 0) {
        console.log('  ⚪ No connections anywhere');
    } else {
        console.log('  🟢 Connections exist in both places');
        console.log(`     Graph: ${graphConnCount}, Saved: ${savedConnCount}`);
    }

    console.log('\n%c=== END DIAGNOSTIC ===', 'background: #2196F3; color: white; padding: 4px 8px; font-weight: bold;');

    return {
        graphNodes: graph?.nodes?.size || 0,
        graphConnections: graphConnCount,
        savedConnections: savedConnCount
    };
})();

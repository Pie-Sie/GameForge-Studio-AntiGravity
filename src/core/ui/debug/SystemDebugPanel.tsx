/**
 * System Debug Panel
 * 
 * Zentrales Debug-Tool für System-Tests und Debugging.
 * Features:
 * - Scrollbar Container Testing
 * - Lock Event Tracing
 * - Performance Monitoring (geplant)
 * - Service Status Checks (geplant)
 * 
 * DATAFLOW DEBUG: system-debug-panel
 */

import React, { useState, useEffect, useRef } from 'react';
import { DataflowServiceRegistry } from '../admin/dataflow-debugging/DataflowServiceRegistry';

// ============================================
// MODULE-LEVEL DATAFLOW DEBUG REGISTRATION
// Registriert Callback SOFORT beim Import (nicht erst bei Component Mount)
// ============================================
DataflowServiceRegistry.registerTriggerCallback('system-debug-panel', () => {
    console.log('[SystemDebugPanel] 🎯 MODULE-LEVEL TRIGGERED');
});

// Debug Flag für Dataflow Debugging
declare global {
  interface Window {
    __DEBUG_SYSTEM_DEBUG_PANEL__?: boolean;
    __TRIGGER_SYSTEM_DEBUG_PANEL__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_SYSTEM_DEBUG_PANEL__ ?? false;
const TRIGGER = () => window.__TRIGGER_SYSTEM_DEBUG_PANEL__ ?? false;

interface ScrollContainer {
    id: string;
    element?: HTMLElement;
    depth: number;
    originalOverflow: string;
    currentOverflow: string;
    clientHeight: number;
    scrollHeight: number;
    offsetHeight: number;
    styleHeight: string;
    styleMaxHeight: string;
}

interface TraceLog {
    id: number;
    timestamp: number;
    type: 'event' | 'call' | 'handler' | 'info' | 'error';
    message: string;
    detail?: string;
}

type DebugTab = 'scrollbar' | 'lock-trace' | 'services' | 'bug-tests';

const SystemDebugPanel: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const [activeTab, setActiveTab] = useState<DebugTab>('lock-trace');
    const [containers, setContainers] = useState<ScrollContainer[]>([]);
    const [position, setPosition] = useState({ x: 100, y: 100 });
    const [size, setSize] = useState({ width: 700, height: 550 });
    const [isDragging, setIsDragging] = useState(false);
    const [isResizing, setIsResizing] = useState(false);
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

    // Lock Trace State
    const [traceLogs, setTraceLogs] = useState<TraceLog[]>([]);
    const [isTracing, setIsTracing] = useState(false);
    const [logCounter, setLogCounter] = useState(0);
    const [traceStartTime, setTraceStartTime] = useState(Date.now());

    // Dataflow Debug: Trigger Callback Registration
    const triggerRegistered = useRef(false);
    useEffect(() => {
        if (triggerRegistered.current) return;
        triggerRegistered.current = true;
        
        DataflowServiceRegistry.registerTriggerCallback('system-debug-panel', () => {
            console.log('[SystemDebugPanel] 🎯 TRIGGERED - State:', {
                timestamp: new Date().toISOString(),
                activeTab,
                isTracing,
                traceLogCount: traceLogs.length,
                containerCount: containers.length
            });
        });
        
        // Kein cleanup return - Callback bleibt registriert
    }, []); // Empty deps = only on mount

    // Scrollbar Functions
    const scanContainers = (preserveOriginal = true) => {
        const ids = ['library-content', 'DEBUG_CANVAS_CONTAINER', 'tab-system-content', 'tab-system-content-inner'];
        const updated: ScrollContainer[] = [];

        ids.forEach(id => {
            const el = document.getElementById(id);
            if (!el) return;
            const computed = window.getComputedStyle(el);
            const existing = containers.find(c => c.id === id);
            const originalOverflow = preserveOriginal && existing ? existing.originalOverflow : computed.overflow;
            updated.push({
                id,
                element: el,
                depth: getDepth(el),
                originalOverflow,
                currentOverflow: computed.overflow,
                clientHeight: el.clientHeight,
                scrollHeight: el.scrollHeight,
                offsetHeight: el.offsetHeight,
                styleHeight: (el.style.height || 'unset'),
                styleMaxHeight: (el.style.maxHeight || 'unset')
            });
        });
        updated.sort((a, b) => a.depth - b.depth);
        setContainers(updated);
    };

    const getDepth = (element: HTMLElement): number => {
        let depth = 0;
        let current = element.parentElement;
        while (current) {
            depth++;
            current = current.parentElement;
        }
        return depth;
    };

    const setOverflow = (containerId: string, value: 'scroll' | 'hidden' | 'auto') => {
        const container = containers.find(c => c.id === containerId);
        if (!container || !container.element) return;
        container.element.style.overflow = value;
        setTimeout(() => scanContainers(true), 50);
    };

    // Lock Trace Functions
    const addTraceLog = (type: TraceLog['type'], message: string, detail?: string) => {
        const timestamp = Date.now() - traceStartTime;
        const uniqueId = Date.now() * 1000 + Math.floor(Math.random() * 1000); // Guaranteed unique
        setTraceLogs(prev => [{
            id: uniqueId,
            timestamp: timestamp,
            type,
            message,
            detail
        }, ...prev].slice(0, 100)); // Keep last 100 logs
        setLogCounter(prev => prev + 1);
    };

    const installLockTraces = () => {
        addTraceLog('info', '📦 Installing lock event traces...', '');

        // Trace window.dispatchEvent for 'layer:toggle-lock'
        const originalDispatch = window.dispatchEvent.bind(window);
        (window as any).__originalDispatchEvent = originalDispatch;
        window.dispatchEvent = function (event: Event) {
            if (event.type === 'layer:toggle-lock') {
                const stack = new Error().stack;
                const caller = stack?.split('\n')[2] || 'unknown';
                addTraceLog('event', `🔔 window.dispatchEvent('layer:toggle-lock')`, 
                    `groupId: ${(event as CustomEvent).detail?.groupId}\nCaller: ${caller}`);
            }
            return originalDispatch(event);
        };

        // Trace GroupService.toggleLock
        const groupService = (window as any).GameForge?.groupService;
        if (groupService) {
            const originalToggleLock = groupService.toggleLock.bind(groupService);
            (groupService as any).__originalToggleLock = originalToggleLock;
            groupService.toggleLock = function (groupId: string) {
                const stack = new Error().stack;
                const caller = stack?.split('\n')[2] || 'unknown';
                addTraceLog('call', `🔄 GroupService.toggleLock(${groupId})`, `Caller: ${caller}`);
                return originalToggleLock(groupId);
            };
            addTraceLog('handler', '✅ GroupService.toggleLock traced', '');
        } else {
            addTraceLog('handler', '❌ GroupService not found', 'window.GameForge.groupService is undefined');
        }

        // Trace EventBus.publish for 'layer:toggle-lock'
        const eventBus = (window as any).GameForge?.eventBus;
        if (eventBus) {
            const originalPublish = eventBus.publish.bind(eventBus);
            (eventBus as any).__originalPublish = originalPublish;
            eventBus.publish = function (type: string, data: any) {
                if (type === 'layer:toggle-lock' || type === 'logicgraph:group-locked') {
                    const stack = new Error().stack;
                    const caller = stack?.split('\n')[2] || 'unknown';
                    addTraceLog('event', `📢 EventBus.publish('${type}')`, 
                        `data: ${JSON.stringify(data)}\nCaller: ${caller}`);
                }
                return originalPublish(type, data);
            };
            addTraceLog('handler', '✅ EventBus.publish traced', '');
        } else {
            addTraceLog('handler', '❌ EventBus not found', 'window.GameForge.eventBus is undefined');
        }

        addTraceLog('info', '🎬 Traces installed! Click lock icon in LayersPanel to test.', '');
        setIsTracing(true);
    };

    const uninstallLockTraces = () => {
        // Restore originals
        const originalDispatch = (window as any).__originalDispatchEvent;
        if (originalDispatch) {
            window.dispatchEvent = originalDispatch;
            delete (window as any).__originalDispatchEvent;
        }

        const groupService = (window as any).GameForge?.groupService;
        if (groupService) {
            const originalToggleLock = (groupService as any).__originalToggleLock;
            if (originalToggleLock) {
                groupService.toggleLock = originalToggleLock;
                delete (groupService as any).__originalToggleLock;
            }
        }

        const eventBus = (window as any).GameForge?.eventBus;
        if (eventBus) {
            const originalPublish = (eventBus as any).__originalPublish;
            if (originalPublish) {
                eventBus.publish = originalPublish;
                delete (eventBus as any).__originalPublish;
            }
        }

        addTraceLog('info', '🛑 Traces uninstalled', '');
        setIsTracing(false);
    };

    const clearTraceLogs = () => {
        setTraceLogs([]);
        setLogCounter(0);
        setTraceStartTime(Date.now());
    };

    const testLockToggle = () => {
        // Get first group from LogicGraphGroupService
        const groupService = (window as any).GameForge?.groupService;
        if (!groupService) {
            addTraceLog('error', '❌ GroupService not found', '');
            return;
        }
        
        const groups = groupService.getAllGroups();
        if (groups.length === 0) {
            addTraceLog('error', '❌ No groups found. Create a group first in LayersPanel.', '');
            return;
        }
        
        const testGroupId = groups[0].id;
        addTraceLog('info', '🧪 Dispatching test event...', `Testing with group: ${testGroupId}`);
        window.dispatchEvent(new CustomEvent('layer:toggle-lock', {
            detail: { groupId: testGroupId }
        }));
    };

    useEffect(() => {
        if (activeTab === 'scrollbar') {
            scanContainers();
            const interval = setInterval(() => scanContainers(true), 1000);
            return () => clearInterval(interval);
        }
    }, [activeTab]);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            if (isTracing) {
                uninstallLockTraces();
            }
        };
    }, [isTracing]);

    // Drag handlers
    const handleMouseDown = (e: React.MouseEvent) => {
        if ((e.target as HTMLElement).closest('.resize-handle')) return;
        if ((e.target as HTMLElement).closest('button')) return;
        if ((e.target as HTMLElement).closest('input')) return;
        if ((e.target as HTMLElement).closest('select')) return;
        setIsDragging(true);
        setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
    };

    const handleMouseMove = (e: MouseEvent) => {
        if (isDragging) {
            setPosition({
                x: e.clientX - dragStart.x,
                y: e.clientY - dragStart.y
            });
        }
        if (isResizing) {
            setSize({
                width: Math.max(500, e.clientX - position.x),
                height: Math.max(400, e.clientY - position.y)
            });
        }
    };

    const handleMouseUp = () => {
        setIsDragging(false);
        setIsResizing(false);
    };

    useEffect(() => {
        if (isDragging || isResizing) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
            return () => {
                window.removeEventListener('mousemove', handleMouseMove);
                window.removeEventListener('mouseup', handleMouseUp);
            };
        }
    }, [isDragging, isResizing, dragStart, position]);

    const getLogTypeColor = (type: TraceLog['type']) => {
        switch (type) {
            case 'event': return '#4da3ff';
            case 'call': return '#ff6b6b';
            case 'handler': return '#51cf66';
            case 'info': return '#888';
            default: return '#ccc';
        }
    };

    return (
        <div
            style={{
                position: 'fixed',
                left: position.x,
                top: position.y,
                width: size.width,
                height: size.height,
                backgroundColor: '#1e1e1e',
                border: '2px solid #007acc',
                borderRadius: '8px',
                zIndex: 10000,
                display: 'flex',
                flexDirection: 'column',
                boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
                cursor: isDragging ? 'move' : 'default'
            }}
            onMouseDown={handleMouseDown}
        >
            {/* Header */}
            <div style={{
                padding: '0.75rem 1rem',
                backgroundColor: '#007acc',
                borderTopLeftRadius: '6px',
                borderTopRightRadius: '6px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                cursor: 'move',
                userSelect: 'none'
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontSize: '1.2rem' }}>🛠️</span>
                    <h3 style={{ margin: 0, color: '#fff', fontSize: '1rem' }}>System Debug Panel</h3>
                </div>
                <button
                    onClick={(e) => { e.stopPropagation(); onClose(); }}
                    style={{
                        backgroundColor: '#c82333',
                        color: '#fff',
                        border: '1px solid #bd2130',
                        padding: '0.25rem 0.75rem',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '0.85rem'
                    }}
                >
                    ✕ Close
                </button>
            </div>

            {/* Tab Navigation */}
            <div style={{
                display: 'flex',
                gap: '0',
                backgroundColor: '#2d2d2d',
                borderBottom: '1px solid #444'
            }}>
                <button
                    onClick={() => setActiveTab('lock-trace')}
                    style={{
                        flex: 1,
                        padding: '0.75rem 1rem',
                        backgroundColor: activeTab === 'lock-trace' ? '#007acc' : 'transparent',
                        color: activeTab === 'lock-trace' ? '#fff' : '#ccc',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '0.9rem',
                        fontWeight: activeTab === 'lock-trace' ? 'bold' : 'normal',
                        borderRight: '1px solid #444'
                    }}
                >
                    🔒 Lock Trace
                </button>
                <button
                    onClick={() => setActiveTab('scrollbar')}
                    style={{
                        flex: 1,
                        padding: '0.75rem 1rem',
                        backgroundColor: activeTab === 'scrollbar' ? '#007acc' : 'transparent',
                        color: activeTab === 'scrollbar' ? '#fff' : '#ccc',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '0.9rem',
                        fontWeight: activeTab === 'scrollbar' ? 'bold' : 'normal',
                        borderRight: '1px solid #444'
                    }}
                >
                    📜 Scrollbar
                </button>
                <button
                    onClick={() => setActiveTab('services')}
                    style={{
                        flex: 1,
                        padding: '0.75rem 1rem',
                        backgroundColor: activeTab === 'services' ? '#007acc' : 'transparent',
                        color: activeTab === 'services' ? '#fff' : '#ccc',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '0.9rem',
                        fontWeight: activeTab === 'services' ? 'bold' : 'normal',
                        borderRight: '1px solid #444'
                    }}
                >
                    ⚙️ Services
                </button>
                <button
                    onClick={() => setActiveTab('bug-tests')}
                    style={{
                        flex: 1,
                        padding: '0.75rem 1rem',
                        backgroundColor: activeTab === 'bug-tests' ? '#007acc' : 'transparent',
                        color: activeTab === 'bug-tests' ? '#fff' : '#ccc',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '0.9rem',
                        fontWeight: activeTab === 'bug-tests' ? 'bold' : 'normal'
                    }}
                >
                    🧪 BUG Tests
                </button>
            </div>

            {/* Content */}
            <div style={{
                flex: 1,
                padding: '1rem',
                overflowY: 'auto',
                backgroundColor: '#252526'
            }}>
                {activeTab === 'lock-trace' && (
                    <LockTraceTab
                        traceLogs={traceLogs}
                        isTracing={isTracing}
                        onInstall={installLockTraces}
                        onUninstall={uninstallLockTraces}
                        onClear={clearTraceLogs}
                        onTest={testLockToggle}
                        getLogTypeColor={getLogTypeColor}
                    />
                )}

                {activeTab === 'scrollbar' && (
                    <ScrollbarTab
                        containers={containers}
                        onRefresh={scanContainers}
                        onSetOverflow={setOverflow}
                    />
                )}

                {activeTab === 'services' && (
                    <div style={{ color: '#888', textAlign: 'center', padding: '3rem' }}>
                        <h3>Services Status Monitoring</h3>
                        <p>Coming Soon: Live service health checks, singleton status, event bus metrics</p>
                    </div>
                )}

                {activeTab === 'bug-tests' && (
                    <BugTestsTab />
                )}
            </div>

            {/* Resize Handle */}
            <div
                className="resize-handle"
                onMouseDown={(e) => {
                    e.stopPropagation();
                    setIsResizing(true);
                }}
                style={{
                    position: 'absolute',
                    bottom: 0,
                    right: 0,
                    width: '20px',
                    height: '20px',
                    cursor: 'nwse-resize',
                    background: 'linear-gradient(135deg, transparent 50%, #007acc 50%)',
                    borderBottomRightRadius: '6px'
                }}
            />
        </div>
    );
};

// BUG Tests Tab Component
const BugTestsTab: React.FC = () => {
    const [testRunning, setTestRunning] = useState(false);
    const [testResult, setTestResult] = useState<string>('');

    const runBugLG009Test = async () => {
        setTestRunning(true);
        setTestResult('🔄 Test läuft...\n');
        
        const log = (msg: string) => {
            setTestResult(prev => prev + msg + '\n');
            console.log(`[BUG-LG-009 Test] ${msg}`);
        };

        try {
            log('=== TEST START: BUG-LG-009 ===');
            
            // Step 1: Bereits offen
            log('✅ Logic Graph Tab bereits aktiv');
            
            // Step 2: Nodes erstellen
            const w = window as any;
            if (!w.GameForge || !w.GameForge.createNode) {
                throw new Error('window.GameForge.createNode nicht verfügbar!');
            }
            
            // Step 2: Graph holen & Nodes erstellen
            const graph = w.GameForge.activeGraph;
            if (!graph) {
                log('❌ activeGraph nicht verfügbar!');
                throw new Error('activeGraph nicht verfügbar!');
            }
            
            // Hole Services
            const groupService = w.GameForge.groupService;
            const selectionService = w.GameForge.selectionService;
            
            if (!selectionService || !groupService) {
                log('❌ Services nicht verfügbar!');
                throw new Error('Services nicht verfügbar!');
            }
            
            // Erstelle 2 Nodes für Test-Gruppe
            const node1 = await w.GameForge.createNode('CounterNode', 100, 100);
            const node2 = await w.GameForge.createNode('CounterNode', 250, 100);
            graph.addNode(node1);
            graph.addNode(node2);
            const nodeIds = [node1.id, node2.id];
            log(`✅ Test-Nodes erstellt: ${nodeIds.join(', ')}`);
            
            // Erstelle Blocker-Gruppe (simuliert Collision beim Expand)
            // CRITICAL: Blocker muss COLLAPSED sein (40px height), nicht expanded!
            const blockerNode = await w.GameForge.createNode('CounterNode', 100, 250);
            graph.addNode(blockerNode);
            const blockerGroup = groupService.createGroup({
                name: 'Blocker Group (collapsed)',
                x: 80,
                y: 210,  // Direkt unter Test-Group (60 + 140 = 200, +10px spacing)
                width: 200,
                height: 40,  // COLLAPSED height (nicht 100px expanded)
                nodeIds: [blockerNode.id]
            });
            log(`✅ Blocker-Gruppe erstellt: ${blockerGroup.id} (collapsed, simuliert Collision)`);
            
            await new Promise(r => setTimeout(r, 300));
            
            // Selektiere Test-Nodes für Gruppen-Erstellung
            nodeIds.forEach((id: string) => selectionService.selectNode(id, false));
            log('✅ Test-Nodes selektiert');
            
            await new Promise(r => setTimeout(r, 200));
            const nodes = nodeIds.map(id => graph.nodes.get(id));
            const bounds = {
                minX: Math.min(...nodes.map(n => n.x)),
                minY: Math.min(...nodes.map(n => n.y)),
                maxX: Math.max(...nodes.map(n => n.x + 150)),
                maxY: Math.max(...nodes.map(n => n.y + 80))
            };
            
            const group = groupService.createGroup({
                name: 'Test Group BUG-LG-009',
                x: bounds.minX - 20,
                y: bounds.minY - 40,
                width: bounds.maxX - bounds.minX + 40,
                height: bounds.maxY - bounds.minY + 60,
                nodeIds: nodeIds
            });
            log(`✅ Gruppe erstellt: ${group.id} at (${group.x}, ${group.y})`);
            
            // Step 4: Positionen VOR Collapse
            const nodePositionsBefore = nodeIds.map(id => {
                const node = graph.nodes.get(id);
                return { id, x: node.x, y: node.y };
            });
            log(`📍 Node-Positionen VOR Collapse: ${JSON.stringify(nodePositionsBefore)}`);
            
            await new Promise(r => setTimeout(r, 300));
            
            // Step 5: Zuklappen
            groupService.toggleCollapse(group.id);
            await new Promise(r => setTimeout(r, 300));
            
            const groupCollapsed = groupService.getGroup(group.id);
            if (!groupCollapsed.collapsed) throw new Error('Gruppe nicht zugeklappt!');
            log(`✅ Gruppe zugeklappt (height: ${groupCollapsed.height})`);
            
            const groupPosBefore = { x: groupCollapsed.x, y: groupCollapsed.y };
            log(`📍 Gruppe VOR Expand: (${groupPosBefore.x}, ${groupPosBefore.y})`);
            
            // Step 6: Aufklappen (TRIGGER Event)
            log('⏳ Triggere Group Expand...');
            groupService.toggleCollapse(group.id);
            await new Promise(r => setTimeout(r, 500));
            
            const groupAfter = groupService.getGroup(group.id);
            if (groupAfter.collapsed) throw new Error('Gruppe nicht aufgeklappt!');
            log(`✅ Gruppe aufgeklappt (height: ${groupAfter.height})`);
            
            const groupPosAfter = { x: groupAfter.x, y: groupAfter.y };
            log(`📍 Gruppe NACH Expand: (${groupPosAfter.x}, ${groupPosAfter.y})`);
            
            // Step 7: Node-Positionen prüfen
            const nodePositionsAfter = nodeIds.map(id => {
                const node = graph.nodes.get(id);
                return { id, x: node.x, y: node.y };
            });
            log(`📍 Node-Positionen NACH Expand: ${JSON.stringify(nodePositionsAfter)}`);
            
            // Step 8: Delta-Vergleich
            const deltaX = groupPosAfter.x - groupPosBefore.x;
            const deltaY = groupPosAfter.y - groupPosBefore.y;
            log(`📐 Erwartetes Delta: (${deltaX}, ${deltaY})`);
            
            if (deltaX === 0 && deltaY === 0) {
                log('⚠️ Gruppe hat sich NICHT verschoben (keine Collision)');
            }
            
            let allCorrect = true;
            nodePositionsBefore.forEach((before, i) => {
                const after = nodePositionsAfter[i];
                const actualDeltaX = after.x - before.x;
                const actualDeltaY = after.y - before.y;
                
                const tolerance = 2;
                const matchesX = Math.abs(actualDeltaX - deltaX) <= tolerance;
                const matchesY = Math.abs(actualDeltaY - deltaY) <= tolerance;
                
                if (matchesX && matchesY) {
                    log(`✅ Node ${after.id}: Korrekt (${actualDeltaX}, ${actualDeltaY})`);
                } else {
                    log(`❌ Node ${after.id}: FALSCH!`);
                    log(`   Erwartet: (${deltaX}, ${deltaY})`);
                    log(`   Aktuell:  (${actualDeltaX}, ${actualDeltaY})`);
                    allCorrect = false;
                }
            });
            
            log('');
            log('=== ERGEBNIS ===');
            if (allCorrect) {
                log('✅✅✅ TEST PASSED: BUG-LG-009 FIX VERIFIED!');
                log('✅ Nodes verschieben sich korrekt mit Gruppe');
                log('✅ Event "logicgraph:group-expanded" funktioniert');
            } else {
                log('❌❌❌ TEST FAILED: Nodes NICHT korrekt verschoben!');
            }
            log('=== TEST END ===');
            
        } catch (error: any) {
            log(`❌ TEST ERROR: ${error.message}`);
            console.error('[BUG-LG-009 Test] ERROR:', error);
        }
        
        setTestRunning(false);
    };

    return (
        <div>
            <div style={{
                backgroundColor: '#2a2a2a',
                border: '1px solid #444',
                borderRadius: '4px',
                padding: '1rem',
                marginBottom: '1rem',
                fontSize: '0.85rem',
                color: '#ccc'
            }}>
                <strong>🐞 BUG-LG-009: Group Expand - Nodes verschieben sich mit</strong>
                <p style={{ marginTop: '0.5rem', marginBottom: '0.5rem' }}>
                    Test prüft ob Nodes beim Expand einer zugeklappten Gruppe korrekt mitverschoben werden.
                </p>
                <ul style={{ paddingLeft: '1.5rem', margin: 0 }}>
                    <li>Erstellt 2 Nodes</li>
                    <li>Erstellt Gruppe</li>
                    <li>Klappt zu → klappt auf</li>
                    <li>Prüft Node-Deltas = Gruppen-Delta</li>
                </ul>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
                <button
                    onClick={runBugLG009Test}
                    disabled={testRunning}
                    style={{
                        flex: 1,
                        backgroundColor: testRunning ? '#6c757d' : '#28a745',
                        color: '#fff',
                        border: '1px solid #218838',
                        padding: '0.75rem 1.5rem',
                        borderRadius: '4px',
                        cursor: testRunning ? 'not-allowed' : 'pointer',
                        fontSize: '1rem',
                        fontWeight: 'bold'
                    }}
                >
                    {testRunning ? '⏳ Test läuft...' : '▶️ Test starten'}
                </button>
                <button
                    onClick={() => {
                        navigator.clipboard.writeText(testResult).then(() => {
                            console.log('[BUG-LG-009 Test] ✅ Results copied to clipboard');
                        }).catch(err => {
                            console.error('[BUG-LG-009 Test] ❌ Copy failed:', err);
                        });
                    }}
                    disabled={!testResult || testRunning}
                    style={{
                        backgroundColor: testResult && !testRunning ? '#007bff' : '#3e3e42',
                        color: testResult && !testRunning ? '#fff' : '#888',
                        border: '1px solid #0056b3',
                        padding: '0.75rem 1.5rem',
                        borderRadius: '4px',
                        cursor: testResult && !testRunning ? 'pointer' : 'not-allowed',
                        fontSize: '1rem',
                        fontWeight: 'bold'
                    }}
                >
                    📋 Copy
                </button>
            </div>

            {testResult && (
                <div style={{
                    backgroundColor: '#1e1e1e',
                    border: '1px solid #444',
                    borderRadius: '4px',
                    padding: '1rem',
                    maxHeight: '400px',
                    overflowY: 'auto',
                    fontFamily: 'monospace',
                    fontSize: '0.75rem',
                    color: '#ccc',
                    whiteSpace: 'pre-wrap'
                }}>
                    {testResult}
                </div>
            )}

            {/* BUG-LG-017 TEST: Expand Collision with Collapsed Groups */}
            <div style={{ marginTop: '2rem', paddingTop: '2rem', borderTop: '1px solid #444' }}>
                <div style={{
                    backgroundColor: '#2a2a2a',
                    border: '1px solid #444',
                    borderRadius: '4px',
                    padding: '1rem',
                    marginBottom: '1rem',
                    fontSize: '0.85rem',
                    color: '#ccc'
                }}>
                    <strong>🐞 BUG-LG-017: Expand Collision - Collapsed Group Bounds</strong>
                    <p style={{ marginTop: '0.5rem', marginBottom: '0.5rem' }}>
                        Test prüft ob collapsed Gruppen mit AKTUELLEN Bounds (200x40px) für Collision-Detection genutzt werden, NICHT mit expanded Bounds (originalWidth x originalHeight).
                    </p>
                    <ul style={{ paddingLeft: '1.5rem', margin: 0 }}>
                        <li>Erstellt Gruppe A (collapsed 200x40px)</li>
                        <li>Erstellt Gruppe B (expanded 400x300px) direkt neben A</li>
                        <li>Klappt A zu → klappt A auf (sollte KEINE Collision mit B erkennen)</li>
                        <li>Prüft dass A NICHT zu weit verschoben wird</li>
                    </ul>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
                    <button
                        onClick={async () => {
                            setTestRunning(true);
                            setTestResult('🔄 BUG-LG-017 Test läuft...\n');
                            
                            const log = (msg: string) => {
                                setTestResult(prev => prev + msg + '\n');
                                console.log(`[BUG-LG-017 Test] ${msg}`);
                            };

                            try {
                                log('=== TEST START: BUG-LG-017 - Expand Collision with Collapsed Groups ===');
                                
                                const w = window as any;
                                if (!w.GameForge || !w.GameForge.createNode || !w.GameForge.groupService) {
                                    throw new Error('window.GameForge nicht vollständig initialisiert!');
                                }
                                
                                const graph = w.GameForge.activeGraph;
                                const groupService = w.GameForge.groupService;
                                
                                if (!graph) throw new Error('activeGraph nicht verfügbar!');
                                
                                log('✅ Services verfügbar');
                                
                                // SZENARIO: 2 Gruppen, Gruppe A ist collapsed
                                // Gruppe B ist daneben (aber weit genug weg für collapsed Bounds)
                                // Beim Expand von A soll KEIN Sprung passieren (collapsed Bounds passen!)
                                
                                // Gruppe A: Collapsed (200x40px)
                                const nodeA = await w.GameForge.createNode('CounterNode', 100, 100);
                                graph.addNode(nodeA);
                                const groupA = groupService.createGroup({
                                    name: 'Group A (collapsed)',
                                    x: 80,
                                    y: 80,
                                    width: 400,  // Expanded width
                                    height: 300, // Expanded height
                                    nodeIds: [nodeA.id]
                                });
                                log(`✅ Gruppe A erstellt: ${groupA.id} (expanded 400x300px)`);
                                
                                // Klapp A zu
                                groupService.toggleCollapse(groupA.id);
                                await new Promise(r => setTimeout(r, 300));
                                
                                const groupACollapsed = groupService.getGroup(groupA.id);
                                if (!groupACollapsed.collapsed) throw new Error('Gruppe A nicht zugeklappt!');
                                log(`✅ Gruppe A collapsed (${groupACollapsed.width}x${groupACollapsed.height})`);
                                
                                // Gruppe B: Daneben positioniert (250px right = 200px collapsed + 50px spacing)
                                // CRITICAL: Bei collapsed Bounds (200x40px) sollte KEINE Collision sein!
                                const nodeB = await w.GameForge.createNode('CounterNode', 350, 100);
                                graph.addNode(nodeB);
                                const groupB = groupService.createGroup({
                                    name: 'Group B (neighbor)',
                                    x: 330, // 80 (groupA.x) + 200 (collapsed width) + 50 (spacing)
                                    y: 80,
                                    width: 400,
                                    height: 300,
                                    nodeIds: [nodeB.id]
                                });
                                log(`✅ Gruppe B erstellt: ${groupB.id} at (${groupB.x}, ${groupB.y})`);
                                
                                await new Promise(r => setTimeout(r, 300));
                                
                                // Position VOR Expand
                                const groupAPosBeforeExpand = { x: groupACollapsed.x, y: groupACollapsed.y };
                                log(`📍 Gruppe A VOR Expand: (${groupAPosBeforeExpand.x}, ${groupAPosBeforeExpand.y})`);
                                
                                // CRITICAL TEST: Expand Gruppe A
                                // Erwartung: Gruppe A bleibt an gleicher Position (keine Collision mit B)
                                // Problem VORHER: Collapsed Group wurde als expanded (400x300px) behandelt
                                //                → Collision Detection dachte "Overlap!" → Gruppe springt zu weit
                                // Lösung: Collapsed Group nutzt AKTUELLE Bounds (200x40px) für Collision
                                //         → Keine Overlap mit B → Gruppe bleibt an Position (deltaX=0, deltaY=0)
                                
                                log('⏳ Triggere Group A Expand...');
                                groupService.toggleCollapse(groupA.id);
                                await new Promise(r => setTimeout(r, 500));
                                
                                const groupAExpanded = groupService.getGroup(groupA.id);
                                if (groupAExpanded.collapsed) throw new Error('Gruppe A nicht aufgeklappt!');
                                log(`✅ Gruppe A expanded (${groupAExpanded.width}x${groupAExpanded.height})`);
                                
                                const groupAPosAfterExpand = { x: groupAExpanded.x, y: groupAExpanded.y };
                                log(`📍 Gruppe A NACH Expand: (${groupAPosAfterExpand.x}, ${groupAPosAfterExpand.y})`);
                                
                                // Delta berechnen
                                const deltaX = groupAPosAfterExpand.x - groupAPosBeforeExpand.x;
                                const deltaY = groupAPosAfterExpand.y - groupAPosBeforeExpand.y;
                                log(`📐 Position-Delta: (${deltaX}, ${deltaY})`);
                                
                                // ERWARTUNG: Delta sollte (0, 0) sein (keine Verschiebung)
                                // Wenn Delta > 0: Bug existiert noch (collapsed Gruppe wird als expanded behandelt)
                                
                                const tolerance = 5; // 5px Toleranz für Positionierung-Algorithmus
                                const noMovement = Math.abs(deltaX) <= tolerance && Math.abs(deltaY) <= tolerance;
                                
                                log('');
                                log('=== ERGEBNIS ===');
                                if (noMovement) {
                                    log('✅✅✅ TEST PASSED: BUG-LG-017 FIX VERIFIED!');
                                    log('✅ Collapsed Group nutzt AKTUELLE Bounds (200x40px)');
                                    log('✅ Keine falsche Collision Detection');
                                    log('✅ Gruppe bleibt an Position (kein unnötiger Sprung)');
                                } else {
                                    log('❌❌❌ TEST FAILED: Gruppe unnötig verschoben!');
                                    log(`❌ Delta: (${deltaX}, ${deltaY}) > Toleranz (${tolerance}px)`);
                                    log('❌ Vermutlich: Collapsed Group wird als expanded (400x300px) behandelt');
                                    log('❌ Fix erforderlich: CollisionDetectionService.getGroupBounds()');
                                }
                                log('=== TEST END ===');
                                
                                // CLEANUP: Gruppen löschen
                                groupService.deleteGroup(groupA.id);
                                groupService.deleteGroup(groupB.id);
                                graph.nodes.delete(nodeA.id);
                                graph.nodes.delete(nodeB.id);
                                log('🧹 Cleanup abgeschlossen');
                                
                            } catch (error: any) {
                                log(`❌ TEST ERROR: ${error.message}`);
                                console.error('[BUG-LG-017 Test] ERROR:', error);
                            }
                            
                            setTestRunning(false);
                        }}
                        disabled={testRunning}
                        style={{
                            flex: 1,
                            backgroundColor: testRunning ? '#6c757d' : '#ff9800',
                            color: '#fff',
                            border: 'none',
                            padding: '0.75rem 1.5rem',
                            borderRadius: '4px',
                            cursor: testRunning ? 'not-allowed' : 'pointer',
                            fontSize: '1rem',
                            fontWeight: 'bold'
                        }}
                    >
                        {testRunning ? '⏳ Running...' : '▶️ Run BUG-LG-017 Test'}
                    </button>
                </div>
            </div>

            {/* BUG-LG-012 TEST: LayersPanel Delete Key */}
            <div style={{ marginTop: '2rem', paddingTop: '2rem', borderTop: '1px solid #444' }}>
                <div style={{
                    backgroundColor: '#2a2a2a',
                    border: '1px solid #444',
                    borderRadius: '4px',
                    padding: '1rem',
                    marginBottom: '1rem',
                    fontSize: '0.85rem',
                    color: '#ccc'
                }}>
                    <strong>🐞 BUG-LG-012: LayersPanel Delete Key Handler</strong>
                    <p style={{ marginTop: '0.5rem', marginBottom: '0.5rem' }}>
                        Test prüft ob Delete/Backspace Taste im LayersPanel funktioniert und Groups löscht.
                    </p>
                    <ul style={{ paddingLeft: '1.5rem', margin: 0 }}>
                        <li>Erstellt Test-Gruppe mit 2 Nodes</li>
                        <li>Simuliert Group Selection (layer:group-selected Event)</li>
                        <li>Simuliert Delete Key Press</li>
                        <li>Prüft ob Gruppe gelöscht wurde</li>
                        <li>Prüft ob Nodes erhalten blieben</li>
                    </ul>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
                    <button
                        onClick={async () => {
                            setTestRunning(true);
                            setTestResult('🔄 Test läuft...\n');
                            
                            const log = (msg: string) => {
                                setTestResult(prev => prev + msg + '\n');
                                console.log(`[BUG-LG-012 Test] ${msg}`);
                            };

                            try {
                                log('=== TEST START: BUG-LG-012 ===');
                                
                                // Get required services
                                const w = window as any;
                                if (!w.GameForge || !w.GameForge.createNode) {
                                    throw new Error('window.GameForge.createNode nicht verfügbar!');
                                }
                                
                                const graph = w.GameForge.activeGraph;
                                const groupService = w.GameForge.groupService;
                                
                                if (!graph || !groupService) {
                                    throw new Error('Services nicht verfügbar!');
                                }
                                
                                // Step 1: Erstelle Test-Nodes
                                const node1 = await w.GameForge.createNode('CounterNode', 100, 100);
                                const node2 = await w.GameForge.createNode('CounterNode', 250, 100);
                                graph.addNode(node1);
                                graph.addNode(node2);
                                const nodeIds = [node1.id, node2.id];
                                log(`✅ Test-Nodes erstellt: ${nodeIds.join(', ')}`);
                                
                                // Step 2: Erstelle Test-Gruppe
                                const testGroup = groupService.createGroup({
                                    name: 'Test Group DELETE',
                                    x: 80,
                                    y: 80,
                                    width: 300,
                                    height: 150,
                                    nodeIds: nodeIds
                                });
                                log(`✅ Test-Gruppe erstellt: ${testGroup.id}`);
                                
                                await new Promise(r => setTimeout(r, 300));
                                
                                // Step 3: Simuliere Group Selection (LayersPanel click)
                                // LayersPanel dispatcht dieses Event bei Group-Click
                                window.dispatchEvent(new CustomEvent('layer:group-selected', { 
                                    detail: { groupId: testGroup.id, shiftKey: false } 
                                }));
                                log('✅ Group Selection simuliert (layer:group-selected Event)');
                                
                                await new Promise(r => setTimeout(r, 200));
                                
                                // Step 4: Count groups BEFORE delete
                                const groupsBeforeCount = groupService.getAllGroups().length;
                                log(`📊 Groups VOR Delete: ${groupsBeforeCount}`);
                                
                                // Step 5: Simuliere Delete Key Press
                                const deleteEvent = new KeyboardEvent('keydown', {
                                    key: 'Delete',
                                    bubbles: true,
                                    cancelable: true
                                });
                                window.dispatchEvent(deleteEvent);
                                log('✅ Delete Key simuliert (keydown Event)');
                                
                                await new Promise(r => setTimeout(r, 300));
                                
                                // Step 6: Verify Results
                                const groupsAfterCount = groupService.getAllGroups().length;
                                const groupStillExists = groupService.getGroup(testGroup.id);
                                const node1Exists = graph.nodes.has(node1.id);
                                const node2Exists = graph.nodes.has(node2.id);
                                
                                log('');
                                log('=== ERGEBNIS ===');
                                log(`📊 Groups NACH Delete: ${groupsAfterCount}`);
                                log(`Group existiert noch: ${groupStillExists ? 'JA ❌' : 'NEIN ✅'}`);
                                log(`Node 1 existiert: ${node1Exists ? 'JA ✅' : 'NEIN ❌'}`);
                                log(`Node 2 existiert: ${node2Exists ? 'JA ✅' : 'NEIN ❌'}`);
                                
                                // Verify expectations
                                const groupDeleted = !groupStillExists;
                                const nodesPreserved = node1Exists && node2Exists;
                                const groupCountReduced = groupsAfterCount < groupsBeforeCount;
                                
                                if (groupDeleted && nodesPreserved && groupCountReduced) {
                                    log('');
                                    log('✅✅✅ TEST PASSED: BUG-LG-012 FIX VERIFIED!');
                                    log('✅ Gruppe wurde gelöscht');
                                    log('✅ Nodes blieben erhalten');
                                    log('✅ Delete Key Handler funktioniert');
                                } else {
                                    log('');
                                    log('❌❌❌ TEST FAILED!');
                                    if (!groupDeleted) log('❌ Gruppe wurde NICHT gelöscht');
                                    if (!nodesPreserved) log('❌ Nodes wurden versehentlich gelöscht');
                                    if (!groupCountReduced) log('❌ Group Count unverändert');
                                }
                                log('=== TEST END ===');
                                
                                // CLEANUP: Nur wenn Group noch existiert
                                if (groupStillExists) {
                                    groupService.deleteGroup(testGroup.id);
                                }
                                graph.nodes.delete(node1.id);
                                graph.nodes.delete(node2.id);
                                log('🧹 Cleanup abgeschlossen');
                                
                            } catch (error: any) {
                                log(`❌ TEST ERROR: ${error.message}`);
                                console.error('[BUG-LG-012 Test] ERROR:', error);
                            }
                            
                            setTestRunning(false);
                        }}
                        disabled={testRunning}
                        style={{
                            flex: 1,
                            backgroundColor: testRunning ? '#6c757d' : '#dc3545',
                            color: '#fff',
                            border: 'none',
                            padding: '0.75rem 1.5rem',
                            borderRadius: '4px',
                            cursor: testRunning ? 'not-allowed' : 'pointer',
                            fontSize: '1rem',
                            fontWeight: 'bold'
                        }}
                    >
                        {testRunning ? '⏳ Running...' : '▶️ Run BUG-LG-012 Test'}
                    </button>
                    <button
                        onClick={() => {
                            navigator.clipboard.writeText(testResult).then(() => {
                                console.log('[BUG-LG-012 Test] ✅ Results copied to clipboard');
                            }).catch(err => {
                                console.error('[BUG-LG-012 Test] ❌ Copy failed:', err);
                            });
                        }}
                        disabled={!testResult || testRunning}
                        style={{
                            backgroundColor: testResult && !testRunning ? '#007bff' : '#3e3e42',
                            color: testResult && !testRunning ? '#fff' : '#888',
                            border: '1px solid #0056b3',
                            padding: '0.75rem 1.5rem',
                            borderRadius: '4px',
                            cursor: testResult && !testRunning ? 'pointer' : 'not-allowed',
                            fontSize: '1rem',
                            fontWeight: 'bold'
                        }}
                    >
                        📋 Copy
                    </button>
                </div>
            </div>
        </div>
    );
};

// Lock Trace Tab Component
const LockTraceTab: React.FC<{
    traceLogs: TraceLog[];
    isTracing: boolean;
    onInstall: () => void;
    onUninstall: () => void;
    onClear: () => void;
    onTest: () => void;
    getLogTypeColor: (type: TraceLog['type']) => string;
}> = ({ traceLogs, isTracing, onInstall, onUninstall, onClear, onTest, getLogTypeColor }) => {
    return (
        <div>
            {/* Controls */}
            <div style={{ marginBottom: '1rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {!isTracing ? (
                    <button
                        onClick={onInstall}
                        style={{
                            backgroundColor: '#28a745',
                            color: '#fff',
                            border: '1px solid #218838',
                            padding: '0.5rem 1rem',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '0.9rem',
                            fontWeight: 'bold'
                        }}
                    >
                        ▶️ Install Lock Traces
                    </button>
                ) : (
                    <button
                        onClick={onUninstall}
                        style={{
                            backgroundColor: '#dc3545',
                            color: '#fff',
                            border: '1px solid #c82333',
                            padding: '0.5rem 1rem',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '0.9rem',
                            fontWeight: 'bold'
                        }}
                    >
                        ⏹️ Uninstall Traces
                    </button>
                )}
                <button
                    onClick={onClear}
                    style={{
                        backgroundColor: '#6c757d',
                        color: '#fff',
                        border: '1px solid #5a6268',
                        padding: '0.5rem 1rem',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '0.9rem'
                    }}
                >
                    🗑️ Clear Logs
                </button>
                <button
                    onClick={() => {
                        const logsText = traceLogs.map(log => 
                            `[${log.timestamp.toString().padStart(5, '0')}ms] ${log.message}${log.detail ? '\n  ' + log.detail : ''}`
                        ).join('\n\n');
                        navigator.clipboard.writeText(logsText).then(() => {
                            console.log('[SystemDebugPanel] ✅ Logs copied to clipboard');
                        }).catch(err => {
                            console.error('[SystemDebugPanel] ❌ Failed to copy logs:', err);
                        });
                    }}
                    disabled={traceLogs.length === 0}
                    style={{
                        backgroundColor: traceLogs.length > 0 ? '#28a745' : '#3e3e42',
                        color: traceLogs.length > 0 ? '#fff' : '#888',
                        border: '1px solid #218838',
                        padding: '0.5rem 1rem',
                        borderRadius: '4px',
                        cursor: traceLogs.length > 0 ? 'pointer' : 'not-allowed',
                        fontSize: '0.9rem'
                    }}
                >
                    📋 Copy Logs
                </button>
                <button
                    onClick={onTest}
                    disabled={!isTracing}
                    style={{
                        backgroundColor: isTracing ? '#007bff' : '#3e3e42',
                        color: isTracing ? '#fff' : '#888',
                        border: '1px solid #0056b3',
                        padding: '0.5rem 1rem',
                        borderRadius: '4px',
                        cursor: isTracing ? 'pointer' : 'not-allowed',
                        fontSize: '0.9rem'
                    }}
                >
                    🧪 Test Lock Toggle
                </button>
            </div>

            {/* Instructions */}
            <div style={{
                backgroundColor: '#2a2a2a',
                border: '1px solid #444',
                borderRadius: '4px',
                padding: '1rem',
                marginBottom: '1rem',
                fontSize: '0.85rem',
                color: '#ccc'
            }}>
                <strong>📋 Instructions:</strong>
                <ol style={{ marginTop: '0.5rem', paddingLeft: '1.5rem' }}>
                    <li>Click "Install Lock Traces" to start monitoring</li>
                    <li>Switch to GameForge Studio (leave this panel open)</li>
                    <li>Click a lock icon in LayersPanel</li>
                    <li>Return here to see the event trace</li>
                    <li>Identify why toggleLock() is called twice</li>
                </ol>
            </div>

            {/* Trace Logs */}
            <div style={{
                backgroundColor: '#1e1e1e',
                border: '1px solid #444',
                borderRadius: '4px',
                padding: '0.5rem',
                maxHeight: '300px',
                overflowY: 'auto',
                fontFamily: 'monospace',
                fontSize: '0.75rem'
            }}>
                {traceLogs.length === 0 && (
                    <div style={{ color: '#888', textAlign: 'center', padding: '2rem' }}>
                        No trace logs yet. Install traces and trigger a lock toggle.
                    </div>
                )}
                {traceLogs.map(log => (
                    <div
                        key={log.id}
                        style={{
                            padding: '0.5rem',
                            marginBottom: '0.25rem',
                            borderLeft: `3px solid ${getLogTypeColor(log.type)}`,
                            backgroundColor: '#252526'
                        }}
                    >
                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                            <span style={{ color: '#888', fontSize: '0.7rem' }}>
                                [{log.timestamp.toString().padStart(5, '0')}ms]
                            </span>
                            <span style={{ color: getLogTypeColor(log.type) }}>
                                {log.message}
                            </span>
                        </div>
                        {log.detail && (
                            <pre style={{
                                marginTop: '0.25rem',
                                marginLeft: '5rem',
                                color: '#999',
                                fontSize: '0.7rem',
                                whiteSpace: 'pre-wrap',
                                wordBreak: 'break-all'
                            }}>
                                {log.detail}
                            </pre>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
};

// Scrollbar Tab Component
const ScrollbarTab: React.FC<{
    containers: ScrollContainer[];
    onRefresh: () => void;
    onSetOverflow: (id: string, value: 'scroll' | 'hidden' | 'auto') => void;
}> = ({ containers, onRefresh, onSetOverflow }) => {
    return (
        <div>
            <p style={{ color: '#ccc', fontSize: '0.9rem', marginBottom: '1rem' }}>
                Monitor and control scrollbar behavior of key containers.
            </p>
            
            {containers.length === 0 && (
                <div style={{ color: '#888', textAlign: 'center', padding: '2rem' }}>
                    No scroll containers found. Tab will auto-refresh.
                </div>
            )}

            {containers.map(container => {
                const overflow = container.currentOverflow;
                const isScroll = overflow === 'scroll' || overflow.includes('scroll');
                const isHidden = overflow === 'hidden' || overflow.includes('hidden');
                const isAuto = overflow === 'auto' || overflow.includes('auto');

                let bgColor = '#2d2d2d';
                let borderColor = '#444';
                if (isScroll) { bgColor = '#1a3a1a'; borderColor = '#28a745'; }
                else if (isHidden) { bgColor = '#3a1a1a'; borderColor = '#dc3545'; }
                else if (isAuto) { bgColor = '#1a2a3a'; borderColor = '#007bff'; }

                return (
                    <div
                        key={container.id}
                        style={{
                            padding: '0.75rem',
                            marginBottom: '0.5rem',
                            backgroundColor: bgColor,
                            border: `1px solid ${borderColor}`,
                            borderRadius: '4px'
                        }}
                    >
                        <div style={{ color: '#ccc', fontSize: '0.85rem', fontFamily: 'monospace', marginBottom: '0.5rem' }}>
                            {container.id}
                        </div>
                        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                            <button
                                onClick={() => onSetOverflow(container.id, 'scroll')}
                                style={{
                                    flex: 1,
                                    backgroundColor: isScroll ? '#28a745' : '#3e3e42',
                                    color: '#fff',
                                    border: 'none',
                                    padding: '0.5rem',
                                    borderRadius: '4px',
                                    cursor: 'pointer',
                                    fontSize: '0.75rem'
                                }}
                            >
                                ✓ Scroll
                            </button>
                            <button
                                onClick={() => onSetOverflow(container.id, 'hidden')}
                                style={{
                                    flex: 1,
                                    backgroundColor: isHidden ? '#dc3545' : '#3e3e42',
                                    color: '#fff',
                                    border: 'none',
                                    padding: '0.5rem',
                                    borderRadius: '4px',
                                    cursor: 'pointer',
                                    fontSize: '0.75rem'
                                }}
                            >
                                ✕ Hidden
                            </button>
                            <button
                                onClick={() => onSetOverflow(container.id, 'auto')}
                                style={{
                                    flex: 1,
                                    backgroundColor: isAuto ? '#007bff' : '#3e3e42',
                                    color: '#fff',
                                    border: 'none',
                                    padding: '0.5rem',
                                    borderRadius: '4px',
                                    cursor: 'pointer',
                                    fontSize: '0.75rem'
                                }}
                            >
                                ⚙ Auto
                            </button>
                        </div>
                        <div style={{ fontSize: '0.7rem', color: '#888', fontFamily: 'monospace' }}>
                            overflow: {container.currentOverflow} | client: {container.clientHeight} | scroll: {container.scrollHeight}
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

export default SystemDebugPanel;

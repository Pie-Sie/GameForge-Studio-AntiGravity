import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { testRegistry } from '../../dev/tests';
import { useDebugContext } from '../dev/DebugContext';
import TestResultModal from '../TestResultModal';
import DataServiceDebugPanel from './DataServiceDebugPanel';
import { StatComponentsTest } from '../../../components/stats';
import { DataflowDebuggingPanel } from './dataflow-debugging';
import { DataflowServiceRegistry } from './dataflow-debugging/DataflowServiceRegistry';

// ============================================
// MODULE-LEVEL DATAFLOW DEBUG REGISTRATION
// Registriert Callback SOFORT beim Import (nicht erst bei Component Mount)
// ============================================
DataflowServiceRegistry.registerTriggerCallback('system-test-panel', () => {
    console.log('[SystemTestPanel] 🎯 MODULE-LEVEL TRIGGERED');
});

interface SystemTestPanelProps {
    onRunTests: (slug?: string) => Promise<string>;
    onExportDb?: () => void;
    onImportDb?: () => void;
    onToggleColliders?: () => void;
    onOpenSystemDebug?: () => void;
}

type TestStatus = 'idle' | 'running' | 'success' | 'failure';

const formatSlug = (slug: string): string => {
    // Remove numeric prefix (e.g., "142-")
    const nameWithoutPrefix = slug.replace(/^\d+-/, '');
    // Replace hyphens, capitalize words
    return nameWithoutPrefix
        .replace(/-/g, ' ')
        .replace(/\b\w/g, char => char.toUpperCase());
};

// A small sub-component to handle the tooltip properly with state
const InfoTooltip: React.FC = () => {
    const [isHovered, setIsHovered] = useState(false);
    
    const tooltipDynamicStyle: React.CSSProperties = {
        ...styles.tooltip,
        visibility: isHovered ? 'visible' : 'hidden',
        opacity: isHovered ? 1 : 0,
    };

    return (
        <div 
            style={styles.infoIconContainer}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            <span style={styles.infoIcon}>ⓘ</span>
            <div style={tooltipDynamicStyle}>
                Expected: Produces [SUCCESS] log for correct implementation and [FAILURE] log for simulated error handling.
            </div>
        </div>
    );
};

const SystemTestPanel: React.FC<SystemTestPanelProps> = ({ onRunTests, onExportDb, onImportDb, onToggleColliders, onOpenSystemDebug }) => {
    const { toggleDebugVisibility } = useDebugContext();
    const testSlugs = Object.keys(testRegistry);
    const initialStatuses = testSlugs.reduce((acc, slug) => {
        acc[slug] = 'idle';
        return acc;
    }, {} as Record<string, TestStatus>);

    const [testStatuses, setTestStatuses] = useState<Record<string, TestStatus>>(initialStatuses);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalContent, setModalContent] = useState('');
    const [isRunAllLoading, setIsRunAllLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [activeSubTab, setActiveSubTab] = useState<'tests' | 'debug' | 'dataservice' | 'stattest' | 'bugtest' | 'dataflow'>('tests');
    const [showStatComponentsTest, setShowStatComponentsTest] = useState(false);

    // PHASE 0.10.2: Dataflow Debug Callback Registration
    const triggerRegistered = useRef(false);
    useEffect(() => {
        if (triggerRegistered.current) return;
        triggerRegistered.current = true;
        DataflowServiceRegistry.registerTriggerCallback('system-test-panel', () => {
            console.log('[SystemTestPanel] 🎯 TRIGGERED - State:', {
                activeSubTab,
                testCount: testSlugs.length,
                filteredCount: filteredTestSlugs.length,
                isRunAllLoading,
                searchTerm
            });
        });
    }, []);

    const filteredTestSlugs = useMemo(() => {
        if (!searchTerm) {
            return testSlugs;
        }
        return testSlugs.filter(slug =>
            formatSlug(slug).toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [searchTerm, testSlugs]);

    const handleRunSingleTest = useCallback(async (slug: string) => {
        setTestStatuses(prev => ({ ...prev, [slug]: 'running' }));
        const resultLog = await onRunTests(slug);
        const hasError = resultLog.includes('[ERROR]') || resultLog.includes('[CRITICAL]');
        setTestStatuses(prev => ({ ...prev, [slug]: hasError ? 'failure' : 'success' }));
        setModalContent(resultLog);
        setIsModalOpen(true);
    }, [onRunTests]);

    const handleRunAllTests = useCallback(async () => {
        setIsRunAllLoading(true);
        const slugsToRun = searchTerm ? filteredTestSlugs : testSlugs;
        let fullLog = `--- EXECUTING ${slugsToRun.length} ${searchTerm ? 'FILTERED' : 'TOTAL'} TESTS ---\n\n`;

        for (const slug of slugsToRun) {
            setTestStatuses(prev => ({ ...prev, [slug]: 'running' }));
            const resultLog = await onRunTests(slug);
            const hasError = resultLog.includes('[ERROR]') || resultLog.includes('[CRITICAL]');
            setTestStatuses(prev => ({ ...prev, [slug]: hasError ? 'failure' : 'success' }));
            fullLog += `--- Test: ${slug} ---\n`;
            fullLog += resultLog + '\n\n';
        }
        setIsRunAllLoading(false);
        setModalContent(fullLog);
        setIsModalOpen(true);
    }, [onRunTests, testSlugs, searchTerm, filteredTestSlugs]);
    
    const getStatusIcon = (status: TestStatus) => {
        switch (status) {
            case 'success': return <span style={{ color: '#4CAF50' }}>✔</span>;
            case 'failure': return <span style={{ color: '#F44336' }}>✖</span>;
            case 'running': return <span style={{ color: '#007acc' }}>…</span>;
            case 'idle': return <span style={{ color: '#666' }}>-</span>;
            default: return null;
        }
    };

    return (
        <div id="system-test-panel-root" style={styles.container}>
            {/* Sub-Tabs */}
            <div id="system-test-subtabs" style={styles.subTabs}>
                <button 
                    id="system-test-tab-tests"
                    onClick={() => setActiveSubTab('tests')}
                    style={activeSubTab === 'tests' ? styles.subTabActive : styles.subTab}
                >
                    🧪 System Tests
                </button>
                <button 
                    id="system-test-tab-debug"
                    onClick={() => setActiveSubTab('debug')}
                    style={activeSubTab === 'debug' ? styles.subTabActive : styles.subTab}
                >
                    🔧 Debug Tools
                </button>
                <button 
                    id="system-test-tab-stattest"
                    onClick={() => setActiveSubTab('stattest')}
                    style={activeSubTab === 'stattest' ? styles.subTabActive : styles.subTab}
                >
                    📊 Stat Components
                </button>
                <button 
                    id="system-test-tab-dataservice"
                    onClick={() => setActiveSubTab('dataservice')}
                    style={activeSubTab === 'dataservice' ? styles.subTabActive : styles.subTab}
                >
                    📊 DataService
                </button>
                <button 
                    id="system-test-tab-bugtest"
                    onClick={() => setActiveSubTab('bugtest')}
                    style={activeSubTab === 'bugtest' ? styles.subTabActive : styles.subTab}
                >
                    🐛 BUG Tests
                </button>
                <button 
                    id="system-test-tab-dataflow"
                    onClick={() => setActiveSubTab('dataflow')}
                    style={activeSubTab === 'dataflow' ? styles.subTabActive : styles.subTab}
                >
                    🔍 Dataflow Debug
                </button>
            </div>

            {/* System Tests Content */}
            {activeSubTab === 'tests' && (
                <div id="system-test-tests-content">
                    <div id="system-test-panel-header" style={styles.header}>
                        <h4 id="system-test-panel-title">System Self-Tests</h4>
                        <button id="system-test-run-all-btn" onClick={handleRunAllTests} disabled={isRunAllLoading} style={styles.runAllButton}>
                            {isRunAllLoading ? `Running ${searchTerm ? 'Filtered...' : 'All...'}` : `Run ${searchTerm ? 'Filtered' : 'All'} Sequentially`}
                        </button>
                    </div>
                    
                    <div id="system-test-search-container" style={styles.searchContainer}>
                        <input
                            id="system-test-search-input"
                            type="text"
                            placeholder={`Search ${testSlugs.length} tests...`}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            style={styles.searchInput}
                        />
                    </div>
                    
                    <div id="system-test-list-container" style={styles.testListContainer}>
                        <ul id="system-test-list" style={styles.testList}>
                            {filteredTestSlugs.length > 0 ? filteredTestSlugs.map(slug => (
                                <li key={slug} id={`system-test-item-${slug}`} style={styles.testItem}>
                                    <div id={`system-test-status-${slug}`} style={styles.statusIcon}>{getStatusIcon(testStatuses[slug])}</div>
                                    <span id={`system-test-name-${slug}`} style={styles.testName}>{formatSlug(slug)}</span>
                                    <InfoTooltip />
                                    <button 
                                        id={`system-test-run-btn-${slug}`}
                                        onClick={() => handleRunSingleTest(slug)} 
                                        disabled={testStatuses[slug] === 'running' || isRunAllLoading}
                                        style={styles.runButton}
                                    >
                                        Run Test
                                    </button>
                                </li>
                            )) : (
                                <li id="system-test-no-results" style={{...styles.testItem, justifyContent: 'center', color: '#888'}}>No tests found.</li>
                            )}
                        </ul>
                    </div>
                </div>
            )}

            {/* Debug Tools Content */}
            {activeSubTab === 'debug' && (
                <div id="system-test-debug-content">
                    <h4>Debug Tools & Utilities</h4>
                    <p style={styles.description}>
                        Werkzeuge für Entwicklung, Debugging und Datenbank-Management.
                    </p>

                    <div style={styles.section}>
                        <h5 style={styles.sectionTitle}>Datenbank</h5>
                        <div style={styles.buttonGroup}>
                            {onExportDb && (
                                <button onClick={onExportDb} style={styles.debugButton}>
                                    📥 Export DB
                                </button>
                            )}
                            {onImportDb && (
                                <button onClick={onImportDb} style={styles.debugButton}>
                                    📤 Import DB
                                </button>
                            )}
                        </div>
                        <p style={styles.info}>
                            Exportieren oder importieren Sie die lokale Datenbank als JSON-Datei.
                        </p>
                    </div>

                    <div style={styles.section}>
                        <h5 style={styles.sectionTitle}>Visuelle Debugging-Hilfen</h5>
                        <div style={styles.buttonGroup}>
                            {onToggleColliders && (
                                <button onClick={onToggleColliders} style={styles.debugButton}>
                                    🔲 Toggle Colliders
                                </button>
                            )}
                            <button onClick={toggleDebugVisibility} style={styles.debugButton}>
                                🏷️ Toggle Debug IDs
                            </button>
                        </div>
                        <p style={styles.info}>
                            Zeige/Verstecke Collider-Grenzen und Debug-IDs in der Engine.
                        </p>
                    </div>

                    <div style={styles.section}>
                        <h5 style={styles.sectionTitle}>System Debug Panel</h5>
                        <div style={styles.buttonGroup}>
                            {onOpenSystemDebug && (
                                <button onClick={onOpenSystemDebug} style={{...styles.debugButton, backgroundColor: '#007acc'}}>
                                    🛠️ Open System Debug Panel
                                </button>
                            )}
                        </div>
                        <p style={styles.info}>
                            Öffnet das erweiterte System Debug Panel mit Lock-Trace, Scrollbar-Tests und Service-Monitoring.
                        </p>
                    </div>
                </div>
            )}

            {/* DataService Content */}
            {activeSubTab === 'dataservice' && (
                <div id="system-test-dataservice-content">
                    <DataServiceDebugPanel />
                </div>
            )}

            {/* Stat Components Test Content */}
            {activeSubTab === 'stattest' && (
                <div id="system-test-stattest-content" style={{ height: '100%', overflowY: 'auto' }}>
                    <StatComponentsTest />
                </div>
            )}

            {/* BUG Tests Content */}
            {activeSubTab === 'bugtest' && (
                <div id="system-test-bugtest-content">
                    <h4>🐛 BUG-LG-ARCH-3: LayersPanel User Testing Bugs</h4>
                    <p style={styles.description}>
                        Tests für BUG-LG-ARCH-3-1 (Status Badge nicht sichtbar) und BUG-LG-ARCH-3-2 (RMB Context Menu funktioniert nicht).
                    </p>

                    <div style={styles.section}>
                        <h5 style={styles.sectionTitle}>📋 Test Anleitung</h5>
                        <ol style={{ color: '#bbb', lineHeight: 1.8, paddingLeft: '1.5rem' }}>
                            <li><strong>Öffne Browser DevTools</strong> (F12 → Console Tab)</li>
                            <li><strong>Öffne LayersPanel</strong> (links im Logic Graph Editor)</li>
                            <li><strong>Check Console Logs</strong>:
                                <ul style={{ marginTop: '0.5rem' }}>
                                    <li><code>[LayersPanel] Component mounted</code></li>
                                    <li><code>[LayersPanel] renderStatusBadge(...)</code></li>
                                </ul>
                            </li>
                            <li><strong>BUG-LG-ARCH-3-1 Test</strong>: Schaue nach Status Badges (🟢/📚) neben Gruppen/Nodes</li>
                            <li><strong>BUG-LG-ARCH-3-2 Test</strong>: Right-Click auf Gruppe → Custom Menu oder Browser Menu?</li>
                        </ol>
                    </div>

                    <div style={styles.section}>
                        <h5 style={styles.sectionTitle}>🔍 Expected Console Logs</h5>
                        <pre style={{ 
                            backgroundColor: '#1e1e1e', 
                            padding: '1rem', 
                            borderRadius: '4px', 
                            color: '#4ec9b0',
                            fontSize: '0.85rem',
                            overflowX: 'auto'
                        }}>
{`[LayersPanel] Component mounted
[LayersPanel] - LayerLibrary items: X
[LayersPanel] - Canvas loaded items: Y
[LayersPanel] - Groups: Z
[LayersPanel] - Nodes: N
[LayersPanel] renderStatusBadge(layer-node-xxx): isLoaded=true
[LayersPanel] renderStatusBadge(layer-group-yyy): isLoaded=false`}
                        </pre>
                    </div>

                    <div style={styles.section}>
                        <h5 style={styles.sectionTitle}>🎯 Visual Checks</h5>
                        <div style={styles.buttonGroup}>
                            <button 
                                onClick={() => {
                                    console.log('🔍 Starting BUG-LG-ARCH-3-1 Visual Check...');
                                    const layersPanel = document.querySelector('[id*="layers"]');
                                    if (layersPanel) {
                                        const badges = layersPanel.querySelectorAll('span[title*="Canvas"], span[title*="Library"]');
                                        console.log(`✓ Found ${badges.length} status badges`);
                                        badges.forEach((badge, i) => {
                                            const style = window.getComputedStyle(badge);
                                            console.log(`Badge ${i + 1}:`, {
                                                text: badge.textContent,
                                                fontSize: style.fontSize,
                                                color: style.color,
                                                backgroundColor: style.backgroundColor,
                                                display: style.display,
                                                visibility: style.visibility,
                                            });
                                        });
                                    } else {
                                        console.error('❌ LayersPanel not found in DOM');
                                    }
                                }}
                                style={{...styles.debugButton, backgroundColor: '#d97706'}}
                            >
                                🔍 Check Status Badges (DOM Inspection)
                            </button>
                            <button 
                                onClick={() => {
                                    console.log('🔍 Starting BUG-LG-ARCH-3-2 RMB Handler Check...');
                                    console.log('⚠️ MANUAL TEST REQUIRED:');
                                    console.log('1. Right-click on a Group item in LayersPanel');
                                    console.log('2. Check if "[LayersPanel] handleLoadToCanvas" appears in console');
                                    console.log('3. Check if custom menu appears (instead of browser menu)');
                                    alert('⚠️ MANUAL TEST:\n\n1. Right-click on a Group/Node in LayersPanel\n2. Check Console for handler logs\n3. Expected: Custom menu (not browser menu)');
                                }}
                                style={{...styles.debugButton, backgroundColor: '#dc2626'}}
                            >
                                🐛 Test RMB Context Menu
                            </button>
                        </div>
                    </div>

                    <div style={styles.section}>
                        <h5 style={styles.sectionTitle}>📊 Test Results</h5>
                        <p style={styles.info}>
                            Check Browser Console für detaillierte Test-Ergebnisse. Alle Logs sind mit <code>[LayersPanel]</code> Prefix versehen.
                        </p>
                    </div>
                </div>
            )}

            {/* Dataflow Debugging Content */}
            {activeSubTab === 'dataflow' && (
                <div id="system-test-dataflow-content" style={{ height: '100%', overflowY: 'auto' }}>
                    <DataflowDebuggingPanel />
                </div>
            )}

            <TestResultModal 
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                results={modalContent}
            />
        </div>
    );
};


const styles: { [key: string]: React.CSSProperties } = {
    container: { padding: '1rem', display: 'flex', flexDirection: 'column', height: '100%' },
    subTabs: {
        display: 'flex',
        gap: '0.5rem',
        marginBottom: '1rem',
        borderBottom: '2px solid #444',
        paddingBottom: '0.5rem',
    },
    subTab: {
        padding: '0.5rem 1rem',
        backgroundColor: '#2a2a2a',
        color: '#ccc',
        border: 'none',
        borderRadius: '4px 4px 0 0',
        cursor: 'pointer',
        fontSize: '0.9rem',
        fontWeight: 500,
        transition: 'all 0.2s',
    },
    subTabActive: {
        padding: '0.5rem 1rem',
        backgroundColor: '#3b6b94',
        color: '#e0f2ff',
        border: 'none',
        borderRadius: '4px 4px 0 0',
        cursor: 'pointer',
        fontSize: '0.9rem',
        fontWeight: 600,
        boxShadow: '0 -2px 4px rgba(59, 107, 148, 0.3)',
    },
    header: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '1rem',
        flexShrink: 0,
    },
    searchContainer: {
        marginBottom: '1rem',
    },
    searchInput: {
        width: '100%',
        padding: '0.5rem',
        backgroundColor: '#2a2a2a',
        border: '1px solid #555',
        borderRadius: '4px',
        color: '#eee',
        boxSizing: 'border-box'
    },
    testListContainer: {
        flex: 1,
        overflowY: 'auto',
        backgroundColor: '#1e1e1e',
        border: '1px solid #444',
        borderRadius: '4px',
    },
    testList: {
        listStyle: 'none',
        margin: 0,
        padding: 0,
    },
    testItem: {
        display: 'flex',
        alignItems: 'center',
        padding: '0.75rem 1rem',
        borderBottom: '1px solid #333',
        gap: '1rem',
    },
    statusIcon: {
        width: '20px',
        textAlign: 'center',
        fontSize: '1.2rem',
        flexShrink: 0,
    },
    testName: {
        flex: 1,
    },
    infoIconContainer: {
        position: 'relative',
        cursor: 'help',
    },
    infoIcon: {
        color: '#666',
    },
    tooltip: {
        visibility: 'hidden',
        width: '250px',
        backgroundColor: '#111',
        color: '#fff',
        textAlign: 'center',
        borderRadius: '6px',
        padding: '8px',
        position: 'absolute',
        zIndex: 1,
        bottom: '125%',
        right: '50%',
        marginLeft: '-125px',
        opacity: 0,
        transition: 'opacity 0.3s',
        border: '1px solid #555',
        fontSize: '0.8rem',
    },
    runButton: {
        backgroundColor: '#555',
        color: '#eee',
        border: '1px solid #666',
        padding: '0.25rem 0.75rem',
        borderRadius: '4px',
        cursor: 'pointer',
    },
    runAllButton: {
        padding: '0.5rem 1rem',
        backgroundColor: '#2d7a3f',
        color: 'white',
        border: 'none',
        borderRadius: '4px',
        cursor: 'pointer',
        fontWeight: 500,
    },
    // Debug Tools Styles
    description: {
        color: '#888',
        fontSize: '0.9rem',
        marginBottom: '1.5rem',
    },
    section: {
        marginBottom: '2rem',
        paddingBottom: '1.5rem',
        borderBottom: '1px solid #333',
    },
    sectionTitle: {
        color: '#b3d9ff',
        fontSize: '1rem',
        marginBottom: '1rem',
    },
    buttonGroup: {
        display: 'flex',
        gap: '0.75rem',
        marginBottom: '0.75rem',
        flexWrap: 'wrap' as const,
    },
    debugButton: {
        padding: '0.75rem 1.5rem',
        backgroundColor: '#3b6b94',
        color: '#e0f2ff',
        border: 'none',
        borderRadius: '4px',
        cursor: 'pointer',
        fontSize: '0.9rem',
        fontWeight: 500,
        transition: 'background-color 0.2s',
    },
    info: {
        color: '#888',
        fontSize: '0.85rem',
        margin: 0,
    },
};

export default SystemTestPanel;
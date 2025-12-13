import React from 'react';
import { useDebugContext } from '../dev/DebugContext';
import './admin-styles.css';

interface DebugToolsPanelProps {
    onExportDb: () => void;
    onImportDb: () => void;
    onToggleColliders?: () => void;
    onOpenSystemDebug?: () => void;
}

const DebugToolsPanel: React.FC<DebugToolsPanelProps> = ({
    onExportDb,
    onImportDb,
    onToggleColliders,
    onOpenSystemDebug,
}) => {
    const { toggleDebugVisibility } = useDebugContext();

    return (
        <div id="debug-tools-panel-root" style={styles.container}>
            <h4 id="debug-tools-panel-title">Debug Tools & Utilities</h4>
            <p id="debug-tools-panel-description" style={styles.description}>
                Werkzeuge für Entwicklung, Debugging und Datenbank-Management.
            </p>

            <div id="debug-tools-section-database" style={styles.section}>
                <h5 id="debug-tools-database-title" style={styles.sectionTitle}>Datenbank</h5>
                <div id="debug-tools-database-buttons" style={styles.buttonGroup}>
                    <button id="debug-tools-export-db-btn" onClick={onExportDb} style={styles.button}>
                        📥 Export DB
                    </button>
                    <button id="debug-tools-import-db-btn" onClick={onImportDb} style={styles.button}>
                        📤 Import DB
                    </button>
                </div>
                <p id="debug-tools-database-info" style={styles.info}>
                    Exportieren oder importieren Sie die lokale Datenbank als JSON-Datei.
                </p>
            </div>

            <div id="debug-tools-section-visual" style={styles.section}>
                <h5 id="debug-tools-visual-title" style={styles.sectionTitle}>Visuelle Debugging-Hilfen</h5>
                <div id="debug-tools-visual-buttons" style={styles.buttonGroup}>
                    {onToggleColliders && (
                        <button id="debug-tools-toggle-colliders-btn" onClick={onToggleColliders} style={styles.button}>
                            🔲 Toggle Colliders
                        </button>
                    )}
                    <button id="debug-tools-toggle-debug-ids-btn" onClick={toggleDebugVisibility} style={styles.button}>
                        🏷️ Toggle Debug IDs
                    </button>
                </div>
                <p id="debug-tools-visual-info" style={styles.info}>
                    Aktivieren/Deaktivieren Sie visuelle Debugging-Overlays.
                </p>
            </div>

            <div id="debug-tools-section-system" style={styles.section}>
                <h5 id="debug-tools-system-title" style={styles.sectionTitle}>System Debug Panel</h5>
                <div id="debug-tools-system-buttons" style={styles.buttonGroup}>
                    {onOpenSystemDebug && (
                        <button id="debug-tools-open-system-debug-btn" onClick={onOpenSystemDebug} style={styles.button}>
                            🛠️ Open System Debug Panel
                        </button>
                    )}
                </div>
                <p id="debug-tools-system-info" style={styles.info}>
                    Öffnet das System Debug Panel mit Lock-Trace, Scrollbar-Tests und Service-Monitoring.
                </p>
            </div>

            <div id="debug-tools-section-logicgraph" style={styles.section}>
                <h5 id="debug-tools-logicgraph-title" style={styles.sectionTitle}>Logic Graph Auto-Debug</h5>
                <div id="debug-tools-logicgraph-buttons" style={styles.buttonGroup}>
                    <button 
                        id="debug-tools-logicgraph-run-tests-btn" 
                        onClick={() => {
                            const LogicGraphDebugService = (window as any).GameForge?.LogicGraphDebugService;
                            if (LogicGraphDebugService) {
                                const debugService = LogicGraphDebugService.getInstance();
                                debugService.runAutomatedTests();
                            } else {
                                console.error('[DebugToolsPanel] LogicGraphDebugService not available');
                            }
                        }} 
                        style={styles.button}
                    >
                        🔍 Run Automated Tests
                    </button>
                    <button 
                        id="debug-tools-logicgraph-clear-logs-btn" 
                        onClick={() => {
                            const LogicGraphDebugService = (window as any).GameForge?.LogicGraphDebugService;
                            if (LogicGraphDebugService) {
                                const debugService = LogicGraphDebugService.getInstance();
                                debugService.clearLogs();
                            }
                        }} 
                        style={styles.button}
                    >
                        🧹 Clear Debug Logs
                    </button>
                </div>
                <p id="debug-tools-logicgraph-info" style={styles.info}>
                    Automatisierte Tests für Logic Graph System (EventBus, Auto-Group, LayersPanel).
                    Tests prüfen: Infinite Loops, ID-Verwechslungen, Service-Initialisierung.
                </p>
            </div>
        </div>
    );
};

const styles: { [key: string]: React.CSSProperties } = {
    container: {
        padding: '1.5rem',
        height: '100%',
        overflowY: 'auto',
    },
    description: {
        fontSize: '0.9rem',
        color: '#999',
        marginBottom: '2rem',
        lineHeight: 1.5,
    },
    section: {
        marginBottom: '2rem',
        padding: '1.5rem',
        backgroundColor: '#2a2a2a',
        borderRadius: '6px',
        border: '1px solid #444',
    },
    sectionTitle: {
        margin: '0 0 1rem 0',
        color: '#eee',
        fontSize: '1rem',
        fontWeight: 600,
    },
    buttonGroup: {
        display: 'flex',
        flexWrap: 'wrap',
        gap: '0.75rem',
        marginBottom: '1rem',
    },
    button: {
        backgroundColor: '#555',
        color: '#eee',
        border: '1px solid #666',
        padding: '0.75rem 1.25rem',
        borderRadius: '4px',
        cursor: 'pointer',
        fontSize: '0.9rem',
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        transition: 'background-color 0.2s, transform 0.1s',
    },
    info: {
        fontSize: '0.85rem',
        color: '#aaa',
        margin: 0,
        fontStyle: 'italic',
    },
};

export default DebugToolsPanel;

import React, { useState, useEffect, useCallback } from 'react';
import { dataService } from '../../data/dataService';
import { ProjectData } from '../../project/IProject';
import Modal from '../Modal';

const DB_KEY = 'gameforge-db-simulation';

const DataServiceDebugPanel: React.FC = () => {
    const [rawLocalStorage, setRawLocalStorage] = useState('');
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [useRemoteDb, setUseRemoteDb] = useState<boolean>(() => (dataService as any).getUseRemoteDb?.() ?? false);

    const refreshLocalStorageView = useCallback(() => {
        try {
            const data = localStorage.getItem(DB_KEY);
            setRawLocalStorage(data ? JSON.stringify(JSON.parse(data), null, 2) : 'null');
        } catch (e) {
            setRawLocalStorage(`Error parsing LocalStorage data: ${(e as Error).message}`);
        }
    }, []);

    useEffect(() => {
        refreshLocalStorageView();
        // initial sync of toggle state
        try { setUseRemoteDb((dataService as any).getUseRemoteDb?.() ?? false); } catch {}
    }, [refreshLocalStorageView]);

    const handleCreateTestProject = async () => {
        try {
            const timestamp = new Date().toLocaleTimeString();
            const testProject: Omit<ProjectData, 'id'> = {
                metadata: {
                    projectName: `Test Project ${timestamp}`,
                    version: '1.0.0',
                    activeLayoutKey: 'default',
                    isLive: false,
                },
                layouts: {
                    default: {
                        ecsState: { entities: [], components: {} },
                        uiState: [],
                    },
                },
                logicGraphState: { nodes: [], connections: [] },
                windowDesigns: {},
            };
            // FIX: Use uppercase constant for collection name as required by dataService.
            await dataService.create<ProjectData>('PROJECTS', testProject);
            refreshLocalStorageView();
        } catch (error) {
            console.error("Failed to create test project:", error);
            alert(`Error creating test project: ${(error as Error).message}`);
        }
    };

    const handleReadAllProjects = async () => {
        try {
            // FIX: Use uppercase constant for collection name as required by dataService.
            const projects = await dataService.getAll<ProjectData>('PROJECTS');
            console.log("[DataService Debug] All Projects:", projects);
            alert(`Found ${projects.length} projects. Check the console for details.`);
        } catch (error) {
            console.error("Failed to read all projects:", error);
            alert(`Error reading projects: ${(error as Error).message}`);
        }
    };

    const handleDeleteLastProject = async () => {
        try {
            // FIX: Use uppercase constant for collection name as required by dataService.
            const projects = await dataService.getAll<ProjectData>('PROJECTS');
            if (projects.length > 0) {
                const lastProject = projects.sort((a,b) => a.metadata.projectName.localeCompare(b.metadata.projectName))[projects.length-1];
                // FIX: Use uppercase constant for collection name as required by dataService.
                await dataService.delete('PROJECTS', lastProject.id);
                refreshLocalStorageView();
                alert(`Deleted project: ${lastProject.metadata.projectName}`);
            } else {
                alert("No projects to delete.");
            }
        } catch (error) {
            console.error("Failed to delete last project:", error);
            alert(`Error deleting project: ${(error as Error).message}`);
        }
    };

    const handleForceClear = () => {
        setIsConfirmModalOpen(true);
    };
    
    const handleConfirmForceClear = () => {
        localStorage.removeItem(DB_KEY);
        setIsConfirmModalOpen(false);
        window.location.reload();
    };

    return (
        <>
            <div id="dataservice-debug-root" style={styles.container}>
                <h4 id="dataservice-debug-title">DataService Debugger</h4>
                <p id="dataservice-debug-description" style={styles.description}>
                    This panel allows direct interaction with the simulated database in LocalStorage for debugging purposes.
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: '0.75rem' }}>
                    <span style={{ color: '#cbd5e1', fontSize: 12 }}>Database Mode:</span>
                    <span style={{ padding: '2px 6px', borderRadius: 4, border: '1px solid #374151', background: useRemoteDb ? '#064e3b' : '#111827', color: useRemoteDb ? '#a7f3d0' : '#e5e7eb' }}>
                        {useRemoteDb ? 'Remote (Appwrite)' : 'Local (Simulation)'}
                    </span>
                    <button
                        onClick={() => {
                            const next = !useRemoteDb;
                            (dataService as any).setUseRemoteDb?.(next);
                            setUseRemoteDb(next);
                        }}
                        style={{ ...styles.button, backgroundColor: '#3b6b94' }}
                        title="Toggle Remote/Local Database Mode (persists in LocalStorage)"
                    >
                        Toggle
                    </button>
                </div>
                <div id="dataservice-debug-actions" style={styles.actionsContainer}>
                    <div id="dataservice-debug-button-group" style={styles.buttonGroup}>
                        <button id="dataservice-create-test-project-btn" onClick={handleCreateTestProject} style={styles.button}>Create Test Project</button>
                        <button id="dataservice-read-all-projects-btn" onClick={handleReadAllProjects} style={styles.button}>Read All Projects</button>
                        <button id="dataservice-delete-last-project-btn" onClick={handleDeleteLastProject} style={styles.button}>Delete Last Project</button>
                        <button id="dataservice-force-clear-btn" onClick={handleForceClear} style={{...styles.button, ...styles.dangerButton}}>Force Clear LocalStorage</button>
                    </div>
                </div>
                <div id="dataservice-debug-storage-view" style={styles.storageView}>
                    <label id="dataservice-debug-storage-label" style={styles.storageLabel}>Raw LocalStorage Content (`{DB_KEY}`)</label>
                    <textarea
                        id="dataservice-debug-textarea"
                        readOnly
                        value={rawLocalStorage}
                        style={styles.textArea}
                    />
                </div>
            </div>
            <Modal
                isOpen={isConfirmModalOpen}
                onClose={() => setIsConfirmModalOpen(false)}
                title="Confirm Clear Database"
            >
                <p id="dataservice-confirm-clear-text">Are you sure you want to completely clear the local database? This action cannot be undone and will reload the page.</p>
                <div id="dataservice-modal-actions" style={styles.modalActions}>
                    <button id="dataservice-modal-cancel-btn" onClick={() => setIsConfirmModalOpen(false)} style={styles.modalButton}>Cancel</button>
                    <button id="dataservice-modal-confirm-btn" onClick={handleConfirmForceClear} style={{...styles.modalButton, ...styles.dangerButton}}>Confirm Clear</button>
                </div>
            </Modal>
        </>
    );
};

const styles: { [key: string]: React.CSSProperties } = {
    container: {
        padding: '1rem',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
    },
    description: {
        fontSize: '0.9rem',
        color: '#999',
        marginBottom: '1rem',
    },
    actionsContainer: {
        marginBottom: '1rem',
    },
    buttonGroup: {
        display: 'flex',
        flexWrap: 'wrap',
        gap: '0.75rem',
    },
    button: {
        backgroundColor: '#555',
        color: '#eee',
        border: '1px solid #666',
        padding: '0.5rem 1rem',
        borderRadius: '4px',
        cursor: 'pointer',
    },
    dangerButton: {
        backgroundColor: '#c0392b',
        border: '1px solid #9e2b25',
    },
    storageView: {
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
    },
    storageLabel: {
        marginBottom: '0.5rem',
        fontSize: '0.8rem',
        color: '#aaa',
    },
    textArea: {
        flex: 1,
        width: '100%',
        backgroundColor: '#1e1e1e',
        color: '#d4d4d4',
        border: '1px solid #444',
        borderRadius: '4px',
        padding: '0.5rem',
        fontFamily: 'monospace',
        fontSize: '0.8rem',
        boxSizing: 'border-box',
    },
    modalActions: {
        marginTop: '1.5rem',
        display: 'flex',
        justifyContent: 'flex-end',
        gap: '0.75rem',
    },
    modalButton: {
        backgroundColor: '#555',
        color: '#eee',
        border: '1px solid #666',
        padding: '0.5rem 1rem',
        borderRadius: '4px',
        cursor: 'pointer',
    },
};

export default DataServiceDebugPanel;

import React, { useState, useCallback, useEffect } from 'react';
import { useDebugContext } from './DebugContext';
import { AdminPermissionsService, AdminPermissions } from '../../services/AdminPermissionsService';

interface AdminPanelProps {
    isOpen: boolean;
    onClose: () => void;
    onRunTests: () => Promise<string>;
    onOpenSystemDebug?: () => void;
}

const AdminPanel: React.FC<AdminPanelProps> = ({ isOpen, onClose, onRunTests, onOpenSystemDebug }) => {
    const [isLoading, setIsLoading] = useState(false);
    const [results, setResults] = useState('');
    const { toggleDebugVisibility } = useDebugContext();

    // Asset Permissions State (SuperAdmin only)
    const [permissions, setPermissions] = useState<AdminPermissions>(() =>
        AdminPermissionsService.getInstance().getAllPermissions()
    );

    // Sync permissions when panel opens
    useEffect(() => {
        if (isOpen) {
            setPermissions(AdminPermissionsService.getInstance().getAllPermissions());
        }
    }, [isOpen]);

    const handlePermissionChange = (key: keyof AdminPermissions, value: boolean) => {
        AdminPermissionsService.getInstance().setPermission(key, value);
        setPermissions(prev => ({ ...prev, [key]: value }));
    };

    const handleRunTests = useCallback(async () => {
        setIsLoading(true);
        setResults('Running tests...');
        try {
            const testResults = await onRunTests();
            setResults(testResults || 'No tests were found or executed.');
        } catch (error) {
            setResults(`An error occurred while running tests:\n${(error as Error).message}`);
        }
        setIsLoading(false);
    }, [onRunTests]);

    if (!isOpen) {
        return null;
    }

    return (
        <div style={styles.overlay}>
            <div style={styles.modal}>
                <h3 style={styles.header}>Admin Panel - Developer Tools</h3>
                <div style={styles.content}>
                    <div style={styles.buttonGroup}>
                        <button onClick={handleRunTests} disabled={isLoading} style={styles.button}>
                            {isLoading ? 'Running...' : 'Run All System Tests'}
                        </button>
                        <button onClick={toggleDebugVisibility} style={styles.button}>
                            Toggle Debug IDs
                        </button>
                        {onOpenSystemDebug && (
                            <button onClick={onOpenSystemDebug} style={{ ...styles.button, backgroundColor: '#007acc' }}>
                                🛠️ System Debug Panel
                            </button>
                        )}
                        <button
                            onClick={() => window.open('/docs/architecture/DATA_FLOW_MAP.md', '_blank')}
                            style={{ ...styles.button, backgroundColor: '#4caf50' }}
                        >
                            📊 Dataflow Debug
                        </button>
                    </div>

                    {/* Permission Management - SuperAdmin Only */}
                    <div style={styles.permissionsSection}>
                        <h4 style={styles.sectionTitle}>🔐 Template-Admin Permissions</h4>
                        <p style={styles.sectionDescription}>
                            Als SuperAdmin kannst du hier Berechtigungen für Template-Admins verwalten.
                        </p>
                        <div style={styles.permissionsList}>
                            <label style={styles.permissionItem}>
                                <input
                                    type="checkbox"
                                    checked={permissions.canDeleteAssets}
                                    onChange={(e) => handlePermissionChange('canDeleteAssets', e.target.checked)}
                                    style={styles.checkbox}
                                />
                                <span style={styles.permissionLabel}>
                                    🗑️ Custom Assets löschen
                                </span>
                                <span style={styles.permissionHint}>
                                    Erlaubt Template-Admins das Löschen von Custom Templates
                                </span>
                            </label>
                            <label style={styles.permissionItem}>
                                <input
                                    type="checkbox"
                                    checked={permissions.canCreateAssets}
                                    onChange={(e) => handlePermissionChange('canCreateAssets', e.target.checked)}
                                    style={styles.checkbox}
                                />
                                <span style={styles.permissionLabel}>
                                    ➕ Custom Assets erstellen
                                </span>
                                <span style={styles.permissionHint}>
                                    Erlaubt Template-Admins das Erstellen neuer Templates
                                </span>
                            </label>
                            <label style={styles.permissionItem}>
                                <input
                                    type="checkbox"
                                    checked={permissions.canManageCategories}
                                    onChange={(e) => handlePermissionChange('canManageCategories', e.target.checked)}
                                    style={styles.checkbox}
                                />
                                <span style={styles.permissionLabel}>
                                    📁 Kategorien verwalten
                                </span>
                                <span style={styles.permissionHint}>
                                    Erlaubt Template-Admins das Verwalten von Asset-Kategorien
                                </span>
                            </label>
                            <label style={styles.permissionItem}>
                                <input
                                    type="checkbox"
                                    checked={permissions.canExportProjects}
                                    onChange={(e) => handlePermissionChange('canExportProjects', e.target.checked)}
                                    style={styles.checkbox}
                                />
                                <span style={styles.permissionLabel}>
                                    📤 Projekte exportieren
                                </span>
                                <span style={styles.permissionHint}>
                                    Erlaubt Template-Admins den Export von Projekten
                                </span>
                            </label>
                        </div>
                    </div>

                    {/* BUG-C FIX: UI Element Visibility Section */}
                    <div style={styles.permissionsSection}>
                        <h4 style={styles.sectionTitle}>🎛️ UI Element Visibility</h4>
                        <p style={styles.sectionDescription}>
                            Steuere welche UI-Elemente und Funktionen Template-Admins sehen können.
                        </p>
                        <div style={styles.permissionsList}>
                            <label style={styles.permissionItem}>
                                <input
                                    type="checkbox"
                                    checked={permissions.canUseSaveAsAsset}
                                    onChange={(e) => handlePermissionChange('canUseSaveAsAsset', e.target.checked)}
                                    style={styles.checkbox}
                                />
                                <span style={styles.permissionLabel}>
                                    💾 "Save as Asset" Button
                                </span>
                                <span style={styles.permissionHint}>
                                    Zeigt den "Save as Asset" Button in der Toolbar
                                </span>
                            </label>
                            <label style={styles.permissionItem}>
                                <input
                                    type="checkbox"
                                    checked={permissions.canAccessLogicGraph}
                                    onChange={(e) => handlePermissionChange('canAccessLogicGraph', e.target.checked)}
                                    style={styles.checkbox}
                                />
                                <span style={styles.permissionLabel}>
                                    🔗 Logic Graph Editor
                                </span>
                                <span style={styles.permissionHint}>
                                    Zugriff auf den Logic Graph Tab
                                </span>
                            </label>
                            <label style={styles.permissionItem}>
                                <input
                                    type="checkbox"
                                    checked={permissions.canAccessUIEditor}
                                    onChange={(e) => handlePermissionChange('canAccessUIEditor', e.target.checked)}
                                    style={styles.checkbox}
                                />
                                <span style={styles.permissionLabel}>
                                    📐 UI Editor
                                </span>
                                <span style={styles.permissionHint}>
                                    Zugriff auf den UI Editor Tab
                                </span>
                            </label>
                            <label style={styles.permissionItem}>
                                <input
                                    type="checkbox"
                                    checked={permissions.canAccessScene}
                                    onChange={(e) => handlePermissionChange('canAccessScene', e.target.checked)}
                                    style={styles.checkbox}
                                />
                                <span style={styles.permissionLabel}>
                                    🎨 Scene Editor
                                </span>
                                <span style={styles.permissionHint}>
                                    Zugriff auf den Scene Tab
                                </span>
                            </label>
                            <label style={styles.permissionItem}>
                                <input
                                    type="checkbox"
                                    checked={permissions.canAccessWindows}
                                    onChange={(e) => handlePermissionChange('canAccessWindows', e.target.checked)}
                                    style={styles.checkbox}
                                />
                                <span style={styles.permissionLabel}>
                                    🪟 Windows Editor
                                </span>
                                <span style={styles.permissionHint}>
                                    Zugriff auf den Windows Tab
                                </span>
                            </label>
                        </div>
                    </div>

                    {results && (
                        <pre style={styles.resultsContent}>{results}</pre>
                    )}
                </div>
                <div style={styles.footer}>
                    <button onClick={onClose} style={{ ...styles.button, ...styles.closeButton }}>
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};

const styles: { [key: string]: React.CSSProperties } = {
    overlay: {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1000,
    },
    modal: {
        backgroundColor: '#2a2a2a',
        padding: '2rem',
        borderRadius: '8px',
        border: '1px solid #444',
        width: '80%',
        maxWidth: '800px',
        maxHeight: '80vh',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 5px 15px rgba(0,0,0,0.5)',
    },
    header: {
        marginTop: 0,
        borderBottom: '1px solid #444',
        paddingBottom: '1rem',
        color: '#eee',
    },
    content: {
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
    },
    buttonGroup: {
        display: 'flex',
        gap: '1rem',
        marginBottom: '1rem',
    },
    resultsContent: {
        backgroundColor: '#1e1e1e',
        border: '1px solid #444',
        borderRadius: '4px',
        padding: '1rem',
        whiteSpace: 'pre-wrap',
        wordWrap: 'break-word',
        fontSize: '0.85rem',
        color: '#d4d4d4',
        flex: 1,
        overflowY: 'auto',
    },
    permissionsSection: {
        backgroundColor: '#1e1e1e',
        border: '1px solid #444',
        borderRadius: '8px',
        padding: '1rem',
        marginBottom: '1rem',
    },
    sectionTitle: {
        margin: '0 0 0.5rem 0',
        color: '#f0f0f0',
        fontSize: '1rem',
    },
    sectionDescription: {
        margin: '0 0 1rem 0',
        color: '#888',
        fontSize: '0.85rem',
    },
    permissionsList: {
        display: 'flex',
        flexDirection: 'column' as const,
        gap: '0.75rem',
    },
    permissionItem: {
        display: 'flex',
        alignItems: 'flex-start',
        gap: '0.5rem',
        cursor: 'pointer',
        padding: '0.5rem',
        borderRadius: '4px',
        backgroundColor: '#252525',
        transition: 'background-color 0.2s',
    },
    checkbox: {
        marginTop: '2px',
        cursor: 'pointer',
        accentColor: '#4caf50',
    },
    permissionLabel: {
        color: '#eee',
        fontSize: '0.9rem',
        fontWeight: 500,
        minWidth: '180px',
    },
    permissionHint: {
        color: '#888',
        fontSize: '0.8rem',
        flex: 1,
    },
    footer: {
        marginTop: '1.5rem',
        display: 'flex',
        justifyContent: 'flex-end',
        flexShrink: 0,
    },
    button: {
        backgroundColor: '#555',
        color: '#eee',
        border: '1px solid #666',
        padding: '0.5rem 1rem',
        borderRadius: '4px',
        cursor: 'pointer',
        fontSize: '0.9rem',
        transition: 'background-color 0.2s',
    },
    closeButton: {
        backgroundColor: '#444',
        marginLeft: '1rem',
    }
};

export default AdminPanel;
import React, { useState, useEffect, useCallback } from 'react';
import { Module } from '../../data/types';
import { dataService } from '../../data/dataService';
import AssetEditWindow from './AssetEditWindow';
import './admin-styles.css';

const ModuleManagementPanel: React.FC = () => {
    const [modules, setModules] = useState<Module[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [formState, setFormState] = useState({ name: '', version: '', description: '' });
    const [editingAsset, setEditingAsset] = useState<Module | null>(null);
    const [lastSaveTime, setLastSaveTime] = useState<Record<string, number>>({});
    const [editorVisibility, setEditorVisibility] = useState<Record<string, {
        scene: boolean;
        'ui-editor': boolean;
        'logic-graph': boolean;
        windows: boolean;
    }>>({});

    const fetchModules = useCallback(async () => {
        setIsLoading(true);
        try {
            // FIX: Use uppercase constant for collection name as required by dataService.
            const moduleList = await dataService.getAll<Module>('MODULES');
            setModules(moduleList);
            
            // Initialize editor visibility for each module
            const visibility: Record<string, any> = {};
            moduleList.forEach(mod => {
                // Parse configSchema wenn es ein String ist
                let configSchema: any = {};
                if (typeof mod.configSchema === 'string') {
                    try {
                        configSchema = JSON.parse(mod.configSchema);
                    } catch (e) {
                        console.warn(`configSchema für ${mod.name} konnte nicht geparst werden:`, e);
                    }
                } else if (mod.configSchema) {
                    configSchema = mod.configSchema;
                }
                
                // Lade gespeicherte Editor-Sichtbarkeit aus configSchema oder verwende Defaults
                const savedVisibility = configSchema.editorVisibility;
                visibility[mod.id] = savedVisibility || {
                    scene: true,
                    'ui-editor': true,
                    'logic-graph': true,
                    windows: true,
                };
            });
            setEditorVisibility(visibility);
        } catch (err) {
            setError('Fehler beim Laden der Assets.');
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchModules();
    }, [fetchModules]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormState(prev => ({ ...prev, [name]: value }));
    };

    const handleCreateModule = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formState.name || !formState.version) {
            alert('Name and version are required.');
            return;
        }
        try {
            // FIX: Use uppercase constant for collection name as required by dataService.
            await dataService.create<Module>('MODULES', { ...formState, isActive: false, configSchema: {} });
            setFormState({ name: '', version: '', description: '' });
            fetchModules();
        } catch (err) {
            alert((err as Error).message);
        }
    };

    const handleDeleteModule = async (id: string) => {
        try {
            // FIX: Use uppercase constant for collection name as required by dataService.
            await dataService.delete('MODULES', id);
            fetchModules(); // Refresh the list after deletion
        } catch (error) {
            console.error(`Failed to delete module ${id}:`, error);
            alert('An error occurred while deleting the module.');
        }
    };

    const handleToggleEditor = (moduleId: string, editor: string) => {
        const newVisibility = {
            ...editorVisibility[moduleId],
            [editor]: !editorVisibility[moduleId]?.[editor as keyof typeof editorVisibility[string]],
        };
        
        setEditorVisibility(prev => ({
            ...prev,
            [moduleId]: newVisibility
        }));
        
        // NICHT automatisch speichern - nur State aktualisieren
        // Speichern erfolgt über Save-Button im Edit-Fenster
    };

    const handleEditAsset = (module: Module) => {
        setEditingAsset(module);
    };

    const handleSaveAsset = async (updatedAsset: Module) => {
        // 30-Sekunden-Sperre prüfen (Fehler wird nicht mehr geworfen, da Button deaktiviert wird)
        const now = Date.now();
        const lastSave = lastSaveTime[updatedAsset.id] || 0;
        const timeSinceLastSave = (now - lastSave) / 1000; // in Sekunden
        
        if (timeSinceLastSave < 30) {
            // Button sollte bereits deaktiviert sein - falls doch geklickt wird
            return;
        }
        
        try {
            // Parse configSchema falls es ein String ist
            let currentConfigSchema = {};
            if (typeof updatedAsset.configSchema === 'string') {
                try {
                    currentConfigSchema = JSON.parse(updatedAsset.configSchema);
                } catch (e) {
                    console.warn('configSchema konnte nicht geparst werden:', e);
                }
            } else if (updatedAsset.configSchema) {
                currentConfigSchema = updatedAsset.configSchema;
            }
            
            // Erstelle das neue configSchema
            const newConfigSchema = {
                ...currentConfigSchema,
                editorVisibility: editorVisibility[updatedAsset.id] || {
                    scene: true,
                    'ui-editor': true,
                    'logic-graph': true,
                    windows: true
                }
            };
            
            // Asset-Daten einzeln aktualisieren - configSchema als JSON STRING!
            const updatedData = {
                name: updatedAsset.name,
                version: updatedAsset.version,
                description: updatedAsset.description,
                isActive: updatedAsset.isActive,
                configSchema: JSON.stringify(newConfigSchema)
            };
            
            console.log('Speichere Asset:', updatedAsset.id, updatedData);
            await dataService.update<Module>('MODULES', updatedAsset.id, updatedData);
            
            // Speicher-Zeitstempel aktualisieren
            setLastSaveTime(prev => ({
                ...prev,
                [updatedAsset.id]: now
            }));
            
            await fetchModules();
            console.log(`Asset ${updatedAsset.name} erfolgreich gespeichert`);
        } catch (error) {
            console.error('Fehler beim Speichern:', error);
            throw error;
        }
    };

    const handleEditorVisibilityChange = (editor: string, enabled: boolean) => {
        if (!editingAsset) return;
        
        setEditorVisibility(prev => ({
            ...prev,
            [editingAsset.id]: {
                ...prev[editingAsset.id],
                [editor]: enabled,
            }
        }));
    };

    return (
        <div id="module-management-root" style={styles.container}>
            <h4 id="module-management-title">Asset-Verwaltung (Super Admin)</h4>
            
            <form id="module-create-form" onSubmit={handleCreateModule} style={styles.form}>
                <input id="module-name-input" name="name" value={formState.name} onChange={handleInputChange} placeholder="Asset Name" style={styles.input} />
                <input id="module-version-input" name="version" value={formState.version} onChange={handleInputChange} placeholder="Version (z.B. 1.0.0)" style={styles.input} />
                <input id="module-description-input" name="description" value={formState.description} onChange={handleInputChange} placeholder="Beschreibung" style={{...styles.input, flex: 2}} />
                <button id="module-create-button" type="submit" style={styles.button}>Asset erstellen</button>
            </form>

            {isLoading && <p id="module-loading-text">Lade Assets...</p>}
            {error && <p id="module-error-text" style={{ color: '#ff8080' }}>{error}</p>}
            
            <table id="module-table" style={styles.table}>
                <thead>
                    <tr id="module-table-header">
                        <th style={styles.th}>Name</th>
                        <th style={styles.th}>Version</th>
                        <th style={styles.th}>Beschreibung</th>
                        <th style={styles.th}>Status</th>
                        <th style={styles.th}>Aktionen</th>
                    </tr>
                </thead>
                <tbody id="module-table-body">
                    {modules.map(module => (
                        <tr key={module.id} id={`module-row-${module.id}`}>
                            <td style={styles.td}>{module.name}</td>
                            <td style={styles.td}>{module.version}</td>
                            <td style={styles.td}>{module.description}</td>
                            <td style={styles.td}>{module.isActive ? 'Aktiv' : 'Inaktiv'}</td>
                            <td style={styles.td}>
                                <button id={`module-edit-btn-${module.id}`} onClick={() => handleEditAsset(module)} style={styles.actionButton}>Bearbeiten</button>
                                <button id={`module-delete-btn-${module.id}`} onClick={() => handleDeleteModule(module.id)} style={{...styles.actionButton, ...styles.deleteButton}}>Löschen</button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>

            {editingAsset && (
                <AssetEditWindow
                    asset={editingAsset}
                    isOpen={true}
                    onClose={() => setEditingAsset(null)}
                    onSave={handleSaveAsset}
                    editorVisibility={editorVisibility[editingAsset.id] || {
                        scene: true,
                        'ui-editor': true,
                        'logic-graph': true,
                        windows: true,
                    }}
                    onEditorVisibilityChange={handleEditorVisibilityChange}
                    lastSaveTime={lastSaveTime[editingAsset.id] || 0}
                />
            )}
        </div>
    );
};const styles: { [key: string]: React.CSSProperties } = {
    container: { padding: '1rem' },
    form: { display: 'flex', gap: '1rem', marginBottom: '1.5rem' },
    input: {
        flex: 1,
        backgroundColor: '#2a2a2a',
        color: '#eee',
        border: '1px solid #555',
        borderRadius: '3px',
        padding: '0.5rem',
    },
    button: {
        backgroundColor: '#007acc',
        color: 'white',
        border: 'none',
        padding: '0.5rem 1rem',
        borderRadius: '4px',
        cursor: 'pointer',
    },
    table: { width: '100%', borderCollapse: 'collapse', marginTop: '1rem' },
    th: {
        borderBottom: '1px solid #444',
        padding: '0.75rem',
        textAlign: 'left',
        backgroundColor: '#3a3a3a',
    },
    td: { borderBottom: '1px solid #444', padding: '0.75rem', verticalAlign: 'middle' },
    actionButton: {
        backgroundColor: '#555',
        color: '#eee',
        border: '1px solid #666',
        padding: '0.25rem 0.75rem',
        borderRadius: '4px',
        cursor: 'pointer',
        marginRight: '0.5rem',
    },
    deleteButton: {
        backgroundColor: '#9e2b25',
    },
    editorRow: {
        backgroundColor: '#2a2a2a',
        padding: '1rem',
    },
    editorContainer: {
        padding: '0.5rem',
    },
    editorTitle: {
        margin: '0 0 1rem 0',
        color: '#eee',
        fontSize: '0.95rem',
    },
    editorGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
        gap: '0.75rem',
    },
    editorLabel: {
        display: 'flex',
        alignItems: 'center',
        color: '#ccc',
        cursor: 'pointer',
        fontSize: '0.9rem',
    },
    checkbox: {
        marginRight: '0.5rem',
        cursor: 'pointer',
    },
};

export default ModuleManagementPanel;

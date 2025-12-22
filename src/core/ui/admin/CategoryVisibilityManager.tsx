import React, { useState, useEffect } from 'react';
import { dataService } from '../../data/dataService';

type EditorContext = 'scene' | 'ui-editor' | 'logic-graph' | 'layers' | 'windows';

interface CategoryConfig {
    id: string;
    categoryName: string;
    visibleInEditors: EditorContext[];
}

const LIBRARY_CATEGORIES = [
    'Layout',
    'Funktionen (Steuerung)',
    'Funktionen (Visuale Komponenten)',
    'Nodes'
] as const;

const CategoryVisibilityManager: React.FC = () => {
    const [categoryConfigs, setCategoryConfigs] = useState<Record<string, EditorContext[]>>({});
    const [configIds, setConfigIds] = useState<Record<string, string>>({});
    const [isLoading, setIsLoading] = useState(true);
    const [saveStatus, setSaveStatus] = useState<string | null>(null);

    useEffect(() => {
        loadConfigs();
    }, []);

    const loadConfigs = async () => {
        try {
            setIsLoading(true);
            const configs = await dataService.getAll<CategoryConfig>('EDITOR_LIBRARY_CONFIG');
            const configMap: Record<string, EditorContext[]> = {};
            const idMap: Record<string, string> = {};
            
            configs.forEach((config) => {
                configMap[config.categoryName] = config.visibleInEditors || [];
                idMap[config.categoryName] = config.id;
            });
            
            setCategoryConfigs(configMap);
            setConfigIds(idMap);
        } catch (err) {
            console.error('[CategoryVisibilityManager] Failed to load configs:', err);
        } finally {
            setIsLoading(false);
        }
    };

    const toggleEditorVisibility = async (category: string, editor: EditorContext) => {
        const configValue = categoryConfigs[category];
        // FIX: Treat empty arrays as "all editors visible"
        const currentVisibility = (configValue && configValue.length > 0) 
            ? configValue 
            : ['scene', 'ui-editor', 'logic-graph', 'layers', 'windows'];
        const newVisibility = currentVisibility.includes(editor)
            ? currentVisibility.filter(e => e !== editor)
            : [...currentVisibility, editor];
        
        // Optimistic update
        const previousConfig = categoryConfigs[category];
        setCategoryConfigs(prev => ({ ...prev, [category]: newVisibility }));
        
        try {
            const existingConfigId = configIds[category];
            
            if (existingConfigId) {
                await dataService.update('EDITOR_LIBRARY_CONFIG', existingConfigId, {
                    visibleInEditors: newVisibility
                } as any);
            } else {
                const newConfig = await dataService.create('EDITOR_LIBRARY_CONFIG', {
                    categoryName: category,
                    visibleInEditors: newVisibility
                } as any);
                setConfigIds(prev => ({ ...prev, [category]: newConfig.id }));
            }
            
            setSaveStatus(`✅ Saved: ${category}`);
            setTimeout(() => setSaveStatus(null), 2000);
        } catch (err: any) {
            console.error('[CategoryVisibilityManager] Failed to save:', err);
            setCategoryConfigs(prev => ({ ...prev, [category]: previousConfig || [] }));
            setSaveStatus(`❌ Error: ${err.message}`);
            setTimeout(() => setSaveStatus(null), 3000);
        }
    };

    const editorLabels: Record<EditorContext, string> = {
        'scene': 'Scene Editor',
        'ui-editor': 'UI Editor',
        'logic-graph': 'Logic Graph',
        'layers': 'Layers',
        'windows': 'Windows Editor'
    };

    if (isLoading) {
        return <div style={styles.container}>Loading...</div>;
    }

    return (
        <div style={styles.container}>
            <h3 style={styles.title}>Category Visibility Management</h3>
            <p style={styles.description}>
                Configure which widget categories are visible in each editor type.
            </p>
            
            {saveStatus && (
                <div style={styles.saveStatus}>{saveStatus}</div>
            )}

            <div style={styles.grid}>
                {LIBRARY_CATEGORIES.map(category => {
                    const configVal = categoryConfigs[category];
                    // FIX: Treat empty arrays as "all editors visible"
                    const visibleEditors = (configVal && configVal.length > 0) 
                        ? configVal 
                        : ['scene', 'ui-editor', 'logic-graph', 'layers', 'windows'];
                    
                    return (
                        <div key={category} style={styles.categoryCard}>
                            <h4 style={styles.categoryName}>{category}</h4>
                            <div style={styles.checkboxGroup}>
                                {(['scene', 'ui-editor', 'logic-graph', 'layers', 'windows'] as EditorContext[]).map(editor => (
                                    <label key={editor} style={styles.checkboxLabel}>
                                        <input 
                                            type="checkbox"
                                            checked={visibleEditors.includes(editor)}
                                            onChange={() => toggleEditorVisibility(category, editor)}
                                            style={styles.checkbox}
                                        />
                                        <span style={styles.editorLabel}>{editorLabels[editor]}</span>
                                    </label>
                                ))}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

const styles: { [key: string]: React.CSSProperties } = {
    container: {
        padding: '2rem',
        maxWidth: '1200px',
        margin: '0 auto',
    },
    title: {
        fontSize: '1.5rem',
        color: '#eee',
        marginBottom: '0.5rem',
    },
    description: {
        fontSize: '0.9rem',
        color: '#aaa',
        marginBottom: '2rem',
    },
    saveStatus: {
        padding: '0.75rem',
        backgroundColor: '#2a2a2a',
        border: '1px solid #555',
        borderRadius: '4px',
        marginBottom: '1.5rem',
        fontSize: '0.9rem',
        color: '#eee',
    },
    grid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
        gap: '1.5rem',
    },
    categoryCard: {
        backgroundColor: '#2a2a2a',
        border: '1px solid #444',
        borderRadius: '6px',
        padding: '1.25rem',
    },
    categoryName: {
        fontSize: '1rem',
        color: '#ddd',
        marginBottom: '1rem',
        borderBottom: '1px solid #444',
        paddingBottom: '0.5rem',
    },
    checkboxGroup: {
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem',
    },
    checkboxLabel: {
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
        cursor: 'pointer',
        padding: '0.25rem',
    },
    checkbox: {
        cursor: 'pointer',
        accentColor: '#007acc',
        width: '16px',
        height: '16px',
    },
    editorLabel: {
        fontSize: '0.9rem',
        color: '#ccc',
    },
};

export default CategoryVisibilityManager;

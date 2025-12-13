import React, { useState, useEffect } from 'react';
import { dataService } from '../../data/dataService';
import { useAuth } from '../../auth/AuthContext';

type EditorType = 'scene' | 'ui-editor' | 'logic-graph' | 'layers' | 'windows' | 'database';

interface EditorVisibilityConfig {
    id: string;
    roleName: string;
    visibleEditors: EditorType[];
}

const ROLES = [
    { name: 'superadmin', label: 'SuperAdmin', description: 'Platform developer - creates core systems & assets' },
    { name: 'template-admin', label: 'Template Admin', description: 'Mod creator - buys assets, configures & publishes mods' },
    { name: 'template-mod', label: 'Template Moderator', description: 'Moderates template content' },
    { name: 'template-designer', label: 'Template Designer', description: 'Designs UI/UX for templates' },
    { name: 'admin', label: 'Admin', description: 'General administration' },
    { name: 'moderator', label: 'Moderator', description: 'Content moderation' },
    { name: 'end-user', label: 'End User', description: 'Mod consumer - installs & uses mods' },
] as const;

const EDITORS = [
    { id: 'scene', label: 'Scene Editor', icon: '🎨' },
    { id: 'ui-editor', label: 'UI Editor', icon: '📐' },
    { id: 'logic-graph', label: 'Logic Graph', icon: '🔗' },
    { id: 'layers', label: 'Layers', icon: '📚' },
    { id: 'windows', label: 'Windows Editor', icon: '🪟' },
    { id: 'database', label: 'Database Editor', icon: '🗄️' },
] as const;

const EditorVisibilityManager: React.FC = () => {
    const { user } = useAuth();
    const isSuperAdmin = user?.labels?.includes('superadmin');
    const [roleConfigs, setRoleConfigs] = useState<Record<string, EditorType[]>>({});
    const [originalConfigs, setOriginalConfigs] = useState<Record<string, EditorType[]>>({});
    const [configIds, setConfigIds] = useState<Record<string, string>>({});
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [saveStatus, setSaveStatus] = useState<string | null>(null);
    const [cooldownRemaining, setCooldownRemaining] = useState(0);

    useEffect(() => {
        loadConfigs();
    }, []);

    const loadConfigs = async () => {
        try {
            setIsLoading(true);
            const configs = await dataService.getAll<EditorVisibilityConfig>('EDITOR_VISIBILITY_CONFIG');
            const configMap: Record<string, EditorType[]> = {};
            const idMap: Record<string, string> = {};
            
            configs.forEach((config) => {
                configMap[config.roleName] = config.visibleEditors || [];
                idMap[config.roleName] = config.id;
            });
            
            setRoleConfigs(configMap);
            setOriginalConfigs(configMap);
            setConfigIds(idMap);
        } catch (err) {
            console.error('[EditorVisibilityManager] Failed to load configs:', err);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        let interval: NodeJS.Timeout;
        if (cooldownRemaining > 0) {
            interval = setInterval(() => {
                setCooldownRemaining(prev => Math.max(0, prev - 1));
            }, 1000);
        }
        return () => {
            if (interval) clearInterval(interval);
        };
    }, [cooldownRemaining]);

    const toggleEditorVisibility = (roleName: string, editor: EditorType) => {
        const currentVisibility = roleConfigs[roleName] || ['scene', 'ui-editor', 'logic-graph', 'layers', 'windows', 'database'];
        const newVisibility = currentVisibility.includes(editor)
            ? currentVisibility.filter(e => e !== editor)
            : [...currentVisibility, editor];
        
        setRoleConfigs(prev => ({ ...prev, [roleName]: newVisibility }));
    };

    const hasChanges = () => {
        return JSON.stringify(roleConfigs) !== JSON.stringify(originalConfigs);
    };

    const handleSave = async () => {
        // Permission check
        if (!isSuperAdmin) {
            // Check if admin is trying to modify forbidden roles
            for (const roleName of Object.keys(roleConfigs)) {
                if (roleName === 'template-admin' || roleName === 'superadmin') {
                    if (JSON.stringify(roleConfigs[roleName]) !== JSON.stringify(originalConfigs[roleName])) {
                        setSaveStatus('❌ Only SuperAdmins can modify SuperAdmin/Template-Admin roles');
                        setTimeout(() => setSaveStatus(null), 3000);
                        return;
                    }
                }
            }
        }

        setIsSaving(true);
        setSaveStatus('💾 Saving changes...');

        try {
            const rolesToUpdate = Object.keys(roleConfigs).filter(roleName => {
                return JSON.stringify(roleConfigs[roleName]) !== JSON.stringify(originalConfigs[roleName]);
            });

            for (const roleName of rolesToUpdate) {
                const existingConfigId = configIds[roleName];
                const newVisibility = roleConfigs[roleName];
                
                if (existingConfigId) {
                    await dataService.update('EDITOR_VISIBILITY_CONFIG', existingConfigId, {
                        visibleEditors: newVisibility
                    } as any);
                } else {
                    const newConfig = await dataService.create('EDITOR_VISIBILITY_CONFIG', {
                        roleName: roleName,
                        visibleEditors: newVisibility
                    } as any);
                    setConfigIds(prev => ({ ...prev, [roleName]: newConfig.id }));
                }
            }
            
            setOriginalConfigs({ ...roleConfigs });
            setSaveStatus(`✅ Successfully saved ${rolesToUpdate.length} role configuration(s)`);
            setCooldownRemaining(30);
            setTimeout(() => setSaveStatus(null), 3000);
        } catch (err: any) {
            console.error('[EditorVisibilityManager] Failed to save:', err);
            setSaveStatus(`❌ Error: ${err.message}`);
            setTimeout(() => setSaveStatus(null), 5000);
        } finally {
            setIsSaving(false);
        }
    };

    const handleReset = () => {
        setRoleConfigs({ ...originalConfigs });
        setSaveStatus(null);
    };

    if (isLoading) {
        return <div style={styles.container}>Loading...</div>;
    }

    return (
        <div style={styles.container}>
            <h3 style={styles.title}>Editor Visibility per Role</h3>
            <p style={styles.description}>
                {isSuperAdmin 
                    ? 'Configure which editors are available to each role including your own SuperAdmin role. Changes require clicking the Save button.'
                    : 'Configure which editors are available to Moderators. Changes require clicking the Save button.'}
            </p>
            
            {saveStatus && (
                <div style={styles.saveStatus}>{saveStatus}</div>
            )}

            <div style={styles.buttonBar}>
                <button 
                    onClick={handleSave}
                    disabled={!hasChanges() || isSaving || cooldownRemaining > 0}
                    style={{
                        ...styles.saveButton,
                        ...((!hasChanges() || isSaving || cooldownRemaining > 0) && styles.disabledButton)
                    }}
                >
                    {cooldownRemaining > 0 
                        ? `Save (wait ${cooldownRemaining}s)` 
                        : isSaving 
                        ? 'Saving...' 
                        : 'Save Changes'}
                </button>
                <button 
                    onClick={handleReset}
                    disabled={!hasChanges() || isSaving}
                    style={{
                        ...styles.resetButton,
                        ...((!hasChanges() || isSaving) && styles.disabledButton)
                    }}
                >
                    Reset
                </button>
            </div>

            <div style={styles.grid}>
                {ROLES.map(role => {
                    // Show roles based on user permissions
                    if (!isSuperAdmin) {
                        // Admins/Template-Admins can only see/edit lower roles
                        if (role.name === 'superadmin' || role.name === 'template-admin') {
                            return null;
                        }
                    }

                    const visibleEditors = roleConfigs[role.name] || ['scene', 'ui-editor', 'logic-graph', 'layers', 'windows', 'database'];
                    
                    return (
                        <div key={role.name} style={styles.roleCard}>
                            <h4 style={styles.roleName}>{role.label}</h4>
                            <p style={styles.roleDescription}>{role.description}</p>
                            <div style={styles.editorGrid}>
                                {EDITORS.map(editor => (
                                    <label key={editor.id} style={styles.editorLabel}>
                                        <input 
                                            type="checkbox"
                                            checked={visibleEditors.includes(editor.id as EditorType)}
                                            onChange={() => toggleEditorVisibility(role.name, editor.id as EditorType)}
                                            style={styles.checkbox}
                                        />
                                        <span style={styles.editorIcon}>{editor.icon}</span>
                                        <span style={styles.editorText}>{editor.label}</span>
                                    </label>
                                ))}
                            </div>
                        </div>
                    );
                })}
            </div>

            {isSuperAdmin && (
                <div style={styles.infoBox}>
                    <strong>ℹ️ Role Hierarchy:</strong>
                    <ul style={styles.infoList}>
                        <li><strong>SuperAdmin:</strong> System administrators with full access</li>
                        <li><strong>Template Admin:</strong> Template owner - manages content & team</li>
                        <li><strong>Template Mod:</strong> Moderates template content</li>
                        <li><strong>Template Designer:</strong> Designs UI/UX for templates</li>
                        <li><strong>Admin:</strong> Legacy admin role</li>
                        <li><strong>Moderator:</strong> Content moderators - configurable editor access</li>
                    </ul>
                </div>
            )}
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
        lineHeight: 1.5,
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
        marginBottom: '2rem',
    },
    roleCard: {
        backgroundColor: '#2a2a2a',
        border: '1px solid #444',
        borderRadius: '6px',
        padding: '1.5rem',
    },
    roleName: {
        fontSize: '1.1rem',
        color: '#ddd',
        marginBottom: '0.5rem',
    },
    roleDescription: {
        fontSize: '0.85rem',
        color: '#888',
        marginBottom: '1.25rem',
        fontStyle: 'italic',
    },
    editorGrid: {
        display: 'flex',
        flexDirection: 'column',
        gap: '0.75rem',
    },
    editorLabel: {
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
        cursor: 'pointer',
        padding: '0.5rem',
        borderRadius: '4px',
        transition: 'background-color 0.2s',
    },
    checkbox: {
        cursor: 'pointer',
        accentColor: '#007acc',
        width: '18px',
        height: '18px',
    },
    editorIcon: {
        fontSize: '1.2rem',
    },
    editorText: {
        fontSize: '0.9rem',
        color: '#ccc',
        flex: 1,
    },
    infoBox: {
        backgroundColor: '#1e2a3a',
        border: '1px solid #2196f3',
        borderRadius: '6px',
        padding: '1.25rem',
        color: '#ccc',
        fontSize: '0.9rem',
    },
    infoList: {
        marginTop: '0.75rem',
        marginBottom: 0,
        paddingLeft: '1.5rem',
        lineHeight: 1.8,
    },
    buttonBar: {
        display: 'flex',
        gap: '1rem',
        marginBottom: '2rem',
        paddingTop: '1rem',
        borderTop: '1px solid #444',
    },
    saveButton: {
        padding: '0.75rem 2rem',
        backgroundColor: '#007acc',
        color: '#fff',
        border: 'none',
        borderRadius: '4px',
        cursor: 'pointer',
        fontSize: '0.95rem',
        fontWeight: 'bold',
        transition: 'background-color 0.2s',
    },
    resetButton: {
        padding: '0.75rem 2rem',
        backgroundColor: '#555',
        color: '#fff',
        border: 'none',
        borderRadius: '4px',
        cursor: 'pointer',
        fontSize: '0.95rem',
        transition: 'background-color 0.2s',
    },
    disabledButton: {
        backgroundColor: '#3a3a3a',
        color: '#777',
        cursor: 'not-allowed',
        opacity: 0.6,
    },
};

export default EditorVisibilityManager;

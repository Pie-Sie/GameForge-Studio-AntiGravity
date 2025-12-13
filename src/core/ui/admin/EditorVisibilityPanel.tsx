import React, { useState, useEffect } from 'react';
import { useAuth } from '../../auth/AuthContext';

interface AssetEditorVisibility {
    assetId: string;
    assetName: string;
    editors: {
        scene: boolean;
        'ui-editor': boolean;
        'logic-graph': boolean;
        windows: boolean;
    };
}

const EditorVisibilityPanel: React.FC = () => {
    const { user } = useAuth();
    const [assets, setAssets] = useState<AssetEditorVisibility[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadAssets();
    }, []);

    const loadAssets = async () => {
        try {
            // For now, use mock data until dataService is extended
            const mockAssets: AssetEditorVisibility[] = [
                {
                    assetId: 'asset-1',
                    assetName: 'Fitness Tracker',
                    editors: {
                        scene: true,
                        'ui-editor': true,
                        'logic-graph': true,
                        windows: true,
                    }
                },
                {
                    assetId: 'asset-2',
                    assetName: 'Task Manager',
                    editors: {
                        scene: false,
                        'ui-editor': true,
                        'logic-graph': true,
                        windows: true,
                    }
                },
                {
                    assetId: 'asset-3',
                    assetName: 'Game RPG',
                    editors: {
                        scene: true,
                        'ui-editor': true,
                        'logic-graph': true,
                        windows: false,
                    }
                }
            ];
            setAssets(mockAssets);
        } catch (error) {
            console.error('Failed to load assets:', error);
        } finally {
            setLoading(false);
        }
    };

    const updateEditorVisibility = async (assetId: string, editor: string, enabled: boolean) => {
        try {
            const updatedAssets = assets.map(asset =>
                asset.assetId === assetId
                    ? {
                        ...asset,
                        editors: {
                            ...asset.editors,
                            [editor]: enabled
                        }
                    }
                    : asset
            );
            setAssets(updatedAssets);

            // TODO: Save to dataService when methods are available
            console.log('Updated editor visibility for asset:', assetId, { [editor]: enabled });
        } catch (error) {
            console.error('Failed to update editor visibility:', error);
            // Revert on error
            loadAssets();
        }
    };

    if (loading) {
        return <div style={{ padding: '2rem', color: '#ccc' }}>Loading assets...</div>;
    }

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <h4>Editor Visibility per Asset</h4>
                <p style={styles.description}>
                    Configure which editors are available for each asset. This affects what Template Admins can see and use.
                </p>
            </div>

            <div style={styles.assetList}>
                {assets.map(asset => (
                    <div key={asset.assetId} style={styles.assetCard}>
                        <h5 style={styles.assetName}>{asset.assetName}</h5>
                        <div style={styles.editorGrid}>
                            {Object.entries(asset.editors).map(([editor, enabled]) => (
                                <div key={editor} style={styles.editorItem}>
                                    <label style={styles.checkboxLabel}>
                                        <input
                                            type="checkbox"
                                            checked={enabled}
                                            onChange={(e) => updateEditorVisibility(asset.assetId, editor, e.target.checked)}
                                            style={styles.checkbox}
                                        />
                                        <span style={styles.editorName}>
                                            {editor === 'ui-editor' ? 'UI Editor' :
                                             editor === 'logic-graph' ? 'Logic Graph' :
                                             editor.charAt(0).toUpperCase() + editor.slice(1)}
                                        </span>
                                    </label>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

const styles: { [key: string]: React.CSSProperties } = {
    container: {
        padding: '1rem',
        height: '100%',
        overflowY: 'auto',
    },
    header: {
        marginBottom: '2rem',
    },
    description: {
        color: '#aaa',
        margin: '0.5rem 0 0 0',
        fontSize: '0.9rem',
    },
    assetList: {
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
    },
    assetCard: {
        backgroundColor: '#333',
        border: '1px solid #444',
        borderRadius: '8px',
        padding: '1rem',
    },
    assetName: {
        margin: '0 0 1rem 0',
        color: '#fff',
        fontSize: '1.1rem',
    },
    editorGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '1rem',
    },
    editorItem: {
        display: 'flex',
        alignItems: 'center',
    },
    checkboxLabel: {
        display: 'flex',
        alignItems: 'center',
        cursor: 'pointer',
        color: '#ccc',
        fontSize: '0.9rem',
    },
    checkbox: {
        marginRight: '0.5rem',
        cursor: 'pointer',
    },
    editorName: {
        flex: 1,
    },
};

export default EditorVisibilityPanel;
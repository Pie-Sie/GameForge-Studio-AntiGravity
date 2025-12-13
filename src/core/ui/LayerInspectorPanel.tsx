import React, { useState, useEffect } from 'react';
import { EventBus } from '../ecs/EventBus';
import { LayerLibraryService, LayerItem } from '../services/logicgraph/LayerLibraryService';
import { CanvasSessionService } from '../services/logicgraph/CanvasSessionService';
import styles from './LayerInspectorPanel.module.css';

interface LayerInspectorPanelProps {
    selectedLayerItemId?: string;
}

const LayerInspectorPanel: React.FC<LayerInspectorPanelProps> = ({
    selectedLayerItemId
}) => {
    const [selectedLayerItem, setSelectedLayerItem] = useState<LayerItem | null>(null);
    const [selectionSource, setSelectionSource] = useState<'layers-panel' | 'canvas' | null>(null);
    const [canvasId, setCanvasId] = useState<string | null>(null);
    const [editedName, setEditedName] = useState<string>('');

    const layerLibrary = LayerLibraryService.getInstance();
    const canvasSession = CanvasSessionService.getInstance();

    // Subscribe to selection events
    useEffect(() => {
        const eventBus = EventBus.getInstance();

        // LayersPanel Node Selection
        const handleNodeSelected = (payload: any) => {
            const layerItem = layerLibrary.getItem(payload.nodeId);
            if (layerItem) {
                setSelectedLayerItem(layerItem);
                setEditedName(layerItem.name);
                setSelectionSource('layers-panel');

                // Check if node is on canvas
                const cId = canvasSession.getCanvasIdForLayerItem(payload.nodeId);
                setCanvasId(cId);
            }
        };

        // LayersPanel Group Selection
        const handleGroupSelected = (payload: any) => {
            const layerItem = layerLibrary.getItem(payload.groupId);
            if (layerItem) {
                setSelectedLayerItem(layerItem);
                setEditedName(layerItem.name);
                setSelectionSource('layers-panel');

                // Check if group is on canvas
                const cId = canvasSession.getCanvasIdForLayerItem(payload.groupId);
                setCanvasId(cId);
            }
        };

        // Subscribe handlers
        eventBus.subscribe('layer:node-selected', handleNodeSelected);
        eventBus.subscribe('layer:group-selected', handleGroupSelected);

        // Cleanup: unsubscribe using EventBus.unsubscribe()
        return () => {
            eventBus.unsubscribe('layer:node-selected', handleNodeSelected);
            eventBus.unsubscribe('layer:group-selected', handleGroupSelected);
        };
    }, []);

    // Handle external prop changes
    useEffect(() => {
        if (selectedLayerItemId) {
            const layerItem = layerLibrary.getItem(selectedLayerItemId);
            if (layerItem) {
                setSelectedLayerItem(layerItem);
                setEditedName(layerItem.name);

                const cId = canvasSession.getCanvasIdForLayerItem(selectedLayerItemId);
                setCanvasId(cId);
            }
        }
    }, [selectedLayerItemId]);

    const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setEditedName(e.target.value);
    };

    const handleNameSave = () => {
        if (selectedLayerItem && editedName.trim() !== '') {
            layerLibrary.updateItem(selectedLayerItem.id, { name: editedName.trim() });
            setSelectedLayerItem({ ...selectedLayerItem, name: editedName.trim() });
        }
    };

    const handleNameKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            handleNameSave();
        }
    };

    if (!selectedLayerItem) {
        return (
            <div className={styles.container}>
                <div className={styles.header}>
                    <h3>📋 Layer Inspector</h3>
                </div>
                <div className={styles.emptyState}>
                    <p>No item selected</p>
                    <p className={styles.hint}>
                        Select a node or group from the Layers Panel or Canvas
                    </p>
                </div>
            </div>
        );
    }

    const isLoaded = canvasId !== null;
    const metadata = selectedLayerItem.metadata || {};

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <h3>📋 Layer Inspector</h3>
                <span className={styles.sourceLabel}>
                    {selectionSource === 'layers-panel' ? '🗂️ Layers' : '🎨 Canvas'}
                </span>
            </div>

            <div className={styles.content}>
                {/* Name Field */}
                <div className={styles.field}>
                    <label className={styles.label}>Name</label>
                    <div className={styles.inputRow}>
                        <input
                            type="text"
                            className={styles.input}
                            value={editedName}
                            onChange={handleNameChange}
                            onBlur={handleNameSave}
                            onKeyPress={handleNameKeyPress}
                            placeholder="Enter name..."
                        />
                    </div>
                </div>

                {/* Type Field */}
                <div className={styles.field}>
                    <label className={styles.label}>Type</label>
                    <div className={styles.value}>
                        {selectedLayerItem.type === 'node' ? '🔷 Node' : '📦 Group'}
                    </div>
                </div>

                {/* Status Field */}
                <div className={styles.field}>
                    <label className={styles.label}>Status</label>
                    <div className={styles.value}>
                        {isLoaded ? (
                            <span className={styles.statusLoaded}>✓ ON</span>
                        ) : (
                            <span className={styles.statusUnloaded}>○ LIB</span>
                        )}
                    </div>
                </div>

                {/* IDs Section */}
                <div className={styles.section}>
                    <h4 className={styles.sectionTitle}>IDs</h4>

                    <div className={styles.field}>
                        <label className={styles.label}>Layer ID</label>
                        <div className={styles.valueCode}>{selectedLayerItem.id}</div>
                    </div>

                    {canvasId && (
                        <>
                            <div className={styles.field}>
                                <label className={styles.label}>Canvas ID</label>
                                <div className={styles.valueCode}>{canvasId}</div>
                            </div>

                            {selectedLayerItem.type === 'node' && (
                                <div className={styles.field}>
                                    <label className={styles.label}>Node ID</label>
                                    <div className={styles.valueCode} title="Internal Node UUID">
                                        {canvasId}
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </div>

                {/* Metadata Section */}
                <div className={styles.section}>
                    <h4 className={styles.sectionTitle}>Metadata</h4>

                    {selectedLayerItem.type === 'node' && metadata.nodeType && (
                        <div className={styles.field}>
                            <label className={styles.label}>Node Type</label>
                            <div className={styles.value}>{metadata.nodeType}</div>
                        </div>
                    )}

                    {metadata.properties && (
                        <div className={styles.field}>
                            <label className={styles.label}>Properties</label>
                            <div className={styles.jsonContainer}>
                                <pre className={styles.jsonValue}>
                                    {JSON.stringify(metadata.properties, null, 2)}
                                </pre>
                            </div>
                        </div>
                    )}

                    {selectedLayerItem.type === 'group' && metadata.groupData && (
                        <>
                            <div className={styles.field}>
                                <label className={styles.label}>Nodes</label>
                                <div className={styles.value}>
                                    {metadata.groupData.nodeIds?.length || 0} nodes
                                </div>
                            </div>
                            <div className={styles.field}>
                                <label className={styles.label}>Dimensions</label>
                                <div className={styles.value}>
                                    {metadata.groupData.width} × {metadata.groupData.height}
                                </div>
                            </div>
                        </>
                    )}
                </div>

                {/* Timestamps */}
                <div className={styles.section}>
                    <h4 className={styles.sectionTitle}>Timestamps</h4>

                    <div className={styles.field}>
                        <label className={styles.label}>Created</label>
                        <div className={styles.value}>
                            {new Date(selectedLayerItem.createdAt).toLocaleString()}
                        </div>
                    </div>

                    {selectedLayerItem.modifiedAt && (
                        <div className={styles.field}>
                            <label className={styles.label}>Modified</label>
                            <div className={styles.value}>
                                {new Date(selectedLayerItem.modifiedAt).toLocaleString()}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default LayerInspectorPanel;

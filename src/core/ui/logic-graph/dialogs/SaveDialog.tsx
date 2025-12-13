import React, { useState, useMemo } from 'react';
import { DialogStyles, handleDialogInputKeyDown } from './DialogStyles';
import type { FunctionWidgetBinding, WidgetNodeBinding } from '../../../types/FunctionManifest';

export interface Group {
    id: string;
    name?: string;
    x: number;
    y: number;
    width: number;
    height: number;
    nodeIds?: string[];
}

/**
 * Widget definition from WindowDesign
 */
export interface WindowWidget {
    id: string;
    type: string;
    x: number;
    y: number;
    width?: number;
    height?: number;
    config?: Record<string, unknown>;
}

/**
 * Window design containing widgets
 */
export interface WindowDesign {
    id: string;
    name: string;
    widgets?: WindowWidget[];
}

export interface SaveDialogProps {
    saveName: string;
    setSaveName: (name: string) => void;
    saveDescription: string;
    setSaveDescription: (desc: string) => void;
    selectedGroupId: string | null;
    setSelectedGroupId: (id: string | null) => void;
    groups: Group[];
    selectedAsset: string;
    setSelectedAsset: (asset: string) => void;
    availableAssets: string[];
    onClose: () => void;
    onSave: (options: SaveFunctionOptions) => void;
    // NEW: Widget context for capturing bound widgets
    windowDesigns?: Record<string, WindowDesign>;
    activeWindowId?: string;
}

/**
 * Options passed to onSave callback
 */
export interface SaveFunctionOptions {
    includeWidgets: boolean;
    capturedWidgets: FunctionWidgetBinding[];
}

/**
 * @llm-debug-point SAVE_DIALOG
 * 
 * Debugging hints:
 * - WIDGET_SCAN: Check if windowDesigns is passed correctly
 * - WIDGET_MATCH: Check if widget.config.nodeId matches function nodeIds
 * - BINDING_CREATE: Check FunctionWidgetBinding structure
 */

/**
 * Dialog for saving a group as a reusable function
 * Part of SA/External Dev workflow - Functions can be reused in multiple Assets
 * 
 * @file SaveDialog.tsx
 * @module logic-graph/dialogs
 * 
 * @llm-instruction
 * Bei Bugs im Function Save:
 * 1. Prüfe selectedGroupId und nodeIds
 * 2. Prüfe windowDesigns prop (muss von parent übergeben werden)
 * 3. Prüfe capturedWidgets im onSave callback
 * 
 * @change-history
 * - 2025-11-28: Added Widget capture functionality (Function-Widget-Binding System)
 */
export const SaveDialog: React.FC<SaveDialogProps> = ({
    saveName,
    setSaveName,
    saveDescription,
    setSaveDescription,
    selectedGroupId,
    setSelectedGroupId,
    groups,
    selectedAsset,
    setSelectedAsset,
    availableAssets,
    onClose,
    onSave,
    windowDesigns,
    activeWindowId,
}) => {
    // State for widget inclusion option
    const [includeWidgets, setIncludeWidgets] = useState(true);
    
    // Get nodeIds of selected group
    const selectedGroup = useMemo(() => 
        groups.find(g => g.id === selectedGroupId),
        [groups, selectedGroupId]
    );
    
    const nodeIdsSet = useMemo(() => 
        new Set(selectedGroup?.nodeIds || []),
        [selectedGroup]
    );
    
    // Scan for widgets bound to nodes in this function
    const capturedWidgets = useMemo((): FunctionWidgetBinding[] => {
        if (!windowDesigns || nodeIdsSet.size === 0) return [];
        
        const bindings: FunctionWidgetBinding[] = [];
        
        // Debug log
        console.log('[SaveDialog][WIDGET_SCAN] Scanning windows for bound widgets...');
        console.log('[SaveDialog][WIDGET_SCAN] NodeIds in function:', Array.from(nodeIdsSet));
        
        // Scan all windows (or just active window)
        const windowsToScan = activeWindowId 
            ? { [activeWindowId]: windowDesigns[activeWindowId] }
            : windowDesigns;
        
        for (const [windowId, window] of Object.entries(windowsToScan)) {
            if (!window?.widgets) continue;
            
            for (const widget of window.widgets) {
                const config = widget.config as Record<string, unknown> | undefined;
                const nodeId = config?.nodeId as string | undefined;
                
                // Check if widget is bound to a node in this function
                if (nodeId && nodeIdsSet.has(nodeId)) {
                    console.log(`[SaveDialog][WIDGET_MATCH] Found widget "${widget.type}" bound to node "${nodeId}"`);
                    
                    // Create binding
                    const binding: FunctionWidgetBinding = {
                        widgetType: widget.type,
                        widgetConfig: {
                            ...config,
                            nodeId: undefined, // Remove absolute ID, will be remapped on import
                        },
                        nodeBindings: [{
                            nodeId: nodeId, // Will be remapped on import
                            portId: (config?.outputPortId as string) || 'output',
                            widgetProperty: (config?.boundProperty as string) || 'value',
                            direction: 'output' as const,
                        }],
                        position: {
                            x: widget.x,
                            y: widget.y,
                            width: widget.width,
                            height: widget.height,
                        },
                        instanceName: widget.id,
                    };
                    
                    bindings.push(binding);
                    console.log('[SaveDialog][BINDING_CREATE]', binding);
                }
            }
        }
        
        console.log(`[SaveDialog][WIDGET_SCAN] Total captured: ${bindings.length} widgets`);
        return bindings;
    }, [windowDesigns, activeWindowId, nodeIdsSet]);
    
    const handleSubmit = () => {
        if (selectedGroupId && saveName.trim()) {
            onSave({
                includeWidgets,
                capturedWidgets: includeWidgets ? capturedWidgets : [],
            });
        }
    };
    
    return (
        <div style={DialogStyles.overlay}>
            <div style={DialogStyles.modalCustomWidth('550px')}>
                <h3 style={DialogStyles.title}>💾 Save Group as Function</h3>
                
                <div style={DialogStyles.fieldContainer}>
                    <div>
                        <label style={DialogStyles.label}>Select Group *</label>
                        <select 
                            value={selectedGroupId || ''} 
                            onChange={(e) => {
                                setSelectedGroupId(e.target.value);
                                // Auto-fill name with group name
                                const group = groups.find(g => g.id === e.target.value);
                                if (group && !saveName) {
                                    setSaveName(group.name || 'Untitled Function');
                                }
                            }}
                            style={DialogStyles.input}
                        >
                            <option value="">-- Select a Group --</option>
                            {groups.map(g => (
                                <option key={g.id} value={g.id}>
                                    {g.name || `Group ${g.id.substring(0, 8)}`} ({g.nodeIds?.length || 0} nodes)
                                </option>
                            ))}
                        </select>
                    </div>
                    
                    <div>
                        <label style={DialogStyles.label}>Asset *</label>
                        <select 
                            value={selectedAsset} 
                            onChange={(e) => setSelectedAsset(e.target.value)}
                            style={DialogStyles.input}
                        >
                            {availableAssets.map(asset => (
                                <option key={asset} value={asset}>
                                    {asset}
                                </option>
                            ))}
                        </select>
                        <div style={{fontSize: '12px', color: '#888', marginTop: '4px'}}>
                            ℹ️ Functions belong to an Asset (Default for reusable functions)
                        </div>
                    </div>
                    
                    <div>
                        <label style={DialogStyles.label}>Function Name *</label>
                        <input 
                            type="text" 
                            value={saveName} 
                            onChange={(e) => setSaveName(e.target.value)}
                            placeholder="e.g. HP Regeneration Function"
                            style={DialogStyles.input}
                            onKeyDown={(e) => {
                                handleDialogInputKeyDown(e);
                                
                                if (e.key === 'Enter' && selectedGroupId && saveName.trim()) {
                                    handleSubmit();
                                }
                            }}
                        />
                    </div>
                    
                    <div>
                        <label style={DialogStyles.label}>Description</label>
                        <textarea 
                            value={saveDescription} 
                            onChange={(e) => setSaveDescription(e.target.value)}
                            placeholder="Beschreibung der Funktion"
                            style={DialogStyles.textarea}
                            onKeyDown={handleDialogInputKeyDown}
                        />
                    </div>
                    
                    {/* NEW: Widget Include Option */}
                    {capturedWidgets.length > 0 && (
                        <div style={{
                            padding: '12px',
                            backgroundColor: '#1a3a1a',
                            borderRadius: '6px',
                            border: '1px solid #2d5a2d',
                            marginTop: '8px'
                        }}>
                            <label style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                cursor: 'pointer',
                                color: '#9fdf9f'
                            }}>
                                <input
                                    type="checkbox"
                                    checked={includeWidgets}
                                    onChange={(e) => setIncludeWidgets(e.target.checked)}
                                    style={{ width: '18px', height: '18px' }}
                                />
                                <span style={{ fontWeight: 'bold' }}>
                                    🎨 Include {capturedWidgets.length} Widget{capturedWidgets.length !== 1 ? 's' : ''}
                                </span>
                            </label>
                            <div style={{ 
                                fontSize: '12px', 
                                color: '#7fbf7f', 
                                marginTop: '6px',
                                marginLeft: '26px'
                            }}>
                                Widgets bound to nodes in this function:
                                <ul style={{ margin: '4px 0 0 16px', padding: 0 }}>
                                    {capturedWidgets.map((w, i) => (
                                        <li key={i} style={{ marginBottom: '2px' }}>
                                            {w.widgetType} → {w.nodeBindings[0]?.nodeId.substring(0, 12)}...
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    )}
                    
                    {/* Info when no widgets found */}
                    {capturedWidgets.length === 0 && selectedGroupId && (
                        <div style={{
                            padding: '10px',
                            backgroundColor: '#2a2a2a',
                            borderRadius: '6px',
                            fontSize: '12px',
                            color: '#888',
                            marginTop: '8px'
                        }}>
                            ℹ️ No widgets bound to nodes in this group. 
                            Function will be saved without visual components.
                        </div>
                    )}
                    
                    <div style={DialogStyles.infoText}>
                        ℹ️ Functions can be reused in multiple Assets
                    </div>
                </div>
                
                <div style={DialogStyles.actions}>
                    <button style={DialogStyles.cancelButton} onClick={onClose}>
                        Cancel
                    </button>
                    <button
                        style={(selectedGroupId && saveName.trim()) ? DialogStyles.primaryButton : DialogStyles.disabledButton}
                        onClick={handleSubmit}
                        disabled={!selectedGroupId || !saveName.trim()}
                    >
                        {includeWidgets && capturedWidgets.length > 0 
                            ? `Save Function + ${capturedWidgets.length} Widget${capturedWidgets.length !== 1 ? 's' : ''}`
                            : 'Save Function'
                        }
                    </button>
                </div>
            </div>
        </div>
    );
};

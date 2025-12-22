/**
 * DropTableEditor.tsx
 * 
 * Visual Editor for Drop Tables (Phase 2.4.1)
 * Allows creating, editing, and managing loot tables.
 */

import React, { useState, useEffect } from 'react';
import { DropManager } from '../../drop/DropManager';
import { DropTableDocument, DropEntry } from '../../types/drop.types';
import { createDefaultDropTable, TRIGGER_TYPES, TriggerType, validateDropEntry } from '../../data/schema/DropTable';
import { DataflowServiceRegistry } from '../admin/dataflow-debugging/DataflowServiceRegistry';
import './DatabaseEditor.css'; // Re-use styles for now

declare global {
    interface Window {
        __DEBUG_DROP_TABLE_EDITOR__?: boolean;
        GameForgeData?: any; // Avoiding full type import to prevent cycles
    }
}

const DEBUG = () => window.__DEBUG_DROP_TABLE_EDITOR__ ?? false;

interface DropTableEditorProps {
    onClose?: () => void;
}

const DropTableEditor: React.FC<DropTableEditorProps> = ({ onClose }) => {
    const [tables, setTables] = useState<DropTableDocument[]>([]);
    const [selectedTable, setSelectedTable] = useState<DropTableDocument | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    // Edit State
    const [editName, setEditName] = useState('');
    const [editTrigger, setEditTrigger] = useState<TriggerType>('manual');
    const [entries, setEntries] = useState<DropEntry[]>([]);

    const dropManager = DropManager.getInstance();

    // Load tables on mount
    useEffect(() => {
        loadTables();
        DataflowServiceRegistry.registerTriggerCallback('drop-table-editor', () => {
            console.log('[DropTableEditor] 🎯 TRIGGERED - State:', {
                tablesCount: tables.length,
                selectedId: selectedTable?.tableId
            });
        });
    }, []);

    // Update edit state when selection changes
    useEffect(() => {
        if (selectedTable) {
            setEditName(selectedTable.name);
            setEditTrigger(selectedTable.triggerType);
            try {
                setEntries(JSON.parse(selectedTable.entries));
            } catch (e) {
                console.error('Failed to parse entries', e);
                setEntries([]);
            }
        } else {
            setEditName('');
            setEntries([]);
        }
    }, [selectedTable]);

    const loadTables = async () => {
        setIsLoading(true);
        const result = await dropManager.listDropTables();
        setTables(result);
        setIsLoading(false);
    };

    const handleCreateNew = async () => {
        const name = prompt('Enter table name:', 'New Drop Table');
        if (!name) return;

        // Use current project/mod ID context if available, fallback to 'default'
        const partial = createDefaultDropTable('default-mod', name);

        // Create via Manager
        const created = await dropManager.createDropTable(partial);
        if (created) {
            loadTables();
            setSelectedTable(created);
        } else {
            alert('Failed to create table. Check console.');
        }
    };

    const handleSave = async () => {
        if (!selectedTable) return;

        try {
            const updatedEntries = JSON.stringify(entries);
            const updates: Partial<DropTableDocument> = {
                name: editName,
                triggerType: editTrigger,
                entries: updatedEntries
            };

            const result = await dropManager.updateDropTable(selectedTable.tableId, updates);
            if (result) {
                // Update list and selection
                setTables(prev => prev.map(t => t.tableId === result.tableId ? result : t));
                setSelectedTable(result);
                alert('Table saved successfully!');
            } else {
                alert('Failed to save table.');
            }
        } catch (e) {
            console.error(e);
            alert('Error saving table.');
        }
    };

    const handleDelete = async (e: React.MouseEvent, tableId: string) => {
        e.stopPropagation();
        if (!confirm('Delete this table?')) return;

        const success = await dropManager.deleteDropTable(tableId);
        if (success) {
            if (selectedTable?.tableId === tableId) setSelectedTable(null);
            loadTables();
        } else {
            alert('Failed to delete table.');
        }
    };

    // Entry Management
    const handleAddEntry = () => {
        const newEntry: DropEntry = {
            itemId: 'item-' + Date.now(),
            chance: 0.1,
            quantity: { min: 1, max: 1 }
        };
        setEntries([...entries, newEntry]);
    };

    const handleUpdateEntry = (index: number, field: keyof DropEntry, value: any) => {
        const newEntries = [...entries];
        newEntries[index] = { ...newEntries[index], [field]: value };
        setEntries(newEntries);
    };

    const handleUpdateQuantity = (index: number, type: 'min' | 'max', value: number) => {
        const newEntries = [...entries];
        newEntries[index] = {
            ...newEntries[index],
            quantity: {
                ...newEntries[index].quantity,
                [type]: value
            }
        };
        setEntries(newEntries);
    };

    const handleRemoveEntry = (index: number) => {
        const newEntries = [...entries];
        newEntries.splice(index, 1);
        setEntries(newEntries);
    };

    return (
        <div className="database-editor"> {/* Reusing DatabaseEditor layout classes */}
            <div className="database-editor-header">
                <h2>🎲 Drop Table Editor</h2>
                {/* NEW: DB Connection Badge & Controls */}
                <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '10px', marginRight: '20px' }}>
                    {/* We rely on the global DB Config, but showing it gives confidence */}
                    <span className="usage-badge usage-creates" title="Connected via DataService (Auto-Managed)">
                        🔗 Active DB: {window.GameForgeData?.getUseRemoteDb() ? 'REMOTE' : 'LOCAL'}
                    </span>
                </div>
                <button className="btn-close" onClick={onClose}>×</button>
            </div>

            <div className="database-editor-body">
                {/* List Panel */}
                <div className="database-editor-panel collections-panel" style={{ flex: '0 0 250px' }}>
                    <div className="panel-header">
                        <h3>Tables</h3>
                        <button className="btn-primary btn-sm" onClick={handleCreateNew}>+ New</button>
                    </div>
                    <div className="panel-body">
                        {isLoading ? <div>Loading...</div> : (
                            <ul className="collection-list">
                                {tables.map(table => (
                                    <li
                                        key={table.tableId}
                                        className={`collection-item ${selectedTable?.tableId === table.tableId ? 'selected' : ''}`}
                                        onClick={() => setSelectedTable(table)}
                                    >
                                        <span className="collection-name">{table.name}</span>
                                        <button className="btn-delete-inline" onClick={(e) => handleDelete(e, table.tableId)}>🗑️</button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>

                {/* Editor Panel */}
                <div className="database-editor-panel schema-panel" style={{ flex: 1 }}>
                    <div className="panel-header">
                        <h3>{selectedTable ? 'Edit Table' : 'Select a Table'}</h3>
                        {selectedTable && (
                            <button className="btn-primary btn-sm" onClick={handleSave}>💾 Save Changes</button>
                        )}
                    </div>
                    <div className="panel-body">
                        {selectedTable ? (
                            <div style={{ padding: '1rem' }}>
                                <div className="form-group" style={{ marginBottom: '1rem' }}>
                                    <label>Name:</label>
                                    <input
                                        type="text"
                                        value={editName}
                                        onChange={e => setEditName(e.target.value)}
                                        style={{ width: '100%', padding: '0.5rem', background: '#333', border: '1px solid #555', color: '#fff' }}
                                    />
                                </div>
                                <div className="form-group" style={{ marginBottom: '1rem' }}>
                                    <label>Trigger:</label>
                                    <select
                                        value={editTrigger}
                                        onChange={e => setEditTrigger(e.target.value as TriggerType)}
                                        style={{ width: '100%', padding: '0.5rem', background: '#333', border: '1px solid #555', color: '#fff' }}
                                    >
                                        {TRIGGER_TYPES.map(t => (
                                            <option key={t} value={t}>{t}</option>
                                        ))}
                                    </select>
                                </div>

                                <h4>Entries ({entries.length})</h4>
                                <table className="schema-table" style={{ width: '100%' }}>
                                    <thead>
                                        <tr>
                                            <th>Item ID</th>
                                            <th>Chance (0-1)</th>
                                            <th>Qty Min</th>
                                            <th>Qty Max</th>
                                            <th>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {entries.map((entry, idx) => (
                                            <tr key={idx}>
                                                <td>
                                                    <input
                                                        type="text"
                                                        value={entry.itemId}
                                                        onChange={e => handleUpdateEntry(idx, 'itemId', e.target.value)}
                                                        style={{ width: '100%', background: 'transparent', border: 'none', color: '#fff' }}
                                                    />
                                                </td>
                                                <td>
                                                    <input
                                                        type="number"
                                                        step="0.01" min="0" max="1"
                                                        value={entry.chance}
                                                        onChange={e => handleUpdateEntry(idx, 'chance', parseFloat(e.target.value))}
                                                        style={{ width: '60px', background: 'transparent', border: 'none', color: '#fff' }}
                                                    />
                                                </td>
                                                <td>
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        value={entry.quantity.min}
                                                        onChange={e => handleUpdateQuantity(idx, 'min', parseInt(e.target.value))}
                                                        style={{ width: '40px', background: 'transparent', border: 'none', color: '#fff' }}
                                                    />
                                                </td>
                                                <td>
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        value={entry.quantity.max}
                                                        onChange={e => handleUpdateQuantity(idx, 'max', parseInt(e.target.value))}
                                                        style={{ width: '40px', background: 'transparent', border: 'none', color: '#fff' }}
                                                    />
                                                </td>
                                                <td>
                                                    <button className="btn-delete-inline" onClick={() => handleRemoveEntry(idx)}>🗑️</button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                                <button className="btn-secondary btn-sm" style={{ marginTop: '1rem' }} onClick={handleAddEntry}>+ Add Entry</button>
                            </div>
                        ) : (
                            <div className="empty-state">Please select a table from the list or create a new one.</div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DropTableEditor;

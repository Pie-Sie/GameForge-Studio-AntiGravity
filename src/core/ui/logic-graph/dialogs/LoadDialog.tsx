import React from 'react';
import { DialogStyles } from './DialogStyles';

export interface SavedFunction {
    key: string;
    name: string;
    description: string;
    timestamp: number;
    isFunction: boolean;
    isAsset: boolean;
}

export interface LoadDialogProps {
    savedFunctions: SavedFunction[];
    onClose: () => void;
    onLoad: (key: string) => void;
    onDelete: (key: string, name: string) => void;
}

/**
 * Dialog for loading saved functions/graphs from localStorage
 * Part of SA/External Dev workflow - Lists all saved functions with metadata
 */
export const LoadDialog: React.FC<LoadDialogProps> = ({
    savedFunctions,
    onClose,
    onLoad,
    onDelete,
}) => {
    return (
        <div style={DialogStyles.overlay}>
            <div style={{
                ...DialogStyles.modalCustomWidth('600px'),
                maxHeight: '70vh',
                overflow: 'auto',
            }}>
                <h3 style={DialogStyles.title}>📂 Load Logic Graph</h3>
                
                <div style={{ marginBottom: '20px' }}>
                    {savedFunctions.length === 0 ? (
                        <p style={{ color: '#aaa', fontSize: '13px', textAlign: 'center' }}>
                            No saved graphs found.
                        </p>
                    ) : (
                        savedFunctions.map(fn => (
                            <div 
                                key={fn.key} 
                                style={{
                                    padding: '12px',
                                    backgroundColor: '#1e1e1e',
                                    borderRadius: '4px',
                                    marginBottom: '8px',
                                    border: '1px solid #3e3e42',
                                    cursor: 'pointer',
                                }}
                                onClick={() => onLoad(fn.key)}
                            >
                                <div style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center'
                                }}>
                                    <div>
                                        <div style={{
                                            color: '#fff',
                                            fontSize: '14px',
                                            fontWeight: 'bold',
                                            marginBottom: '4px'
                                        }}>
                                            {fn.name}
                                            {fn.isFunction && (
                                                <span style={{
                                                    marginLeft: '8px',
                                                    padding: '2px 6px',
                                                    backgroundColor: '#0e639c',
                                                    fontSize: '10px',
                                                    borderRadius: '3px'
                                                }}>
                                                    Function
                                                </span>
                                            )}
                                            {fn.isAsset && (
                                                <span style={{
                                                    marginLeft: '8px',
                                                    padding: '2px 6px',
                                                    backgroundColor: '#16a34a',
                                                    fontSize: '10px',
                                                    borderRadius: '3px'
                                                }}>
                                                    Asset
                                                </span>
                                            )}
                                        </div>
                                        {fn.description && (
                                            <div style={{
                                                color: '#aaa',
                                                fontSize: '12px',
                                                marginBottom: '4px'
                                            }}>
                                                {fn.description}
                                            </div>
                                        )}
                                        <div style={{ color: '#666', fontSize: '11px' }}>
                                            {new Date(fn.timestamp).toLocaleString()}
                                        </div>
                                    </div>
                                    <button 
                                        style={{
                                            padding: '4px 8px',
                                            backgroundColor: '#dc2626',
                                            color: '#fff',
                                            border: 'none',
                                            borderRadius: '3px',
                                            fontSize: '11px',
                                            cursor: 'pointer'
                                        }}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onDelete(fn.key, fn.name);
                                        }}
                                    >
                                        🗑️ Delete
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </div>
                
                <div style={DialogStyles.actions}>
                    <button style={DialogStyles.cancelButton} onClick={onClose}>
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};

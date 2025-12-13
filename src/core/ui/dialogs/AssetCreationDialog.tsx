/**
 * AssetCreationDialog
 * DATAFLOW DEBUG: ui-asset-creation
 * 
 * DEBUG-PFLICHT-BLOCK
 * SuperAdmin Dialog zum Speichern des aktuellen Projekts als Asset-Template
 */
declare global {
    interface Window {
        __DEBUG_UI_ASSET_CREATION__?: boolean;
        __TRIGGER_UI_ASSET_CREATION__?: boolean;
    }
}
const DEBUG = () => window.__DEBUG_UI_ASSET_CREATION__ ?? false;

import React, { useState, useEffect } from 'react';
import { AssetManagerService } from '../../services/AssetManagerService';
import { databaseConfigService, DatabaseConfig } from '../../services/DatabaseConfigService';
import { DatabaseWizard } from './DatabaseWizard';
import { EventBus } from '../../ecs/EventBus';
import { DataflowServiceRegistry } from '../admin/dataflow-debugging/DataflowServiceRegistry';

/**
 * EXECUTION FLOW:
 * 
 *   [SuperAdmin: Click "Save as Asset"]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Step 1: Metadata Form   │ → Name, Description, Category, Price
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Step 2: Asset Preview   │ → Scan Nodes/Widgets/Functions
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Step 3: Confirmation    │ → AssetManagerService.saveAsAsset()
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ EventBus:               │
 *   │ 'asset:saved'           │
 *   └─────────────────────────┘
 */

interface AssetCreationDialogProps {
    isOpen: boolean;
    onClose: () => void;
    userRole: 'superadmin' | 'template-admin' | 'end-user';
}

interface AssetMetadata {
    name: string;
    description: string;
    category: 'productivity' | 'game' | 'utility' | 'custom';
    price: number;
    author: string;
    databaseConfigId?: string;  // Optional: Mit welcher DB wird dieses Asset verbunden?
}

interface AssetPreview {
    nodeCount: number;
    widgetCount: number;
    functionCount: number;
    nodes: string[];
    widgets: string[];
    functions: string[];
}

export const AssetCreationDialog: React.FC<AssetCreationDialogProps> = ({ isOpen, onClose, userRole }) => {
    const [step, setStep] = useState<1 | 2 | 3>(1);
    const [metadata, setMetadata] = useState<AssetMetadata>({
        name: '',
        description: '',
        category: 'custom',
        price: 0,
        author: '',
        databaseConfigId: undefined
    });
    const [preview, setPreview] = useState<AssetPreview>({
        nodeCount: 0,
        widgetCount: 0,
        functionCount: 0,
        nodes: [],
        widgets: [],
        functions: []
    });
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);
    const [showDatabaseWizard, setShowDatabaseWizard] = useState(false);
    const [availableConfigs, setAvailableConfigs] = useState<DatabaseConfig[]>([]);

    // Dataflow Debug Registration + Load Database Configs
    useEffect(() => {
        DataflowServiceRegistry.registerTriggerCallback('ui-asset-creation', () => {
            console.log('[AssetCreationDialog] 🎯 TRIGGERED - State:', {
                isOpen,
                step,
                metadata,
                preview,
                userRole,
                availableConfigsCount: availableConfigs.length
            });
        });

        // Load available database configs
        if (isOpen) {
            const configs = databaseConfigService.getAllConfigs();
            setAvailableConfigs(configs);
            if (DEBUG()) console.log('[AssetCreationDialog] Loaded', configs.length, 'database configs');
        }
    }, [isOpen, step, metadata, preview, userRole, availableConfigs]);

    // Role Check: Nur SuperAdmin darf den Dialog sehen
    if (userRole !== 'superadmin') {
        if (DEBUG()) {
            console.log('[AssetCreationDialog] Access denied - Role:', userRole);
        }
        return null;
    }

    if (!isOpen) return null;

    // Step 2: Asset Preview Scan
    const scanCurrentProject = async () => {
        if (DEBUG()) {
            console.log('[AssetCreationDialog] Scanning current project...');
        }

        try {
            // TODO: Implement actual scanning
            // const service = AssetManagerService.getInstance();
            // const scannedNodes = await service.collectCurrentGraph();
            // const scannedWidgets = await service.collectCurrentLayout();

            // Placeholder - später mit echtem Scan ersetzen
            const mockPreview: AssetPreview = {
                nodeCount: 0,
                widgetCount: 0,
                functionCount: 0,
                nodes: [],
                widgets: [],
                functions: []
            };

            setPreview(mockPreview);

            if (DEBUG()) {
                console.log('[AssetCreationDialog] Scan complete:', mockPreview);
            }

            setStep(2);
        } catch (error) {
            console.error('[AssetCreationDialog] Scan failed:', error);
            setError('Failed to scan project. Please try again.');
        }
    };

    // Step 3: Save Asset
    const handleSave = async () => {
        if (DEBUG()) {
            console.log('[AssetCreationDialog] Saving asset...', metadata);
        }

        setIsSaving(true);
        setError(null);

        try {
            const service = AssetManagerService.getInstance();
            const assetId = await service.saveAsAsset({
                name: metadata.name,
                description: metadata.description,
                category: metadata.category,
                price: metadata.price,
                author: metadata.author,
                version: '1.0.0'
            });

            if (assetId) {
                if (DEBUG()) {
                    console.log('[AssetCreationDialog] Asset saved:', assetId);
                }
                setSuccess(true);
                setStep(3);

                // Auto-close nach 1.5 Sekunden
                setTimeout(() => {
                    onClose();
                    resetDialog();
                }, 1500);
            } else {
                throw new Error('Asset ID not returned');
            }
        } catch (error) {
            console.error('[AssetCreationDialog] Save failed:', error);
            setError('Failed to save asset. Please try again.');
        } finally {
            setIsSaving(false);
        }
    };

    const resetDialog = () => {
        setStep(1);
        setMetadata({
            name: '',
            description: '',
            category: 'custom',
            price: 0,
            author: '',
            databaseConfigId: undefined
        });
        setPreview({
            nodeCount: 0,
            widgetCount: 0,
            functionCount: 0,
            nodes: [],
            widgets: [],
            functions: []
        });
        setError(null);
        setSuccess(false);
    };

    const handleClose = () => {
        if (!isSaving) {
            onClose();
            resetDialog();
        }
    };

    // Validation
    const isMetadataValid = metadata.name.trim().length > 0 && metadata.author.trim().length > 0;

    return (
        <div className="dialog-overlay" onClick={handleClose}>
            <div className="asset-creation-dialog" onClick={(e) => e.stopPropagation()}>
                {/* HEADER */}
                <div className="dialog-header">
                    <h2>🏭 Create Asset</h2>
                    <button className="close-button" onClick={handleClose}>✕</button>
                </div>

                {/* CONTENT */}
                <div className="dialog-content">
                    {/* Step Indicator */}
                    <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        marginBottom: '24px',
                        padding: '0 40px'
                    }}>
                        <div style={{
                            textAlign: 'center',
                            color: step >= 1 ? '#4ec9b0' : '#666666'
                        }}>
                            <div style={{
                                width: '32px',
                                height: '32px',
                                borderRadius: '50%',
                                backgroundColor: step >= 1 ? '#4ec9b0' : '#3e3e42',
                                color: step >= 1 ? '#1e1e1e' : '#666666',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                margin: '0 auto 8px',
                                fontWeight: 'bold'
                            }}>
                                1
                            </div>
                            <div style={{ fontSize: '12px' }}>Metadata</div>
                        </div>
                        <div style={{
                            textAlign: 'center',
                            color: step >= 2 ? '#4ec9b0' : '#666666'
                        }}>
                            <div style={{
                                width: '32px',
                                height: '32px',
                                borderRadius: '50%',
                                backgroundColor: step >= 2 ? '#4ec9b0' : '#3e3e42',
                                color: step >= 2 ? '#1e1e1e' : '#666666',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                margin: '0 auto 8px',
                                fontWeight: 'bold'
                            }}>
                                2
                            </div>
                            <div style={{ fontSize: '12px' }}>Preview</div>
                        </div>
                        <div style={{
                            textAlign: 'center',
                            color: step >= 3 ? '#4ec9b0' : '#666666'
                        }}>
                            <div style={{
                                width: '32px',
                                height: '32px',
                                borderRadius: '50%',
                                backgroundColor: step >= 3 ? '#4ec9b0' : '#3e3e42',
                                color: step >= 3 ? '#1e1e1e' : '#666666',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                margin: '0 auto 8px',
                                fontWeight: 'bold'
                            }}>
                                3
                            </div>
                            <div style={{ fontSize: '12px' }}>Confirm</div>
                        </div>
                    </div>

                    {/* Content */}
                    <div style={{ minHeight: '300px' }}>
                        {/* Step 1: Metadata Form */}
                        {step === 1 && (
                            <div>
                                <div style={{ marginBottom: '16px' }}>
                                    <label style={{
                                        display: 'block',
                                        marginBottom: '8px',
                                        color: '#cccccc',
                                        fontSize: '14px'
                                    }}>
                                        Asset Name *
                                    </label>
                                    <input
                                        type="text"
                                        value={metadata.name}
                                        onChange={(e) => setMetadata({ ...metadata, name: e.target.value })}
                                        placeholder="e.g., Self Organisation"
                                        style={{
                                            width: '100%',
                                            padding: '8px 12px',
                                            backgroundColor: '#1e1e1e',
                                            border: '1px solid #3e3e42',
                                            borderRadius: '4px',
                                            color: '#cccccc',
                                            fontSize: '14px',
                                            boxSizing: 'border-box'
                                        }}
                                    />
                                </div>

                                <div style={{ marginBottom: '16px' }}>
                                    <label style={{
                                        display: 'block',
                                        marginBottom: '8px',
                                        color: '#cccccc',
                                        fontSize: '14px'
                                    }}>
                                        Description
                                    </label>
                                    <textarea
                                        value={metadata.description}
                                        onChange={(e) => setMetadata({ ...metadata, description: e.target.value })}
                                        placeholder="Describe your asset..."
                                        rows={4}
                                        style={{
                                            width: '100%',
                                            padding: '8px 12px',
                                            backgroundColor: '#1e1e1e',
                                            border: '1px solid #3e3e42',
                                            borderRadius: '4px',
                                            color: '#cccccc',
                                            fontSize: '14px',
                                            resize: 'vertical',
                                            boxSizing: 'border-box'
                                        }}
                                    />
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                                    <div>
                                        <label style={{
                                            display: 'block',
                                            marginBottom: '8px',
                                            color: '#cccccc',
                                            fontSize: '14px'
                                        }}>
                                            Category
                                        </label>
                                        <select
                                            value={metadata.category}
                                            onChange={(e) => setMetadata({ ...metadata, category: e.target.value as any })}
                                            style={{
                                                width: '100%',
                                                padding: '8px 12px',
                                                backgroundColor: '#1e1e1e',
                                                border: '1px solid #3e3e42',
                                                borderRadius: '4px',
                                                color: '#cccccc',
                                                fontSize: '14px',
                                                boxSizing: 'border-box'
                                            }}
                                        >
                                            <option value="productivity">Productivity</option>
                                            <option value="game">Game</option>
                                            <option value="utility">Utility</option>
                                            <option value="custom">Custom</option>
                                        </select>
                                    </div>

                                    <div>
                                        <label style={{
                                            display: 'block',
                                            marginBottom: '8px',
                                            color: '#cccccc',
                                            fontSize: '14px'
                                        }}>
                                            Price (€)
                                        </label>
                                        <input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={metadata.price}
                                            onChange={(e) => setMetadata({ ...metadata, price: parseFloat(e.target.value) || 0 })}
                                            style={{
                                                width: '100%',
                                                padding: '8px 12px',
                                                backgroundColor: '#1e1e1e',
                                                border: '1px solid #3e3e42',
                                                borderRadius: '4px',
                                                color: '#cccccc',
                                                fontSize: '14px',
                                                boxSizing: 'border-box'
                                            }}
                                        />
                                    </div>
                                </div>

                                <div style={{ marginBottom: '16px' }}>
                                    <label style={{
                                        display: 'block',
                                        marginBottom: '8px',
                                        color: '#cccccc',
                                        fontSize: '14px'
                                    }}>
                                        Author *
                                    </label>
                                    <input
                                        type="text"
                                        value={metadata.author}
                                        onChange={(e) => setMetadata({ ...metadata, author: e.target.value })}
                                        placeholder="Your name or company"
                                        style={{
                                            width: '100%',
                                            padding: '8px 12px',
                                            backgroundColor: '#1e1e1e',
                                            border: '1px solid #3e3e42',
                                            borderRadius: '4px',
                                            color: '#cccccc',
                                            fontSize: '14px',
                                            boxSizing: 'border-box'
                                        }}
                                    />
                                </div>

                                {/* Database Configuration (Optional) */}
                                <div style={{ marginBottom: '16px' }}>
                                    <label style={{
                                        display: 'block',
                                        marginBottom: '8px',
                                        color: '#cccccc',
                                        fontSize: '14px'
                                    }}>
                                        🗄️ Database Configuration (Optional)
                                    </label>
                                    <div style={{ display: 'flex', gap: '8px' }}>
                                        <select
                                            value={metadata.databaseConfigId || ''}
                                            onChange={(e) => setMetadata({ ...metadata, databaseConfigId: e.target.value || undefined })}
                                            style={{
                                                flex: 1,
                                                padding: '8px 12px',
                                                backgroundColor: '#1e1e1e',
                                                border: '1px solid #3e3e42',
                                                borderRadius: '4px',
                                                color: '#cccccc',
                                                fontSize: '14px',
                                                boxSizing: 'border-box'
                                            }}
                                        >
                                            <option value="">Keine Datenbank</option>
                                            {availableConfigs.map(config => (
                                                <option key={config.id} value={config.id}>
                                                    {config.name} ({config.type})
                                                </option>
                                            ))}
                                        </select>
                                        <button
                                            onClick={() => setShowDatabaseWizard(true)}
                                            style={{
                                                padding: '8px 12px',
                                                backgroundColor: '#007acc',
                                                border: 'none',
                                                borderRadius: '4px',
                                                color: 'white',
                                                cursor: 'pointer',
                                                fontSize: '12px',
                                                fontWeight: 'bold'
                                            }}
                                        >
                                            + Neue DB
                                        </button>
                                    </div>
                                    <small style={{ color: '#858585', display: 'block', marginTop: '4px' }}>
                                        Wähle eine vorkonfigurierte Datenbank oder erstelle eine neue
                                    </small>
                                </div>
                            </div>
                        )}

                        {/* Step 2: Preview */}
                        {step === 2 && (
                            <div>
                                <div style={{
                                    backgroundColor: '#1e1e1e',
                                    border: '1px solid #3e3e42',
                                    borderRadius: '4px',
                                    padding: '16px',
                                    marginBottom: '16px'
                                }}>
                                    <h3 style={{
                                        margin: '0 0 16px 0',
                                        color: '#4ec9b0',
                                        fontSize: '16px'
                                    }}>
                                        📊 Asset Content
                                    </h3>

                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
                                        <div style={{ textAlign: 'center' }}>
                                            <div style={{
                                                fontSize: '32px',
                                                fontWeight: 'bold',
                                                color: '#4ec9b0',
                                                marginBottom: '8px'
                                            }}>
                                                {preview.nodeCount}
                                            </div>
                                            <div style={{ color: '#999999', fontSize: '14px' }}>Nodes</div>
                                        </div>
                                        <div style={{ textAlign: 'center' }}>
                                            <div style={{
                                                fontSize: '32px',
                                                fontWeight: 'bold',
                                                color: '#ce9178',
                                                marginBottom: '8px'
                                            }}>
                                                {preview.widgetCount}
                                            </div>
                                            <div style={{ color: '#999999', fontSize: '14px' }}>Widgets</div>
                                        </div>
                                        <div style={{ textAlign: 'center' }}>
                                            <div style={{
                                                fontSize: '32px',
                                                fontWeight: 'bold',
                                                color: '#9cdcfe',
                                                marginBottom: '8px'
                                            }}>
                                                {preview.functionCount}
                                            </div>
                                            <div style={{ color: '#999999', fontSize: '14px' }}>Functions</div>
                                        </div>
                                    </div>
                                </div>

                                <div style={{
                                    backgroundColor: '#252526',
                                    border: '1px solid #3e3e42',
                                    borderRadius: '4px',
                                    padding: '16px'
                                }}>
                                    <h4 style={{
                                        margin: '0 0 12px 0',
                                        color: '#cccccc',
                                        fontSize: '14px'
                                    }}>
                                        Asset Metadata
                                    </h4>
                                    <div style={{ color: '#999999', fontSize: '13px', lineHeight: '1.6' }}>
                                        <div><strong>Name:</strong> {metadata.name}</div>
                                        <div><strong>Category:</strong> {metadata.category}</div>
                                        <div><strong>Price:</strong> €{metadata.price.toFixed(2)}</div>
                                        <div><strong>Author:</strong> {metadata.author}</div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Step 3: Success */}
                        {step === 3 && success && (
                            <div style={{
                                textAlign: 'center',
                                padding: '40px 0'
                            }}>
                                <div style={{
                                    fontSize: '64px',
                                    marginBottom: '16px'
                                }}>
                                    ✅
                                </div>
                                <h3 style={{
                                    margin: '0 0 8px 0',
                                    color: '#4ec9b0',
                                    fontSize: '24px'
                                }}>
                                    Asset Saved Successfully!
                                </h3>
                                <p style={{
                                    color: '#999999',
                                    fontSize: '14px',
                                    margin: 0
                                }}>
                                    Your asset "{metadata.name}" is now available in the Asset Store.
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Error Message */}
                    {error && (
                        <div style={{
                            backgroundColor: '#5a1d1d',
                            border: '1px solid #be1100',
                            borderRadius: '4px',
                            padding: '12px',
                            marginBottom: '16px',
                            color: '#f48771'
                        }}>
                            ⚠️ {error}
                        </div>
                    )}

                    {/* Footer Buttons */}
                    {step !== 3 && (
                        <div className="dialog-footer">
                            <button className="button secondary" onClick={handleClose} disabled={isSaving}>
                                Cancel
                            </button>

                            <div style={{ display: 'flex', gap: '8px' }}>
                                {step === 2 && (
                                    <button className="button secondary" onClick={() => setStep(1)} disabled={isSaving}>
                                        ← Back
                                    </button>
                                )}

                                {step === 1 && (
                                    <button
                                        className="button primary"
                                        onClick={scanCurrentProject}
                                        disabled={!isMetadataValid || isSaving}
                                    >
                                        Next →
                                    </button>
                                )}

                                {step === 2 && (
                                    <button className="button primary" onClick={handleSave} disabled={isSaving}>
                                        {isSaving ? '💾 Saving...' : '💾 Save Asset'}
                                    </button>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* CSS-in-JS Styles */}
                <style>{`
                    /* ===== MODAL OVERLAY ===== */
                    .dialog-overlay {
                        position: fixed;
                        top: 0;
                        left: 0;
                        right: 0;
                        bottom: 0;
                        background: rgba(0, 0, 0, 0.8);
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        z-index: 9999;
                        backdrop-filter: blur(4px);
                        animation: fadeIn 0.2s ease-out;
                    }

                    @keyframes fadeIn {
                        from { opacity: 0; }
                        to { opacity: 1; }
                    }

                    .asset-creation-dialog {
                        background: #1e1e1e;
                        border: 1px solid #3e3e42;
                        border-radius: 12px;
                        width: 90%;
                        max-width: 600px;
                        max-height: 85vh;
                        display: flex;
                        flex-direction: column;
                        box-shadow: 0 8px 32px rgba(0,0,0,0.4);
                        color: #e0e0e0;
                        overflow: hidden;
                        animation: slideUp 0.3s ease-out;
                    }

                    @keyframes slideUp {
                        from { transform: translateY(20px); opacity: 0; }
                        to { transform: translateY(0); opacity: 1; }
                    }

                    /* ===== HEADER ===== */
                    .dialog-header {
                        display: flex;
                        justify-content: space-between;
                        align-items: center;
                        padding: 20px 24px;
                        border-bottom: 1px solid #333;
                    }

                    .dialog-header h2 {
                        margin: 0;
                        font-size: 20px;
                        font-weight: 600;
                    }

                    .close-button {
                        background: transparent;
                        border: none;
                        color: #d8d7d7ff;
                        font-size: 24px;
                        cursor: pointer;
                        padding: '0';
                        min-width: 32px;
                        min-height: 32px;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        border-radius: 4px;
                        transition: all 0.2s;
                    }

                    .close-button:hover {
                        background: #444;
                        color: #fff;
                    }

                    /* ===== CONTENT ===== */
                    .dialog-content {
                        padding: 24px;
                        overflow-y: auto;
                        flex: 1;
                    }

                    /* ===== FOOTER ===== */
                    .dialog-footer {
                        display: flex;
                        justify-content: space-between;
                        padding: 16px 24px;
                        border-top: 1px solid #333;
                    }

                    .button {
                        padding: 10px 20px;
                        border: none;
                        border-radius: 6px;
                        font-size: 14px;
                        font-weight: 600;
                        cursor: pointer;
                        transition: background 0.2s;
                    }

                    .button:disabled {
                        opacity: 0.5;
                        cursor: not-allowed;
                    }

                    .button.primary {
                        background: #007acc;
                        color: white;
                    }

                    .button.primary:hover:not(:disabled) {
                        background: #005a9e;
                    }

                    .button.secondary {
                        background: #444;
                        color: #e0e0e0;
                    }

                    .button.secondary:hover:not(:disabled) {
                        background: #555;
                    }
                `}</style>

                {/* DatabaseWizard Modal */}
                {showDatabaseWizard && (
                    <DatabaseWizard
                        onClose={() => setShowDatabaseWizard(false)}
                        onSave={(config) => {
                            setAvailableConfigs(prev => [...prev, config]);
                            setMetadata(prev => ({ ...prev, databaseConfigId: config.id }));
                            if (DEBUG()) console.log('[AssetCreationDialog] Database config saved:', config.name);
                        }}
                    />
                )}
            </div>
        </div>
    );
};





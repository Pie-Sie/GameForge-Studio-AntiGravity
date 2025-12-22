/**
 * DB Connection Dialog
 * 
 * Zeigt beim ersten Laden des Database Editors einen Dialog zur Auswahl/Erstellung
 * einer Datenbank-Verbindung (Asset oder Template Instance).
 * 
 * HYBRID Multi-Tenant Approach:
 * - EINE zentrale DB: "gameforge-db"
 * - Collections: ASSET_DATA (Marketplace Defaults), TEMPLATE_INSTANCES (User Templates)
 * - Isolation via Appwrite Permissions: Role.user(ownerId)
 */

import React, { useState, useEffect } from 'react';
import './DBConnectionDialog.css';
import { dataService } from '../../data/dataService';
import { Query } from 'appwrite';
import { DatabaseWizard } from '../dialogs/DatabaseWizard';

interface DBConnectionDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onConnect: (connection: DBConnection) => void;
}

export interface DBConnection {
    type: 'asset' | 'template';
    id: string; // assetId oder templateId
    name: string;
    collectionName: string; // 'ASSET_DATA' oder 'TEMPLATE_INSTANCES'
}

interface AssetItem {
    $id: string;
    name: string;
    description?: string;
}

interface TemplateItem {
    $id: string;
    name: string;
    sourceAssetId?: string;
    ownerId?: string;
}

export const DBConnectionDialog: React.FC<DBConnectionDialogProps> = ({ isOpen, onClose, onConnect }) => {
    // UPDATED: Now stores DatabaseConfigs and user templates map
    const [configs, setConfigs] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedConfigId, setSelectedConfigId] = useState<string | null>(null);

    useEffect(() => {
        if (isOpen) {
            loadConfigs();
        }
    }, [isOpen]);

    const loadConfigs = async () => {
        setLoading(true);
        setError(null);
        try {
            // Import dynamically to avoid circular dependencies if any
            const { databaseConfigService } = await import('../../services/DatabaseConfigService');

            // 1. Get ALL Database Configs (created by TA)
            const allConfigs = databaseConfigService.getAllConfigs();

            // 2. Simple Mock for linked templates (in real app, this would come from a relation)
            // For now, we just list the configs as the primary selection items.
            setConfigs(allConfigs);

            console.log('[DBConnectionDialog] Loaded configs:', allConfigs.length);
        } catch (err: any) {
            console.error('[DBConnectionDialog] Failed to load configs:', err);
            setError(`Fehler: ${err.message}`);
        } finally {
            setLoading(false);
        }
    };

    const handleConnect = () => {
        if (selectedConfigId) {
            const config = configs.find(c => c.id === selectedConfigId);
            if (config) {
                // Map config to DBConnection interface expected by parent
                onConnect({
                    type: config.type === 'appwrite' || config.type === 'firebase' ? 'template' : 'asset', // Simplified logic
                    id: config.id,
                    name: config.name,
                    collectionName: 'TEMPLATE_INSTANCES'
                });
                onClose();
            }
        }
    };

    const [showWizard, setShowWizard] = useState(false);

    // ... (rest of logic)

    const handleWizardClose = () => {
        setShowWizard(false);
        // Refresh configs in case one was created
        loadConfigs();
    };

    if (!isOpen) return null;

    return (
        <>
            <div className="db-connection-dialog-overlay">
                <div className="db-connection-dialog">
                    <div className="db-dialog-header">
                        <h2>🗄️ Benutzer-Datenbanken (Template Instances)</h2>
                        <button className="db-dialog-close" onClick={onClose}>✕</button>
                    </div>

                    <div className="db-dialog-info">
                        <span className="db-dialog-info-icon">ℹ️</span>
                        <span>
                            Wähle eine eingerichtete Datenbank-Verbindung aus, die für dieses Template genutzt werden soll.
                        </span>
                    </div>

                    <div className="db-dialog-content">
                        {loading && <div className="db-dialog-loading">Lade Datenbanken...</div>}
                        {error && <div className="db-dialog-error">⚠️ {error}</div>}

                        {!loading && !error && (
                            <div className="db-dialog-list">
                                {configs.length === 0 ? (
                                    <div className="db-dialog-empty">Keine Datenbank-Konfigurationen gefunden.</div>
                                ) : (
                                    configs.map(config => (
                                        <div
                                            key={config.id}
                                            className={`db-dialog-item ${selectedConfigId === config.id ? 'selected' : ''}`}
                                            onClick={() => setSelectedConfigId(config.id)}
                                        >
                                            <div className="db-dialog-item-icon">🛢️</div>
                                            <div className="db-dialog-item-details">
                                                <div className="db-dialog-item-name">{config.name}</div>
                                                <div className="db-dialog-item-meta">
                                                    Type: {config.type} • ID: {config.id.substring(0, 8)}...
                                                </div>
                                            </div>
                                            {selectedConfigId === config.id && <div className="db-dialog-item-check">✓</div>}
                                        </div>
                                    ))
                                )}
                            </div>
                        )}
                    </div>

                    <div className="db-dialog-footer">
                        <button className="db-dialog-btn db-dialog-btn-secondary" onClick={() => setShowWizard(true)}>
                            ➕ Neue DB Config
                        </button>
                        <div className="db-dialog-footer-spacer"></div>
                        <button className="db-dialog-btn db-dialog-btn-tertiary" onClick={onClose}>Abbrechen</button>
                        <button className="db-dialog-btn db-dialog-btn-primary" onClick={handleConnect} disabled={!selectedConfigId}>
                            Verbinden
                        </button>
                    </div>
                </div>
            </div>

            <React.Suspense fallback={null}>
                {showWizard && <DatabaseWizard isOpen={showWizard} onClose={handleWizardClose} />}
            </React.Suspense>
        </>
    );
};

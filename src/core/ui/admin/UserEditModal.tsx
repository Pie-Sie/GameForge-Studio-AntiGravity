import React, { useState, useEffect } from 'react';
import { ApiUser } from '../../services/userApiClient';
import './admin-styles.css';

interface TemplateModule {
    id: string;
    name: string;
    isActive: boolean;
}

interface UserEditModalProps {
    user: ApiUser;
    availableModules: TemplateModule[];
    onSave: (updates: UserEditData) => Promise<void>;
    onClose: () => void;
}

export interface UserEditData {
    labels: string[];
    defaultTemplates?: string[];
    assignedAssets?: string[];
    isBlocked: boolean;
    blockUntil?: string; // ISO date string
}

const UserEditModal: React.FC<UserEditModalProps> = ({ user, availableModules, onSave, onClose }) => {
    // Verfügbare Rollen
    const allRoles = [
        'superadmin',
        'admin', 
        'templateadmin',
        'supermod',
        'tmod',
        'designer',
        'user'
    ];

    // Rollen die Asset-Zugriff benötigen
    const rolesWithAssetAccess = ['supermod', 'templateadmin', 'tmod'];

    // State
    const [selectedRoles, setSelectedRoles] = useState<string[]>(user.labels || []);
    const [defaultTemplates, setDefaultTemplates] = useState<string[]>([]);
    const [assignedAssets, setAssignedAssets] = useState<string[]>([]);
    const [isBlocked, setIsBlocked] = useState(false);
    const [blockUntil, setBlockUntil] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Prüfen ob User Asset-Zugriff haben sollte
    const needsAssetAccess = selectedRoles.some(role => rolesWithAssetAccess.includes(role));

    // Templates filtern - Templates sind Module mit isActive: true
    const templateModules = availableModules.filter(m => m.isActive === true);
    const assetModules = availableModules.filter(m => !m.isActive);

    const toggleRole = (role: string) => {
        setSelectedRoles(prev => 
            prev.includes(role) 
                ? prev.filter(r => r !== role)
                : [...prev, role]
        );
    };

    const toggleTemplate = (templateId: string) => {
        setDefaultTemplates(prev =>
            prev.includes(templateId)
                ? prev.filter(t => t !== templateId)
                : [...prev, templateId]
        );
    };

    const toggleAsset = (assetId: string) => {
        setAssignedAssets(prev =>
            prev.includes(assetId)
                ? prev.filter(a => a !== assetId)
                : [...prev, assetId]
        );
    };

    const handleSave = async () => {
        setIsSaving(true);
        setError(null);

        try {
            const updates: UserEditData = {
                labels: selectedRoles,
                defaultTemplates,
                assignedAssets: needsAssetAccess ? assignedAssets : undefined,
                isBlocked,
                blockUntil: blockUntil || undefined,
            };

            await onSave(updates);
            onClose();
        } catch (err: any) {
            setError(err.message || 'Fehler beim Speichern');
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div id="user-edit-modal-overlay" style={styles.overlay} onClick={onClose}>
            <div id="user-edit-modal" style={styles.modal} onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div id="user-edit-modal-header" style={styles.header}>
                    <h3 id="user-edit-modal-title" style={styles.title}>
                        User bearbeiten: {user.name || user.email}
                    </h3>
                    <button 
                        id="user-edit-modal-close-btn"
                        onClick={onClose}
                        style={styles.closeButton}
                        title="Schließen"
                    >
                        ✕
                    </button>
                </div>

                {/* Content */}
                <div id="user-edit-modal-content" style={styles.content}>
                    {error && (
                        <div id="user-edit-modal-error" style={styles.error}>
                            {error}
                        </div>
                    )}

                    {/* A) Rollen-Auswahl */}
                    <section id="user-edit-roles-section" style={styles.section}>
                        <h4 id="user-edit-roles-title" style={styles.sectionTitle}>
                            🔑 Rollen
                        </h4>
                        <div id="user-edit-roles-list" style={styles.checkboxGrid}>
                            {allRoles.map(role => (
                                <label 
                                    key={role} 
                                    id={`user-edit-role-${role}`}
                                    style={styles.checkboxLabel}
                                >
                                    <input
                                        type="checkbox"
                                        checked={selectedRoles.includes(role)}
                                        onChange={() => toggleRole(role)}
                                        style={styles.checkbox}
                                    />
                                    <span style={styles.checkboxText}>{role}</span>
                                </label>
                            ))}
                        </div>
                    </section>

                    {/* B) Default Templates */}
                    <section id="user-edit-templates-section" style={styles.section}>
                        <h4 id="user-edit-templates-title" style={styles.sectionTitle}>
                            📋 Default Templates
                        </h4>
                        {templateModules.length > 0 ? (
                            <div id="user-edit-templates-list" style={styles.checkboxGrid}>
                                {templateModules.map(template => (
                                    <label 
                                        key={template.id} 
                                        id={`user-edit-template-${template.id}`}
                                        style={styles.checkboxLabel}
                                    >
                                        <input
                                            type="checkbox"
                                            checked={defaultTemplates.includes(template.id)}
                                            onChange={() => toggleTemplate(template.id)}
                                            style={styles.checkbox}
                                        />
                                        <span style={styles.checkboxText}>{template.name}</span>
                                    </label>
                                ))}
                            </div>
                        ) : (
                            <p id="user-edit-templates-empty" style={styles.emptyText}>
                                Keine Templates verfügbar
                            </p>
                        )}
                    </section>

                    {/* C) Asset-Zugriff (nur für bestimmte Rollen) */}
                    {needsAssetAccess && (
                        <section id="user-edit-assets-section" style={styles.section}>
                            <h4 id="user-edit-assets-title" style={styles.sectionTitle}>
                                🎨 Asset-Zugriff
                                <span style={styles.roleInfo}>(nur für: {rolesWithAssetAccess.join(', ')})</span>
                            </h4>
                            {assetModules.length > 0 ? (
                                <div id="user-edit-assets-list" style={styles.checkboxGrid}>
                                    {assetModules.map(asset => (
                                        <label 
                                            key={asset.id} 
                                            id={`user-edit-asset-${asset.id}`}
                                            style={styles.checkboxLabel}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={assignedAssets.includes(asset.id)}
                                                onChange={() => toggleAsset(asset.id)}
                                                style={styles.checkbox}
                                            />
                                            <span style={styles.checkboxText}>{asset.name}</span>
                                        </label>
                                    ))}
                                </div>
                            ) : (
                                <p id="user-edit-assets-empty" style={styles.emptyText}>
                                    Keine Assets verfügbar
                                </p>
                            )}
                        </section>
                    )}

                    {/* D) Blockierung */}
                    <section id="user-edit-block-section" style={styles.section}>
                        <h4 id="user-edit-block-title" style={styles.sectionTitle}>
                            🚫 Login-Blockierung
                        </h4>
                        
                        <label id="user-edit-block-checkbox-label" style={styles.checkboxLabel}>
                            <input
                                type="checkbox"
                                checked={isBlocked}
                                onChange={(e) => setIsBlocked(e.target.checked)}
                                style={styles.checkbox}
                            />
                            <span style={styles.checkboxText}>
                                <strong>Login blockieren</strong> (User kann sich nicht anmelden)
                            </span>
                        </label>

                        {isBlocked && (
                            <div id="user-edit-block-until-field" style={styles.blockUntilField}>
                                <label htmlFor="user-edit-block-until-input" style={styles.label}>
                                    Block aufheben am (optional):
                                </label>
                                <input
                                    id="user-edit-block-until-input"
                                    type="datetime-local"
                                    value={blockUntil}
                                    onChange={(e) => setBlockUntil(e.target.value)}
                                    style={styles.dateInput}
                                />
                                <small id="user-edit-block-until-hint" style={styles.hint}>
                                    Leer lassen = dauerhaft blockiert
                                </small>
                            </div>
                        )}

                        {isBlocked && blockUntil && (
                            <div id="user-edit-block-preview" style={styles.blockPreview}>
                                ⏰ Blockiert bis: {new Date(blockUntil).toLocaleString('de-DE')}
                            </div>
                        )}
                    </section>
                </div>

                {/* Footer */}
                <div id="user-edit-modal-footer" style={styles.footer}>
                    <button
                        id="user-edit-modal-save-btn"
                        onClick={handleSave}
                        disabled={isSaving}
                        style={isSaving ? styles.buttonDisabled : styles.buttonPrimary}
                    >
                        {isSaving ? '💾 Speichert...' : '✅ Speichern'}
                    </button>
                    <button
                        id="user-edit-modal-cancel-btn"
                        onClick={onClose}
                        disabled={isSaving}
                        style={styles.button}
                    >
                        ❌ Abbrechen
                    </button>
                </div>
            </div>
        </div>
    );
};

const styles: { [key: string]: React.CSSProperties } = {
    overlay: {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10000,
    },
    modal: {
        backgroundColor: '#1e1e1e',
        border: '2px solid #3b6b94',
        borderRadius: '8px',
        width: '90%',
        maxWidth: '800px',
        maxHeight: '90vh',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.5)',
    },
    header: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '1rem 1.5rem',
        borderBottom: '2px solid #3b6b94',
        backgroundColor: '#2a4d6e',
    },
    title: {
        margin: 0,
        color: '#e0f2ff',
        fontSize: '1.2rem',
    },
    closeButton: {
        background: 'none',
        border: 'none',
        color: '#e0f2ff',
        fontSize: '1.5rem',
        cursor: 'pointer',
        padding: '0.25rem 0.5rem',
        lineHeight: 1,
    },
    content: {
        padding: '1.5rem',
        overflowY: 'auto',
        flex: 1,
    },
    error: {
        backgroundColor: '#3d1f1f',
        border: '1px solid #662222',
        borderRadius: '4px',
        padding: '1rem',
        color: '#ff8080',
        marginBottom: '1rem',
    },
    section: {
        marginBottom: '2rem',
        paddingBottom: '1.5rem',
        borderBottom: '1px solid #333',
    },
    sectionTitle: {
        margin: '0 0 1rem 0',
        color: '#b3d9ff',
        fontSize: '1rem',
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
    },
    roleInfo: {
        fontSize: '0.75rem',
        color: '#888',
        fontWeight: 'normal',
        fontStyle: 'italic',
    },
    checkboxGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
        gap: '0.75rem',
    },
    checkboxLabel: {
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        color: '#ccc',
        cursor: 'pointer',
        padding: '0.5rem',
        borderRadius: '4px',
        backgroundColor: '#252525',
        border: '1px solid #333',
        transition: 'all 0.2s',
    },
    checkbox: {
        cursor: 'pointer',
        width: '18px',
        height: '18px',
    },
    checkboxText: {
        fontSize: '0.9rem',
    },
    emptyText: {
        color: '#888',
        fontStyle: 'italic',
        margin: 0,
    },
    blockUntilField: {
        marginTop: '1rem',
        padding: '1rem',
        backgroundColor: '#2a2a2a',
        borderRadius: '4px',
        border: '1px solid #444',
    },
    label: {
        display: 'block',
        marginBottom: '0.5rem',
        color: '#b3d9ff',
        fontSize: '0.9rem',
    },
    dateInput: {
        width: '100%',
        padding: '0.5rem',
        backgroundColor: '#1a1a1a',
        border: '1px solid #444',
        borderRadius: '4px',
        color: '#eee',
        fontSize: '0.9rem',
        boxSizing: 'border-box',
    },
    hint: {
        display: 'block',
        marginTop: '0.5rem',
        color: '#888',
        fontSize: '0.8rem',
        fontStyle: 'italic',
    },
    blockPreview: {
        marginTop: '1rem',
        padding: '0.75rem',
        backgroundColor: '#3d2a1f',
        border: '1px solid #664422',
        borderRadius: '4px',
        color: '#ffcc80',
        fontSize: '0.9rem',
    },
    footer: {
        display: 'flex',
        gap: '1rem',
        padding: '1rem 1.5rem',
        borderTop: '2px solid #3b6b94',
        backgroundColor: '#252525',
    },
    button: {
        padding: '0.75rem 1.5rem',
        backgroundColor: '#3b6b94',
        color: '#e0f2ff',
        border: 'none',
        borderRadius: '4px',
        cursor: 'pointer',
        fontSize: '1rem',
        fontWeight: 500,
    },
    buttonPrimary: {
        padding: '0.75rem 1.5rem',
        backgroundColor: '#2d7a3f',
        color: '#e0ffe0',
        border: 'none',
        borderRadius: '4px',
        cursor: 'pointer',
        fontSize: '1rem',
        fontWeight: 600,
    },
    buttonDisabled: {
        padding: '0.75rem 1.5rem',
        backgroundColor: '#444',
        color: '#888',
        border: 'none',
        borderRadius: '4px',
        cursor: 'not-allowed',
        fontSize: '1rem',
        fontWeight: 500,
    },
};

export default UserEditModal;

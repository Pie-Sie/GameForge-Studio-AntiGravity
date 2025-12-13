import React, { useState, useEffect, useCallback } from 'react';
import { 
    getAllUsers, 
    getUsersWithActiveModules,
    createUser, 
    deleteUser, 
    updateUserLabels,
    updateUserSettings,
    ApiUser 
} from '../../services/userApiClient';
import { dataService } from '../../data/dataService';
import { Module } from '../../data/types';
import { Project } from '../../data/types';
import UserEditModal, { UserEditData } from './UserEditModal';
import './admin-styles.css';

interface ExtendedModule extends Module {
    // Module interface already has isActive
}

interface ProjectTemplate {
    id: string;
    name: string;
    isActive: boolean; // Maps from isLive
}

const UserManagementPanel: React.FC = () => {
    const [users, setUsers] = useState<ApiUser[]>([]);
    const [templates, setTemplates] = useState<ProjectTemplate[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [showOnlyActive, setShowOnlyActive] = useState(false);
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [editingUser, setEditingUser] = useState<ApiUser | null>(null);
    
    // Create User Form State
    const [newUserEmail, setNewUserEmail] = useState('');
    const [newUserPassword, setNewUserPassword] = useState('');
    const [newUserName, setNewUserName] = useState('');
    const [newUserLabels, setNewUserLabels] = useState<string[]>([]);

    const availableLabels = ['superadmin', 'admin', 'templateadmin', 'supermod', 'tmod', 'designer', 'user'];

    // Templates laden (Projects mit isLive: true)
    useEffect(() => {
        const loadTemplates = async () => {
            try {
                const projects = await dataService.getAll<Project>('PROJECTS');
                const activeTemplates: ProjectTemplate[] = projects
                    .filter(p => p.isLive === true)
                    .map(p => ({
                        id: p.id,
                        name: p.name,
                        isActive: true
                    }));
                setTemplates(activeTemplates);
                console.log('📋 Loaded templates:', activeTemplates);
            } catch (err) {
                console.error('Error loading templates:', err);
            }
        };
        loadTemplates();
    }, []);

    const fetchUsers = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const result = showOnlyActive 
                ? await getUsersWithActiveModules()
                : await getAllUsers();
            setUsers(result.users);
        } catch (err: any) {
            // Suppress logging for expected server-unavailable errors
            const isConnectionError = err.message?.includes('Failed to fetch') || err.message?.includes('ERR_CONNECTION_REFUSED');
            if (!isConnectionError) {
                console.error('Error fetching users:', err);
            }
            setError(isConnectionError ? 'Server nicht erreichbar (localhost:3002)' : (err.message || 'Fehler beim Laden der Benutzer.'));
        } finally {
            setIsLoading(false);
        }
    }, [showOnlyActive]);

    useEffect(() => {
        fetchUsers();
    }, [fetchUsers]);

    const handleCreateUser = async () => {
        if (!newUserEmail || !newUserPassword) {
            setError('Email und Passwort sind erforderlich.');
            return;
        }

        try {
            await createUser({
                email: newUserEmail,
                password: newUserPassword,
                name: newUserName || undefined,
                labels: newUserLabels.length > 0 ? newUserLabels : undefined,
            });
            
            // Reset form
            setNewUserEmail('');
            setNewUserPassword('');
            setNewUserName('');
            setNewUserLabels([]);
            setShowCreateForm(false);
            
            // Reload users
            await fetchUsers();
        } catch (err: any) {
            setError(err.message || 'Fehler beim Erstellen des Benutzers.');
        }
    };

    const handleEditUser = (user: ApiUser) => {
        setEditingUser(user);
    };

    const handleSaveUserEdit = async (updates: UserEditData) => {
        if (!editingUser) return;

        try {
            // Update Labels
            await updateUserLabels(editingUser.$id, updates.labels);

            // Update User Settings (Templates + Blockierung)
            if (updates.defaultTemplates || updates.isBlocked !== undefined || updates.blockUntil) {
                await updateUserSettings(editingUser.$id, {
                    defaultTemplates: updates.defaultTemplates,
                    isBlocked: updates.isBlocked,
                    blockUntil: updates.blockUntil
                });
            }

            // Update Asset Assignments (noch nicht implementiert)
            if (updates.assignedAssets) {
                console.log('Asset-Zuweisungen (noch nicht implementiert):', updates.assignedAssets);
                // TODO: Implement assignment sync logic
                // - Compare current assignments with new assignedAssets
                // - Add new assignments via assignModuleToUser()
                // - Remove old assignments via unassignModuleFromUser()
            }

            await fetchUsers();
            setEditingUser(null);
        } catch (err: any) {
            throw new Error(err.message || 'Fehler beim Speichern der Änderungen.');
        }
    };

    const handleDeleteUser = async (userId: string, userName: string) => {
        if (!confirm(`User "${userName}" wirklich löschen?\n\nAlle Modul-Zuweisungen werden deaktiviert.`)) {
            return;
        }

        try {
            await deleteUser(userId);
            await fetchUsers();
        } catch (err: any) {
            setError(err.message || 'Fehler beim Löschen des Benutzers.');
        }
    };

    const toggleLabelSelection = (label: string) => {
        setNewUserLabels(prev =>
            prev.includes(label)
                ? prev.filter(l => l !== label)
                : [...prev, label]
        );
    };

    return (
        <div id="user-management-root" style={styles.container}>
            <div id="user-management-header" style={styles.header}>
                <h4 id="user-management-title">Benutzerverwaltung</h4>
                <div id="user-management-toolbar" style={styles.toolbar}>
                    <button 
                        id="user-management-toggle-filter-btn"
                        onClick={() => setShowOnlyActive(!showOnlyActive)}
                        style={showOnlyActive ? styles.buttonActive : styles.button}
                    >
                        {showOnlyActive ? '📋 Alle anzeigen' : '🔍 Nur mit Modulen'}
                    </button>
                    <button 
                        id="user-management-create-user-btn"
                        onClick={() => setShowCreateForm(!showCreateForm)}
                        style={showCreateForm ? styles.buttonActive : styles.button}
                    >
                        {showCreateForm ? '❌ Abbrechen' : '➕ Neuer User'}
                    </button>
                    <button 
                        id="user-management-refresh-btn"
                        onClick={fetchUsers}
                        style={styles.button}
                        disabled={isLoading}
                    >
                        🔄 Aktualisieren
                    </button>
                </div>
            </div>

            {showCreateForm && (
                <div id="user-management-create-form" style={styles.createForm}>
                    <h5 id="create-form-title" style={styles.formTitle}>Neuen User erstellen</h5>
                    
                    <div id="create-form-field-email" style={styles.formField}>
                        <label htmlFor="create-user-email" style={styles.label}>Email *</label>
                        <input
                            id="create-user-email"
                            type="email"
                            value={newUserEmail}
                            onChange={(e) => setNewUserEmail(e.target.value)}
                            style={styles.input}
                            placeholder="user@example.com"
                        />
                    </div>

                    <div id="create-form-field-password" style={styles.formField}>
                        <label htmlFor="create-user-password" style={styles.label}>Passwort *</label>
                        <input
                            id="create-user-password"
                            type="password"
                            value={newUserPassword}
                            onChange={(e) => setNewUserPassword(e.target.value)}
                            style={styles.input}
                            placeholder="Mindestens 8 Zeichen"
                        />
                    </div>

                    <div id="create-form-field-name" style={styles.formField}>
                        <label htmlFor="create-user-name" style={styles.label}>Name (optional)</label>
                        <input
                            id="create-user-name"
                            type="text"
                            value={newUserName}
                            onChange={(e) => setNewUserName(e.target.value)}
                            style={styles.input}
                            placeholder="Max Mustermann"
                        />
                    </div>

                    <div id="create-form-field-labels" style={styles.formField}>
                        <label style={styles.label}>Labels (optional)</label>
                        <div id="create-form-labels-list" style={styles.labelCheckboxes}>
                            {availableLabels.map(label => (
                                <label key={label} id={`create-form-label-${label}`} style={styles.checkboxLabel}>
                                    <input
                                        type="checkbox"
                                        checked={newUserLabels.includes(label)}
                                        onChange={() => toggleLabelSelection(label)}
                                        style={styles.checkbox}
                                    />
                                    {label}
                                </label>
                            ))}
                        </div>
                    </div>

                    <div id="create-form-actions" style={styles.formActions}>
                        <button 
                            id="create-form-submit-btn"
                            onClick={handleCreateUser}
                            style={styles.buttonPrimary}
                        >
                            ✅ User erstellen
                        </button>
                        <button 
                            id="create-form-cancel-btn"
                            onClick={() => setShowCreateForm(false)}
                            style={styles.button}
                        >
                            ❌ Abbrechen
                        </button>
                    </div>
                </div>
            )}

            {error && <p id="user-management-error" style={styles.errorText}>{error}</p>}
            {isLoading && <p id="user-management-loading" style={styles.loadingText}>Lade Benutzer...</p>}

            <table id="user-management-table" style={styles.table}>
                <thead>
                    <tr id="user-table-header">
                        <th style={styles.th}>ID</th>
                        <th style={styles.th}>Name</th>
                        <th style={styles.th}>E-Mail</th>
                        <th style={styles.th}>Labels</th>
                        <th style={styles.th}>Erstellt am</th>
                        <th style={styles.th}>Aktionen</th>
                    </tr>
                </thead>
                <tbody id="user-table-body">
                    {users.map(user => (
                        <tr key={user.$id} id={`user-row-${user.$id}`}>
                            <td style={styles.td} title={user.$id}>{user.$id.substring(0, 12)}...</td>
                            <td style={styles.td}>{user.name || '-'}</td>
                            <td style={styles.td}>{user.email}</td>
                            <td style={styles.td}>
                                <div id={`user-labels-${user.$id}`} style={styles.labelContainer}>
                                    {user.labels && user.labels.length > 0 ? (
                                        user.labels.map(label => (
                                            <span key={label} id={`user-label-${user.$id}-${label}`} style={styles.labelBadge}>{label}</span>
                                        ))
                                    ) : (
                                        <span id={`user-no-labels-${user.$id}`} style={styles.noLabels}>Keine</span>
                                    )}
                                </div>
                            </td>
                            <td style={styles.td}>
                                {new Date(user.$createdAt).toLocaleDateString('de-DE')}
                            </td>
                            <td style={styles.td}>
                                <div id={`user-actions-${user.$id}`} style={styles.actionButtons}>
                                    <button
                                        id={`user-edit-btn-${user.$id}`}
                                        onClick={() => handleEditUser(user)}
                                        style={styles.actionButton}
                                        title="User bearbeiten"
                                    >
                                        ✏️
                                    </button>
                                    <button
                                        id={`user-delete-btn-${user.$id}`}
                                        onClick={() => handleDeleteUser(user.$id, user.name || user.email)}
                                        style={styles.deleteButton}
                                        title="User löschen"
                                    >
                                        🗑️
                                    </button>
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>

            {users.length === 0 && !isLoading && (
                <p id="user-management-empty" style={styles.emptyText}>
                    {showOnlyActive 
                        ? 'Keine User mit aktiven Modul-Zuweisungen gefunden.'
                        : 'Keine Benutzer gefunden.'}
                </p>
            )}

            <div id="user-management-footer" style={styles.footer}>
                <div id="user-management-stats" style={styles.stats}>
                    <span id="user-count" style={styles.statText}>
                        📊 Angezeigt: {users.length} User
                    </span>
                    {showOnlyActive && (
                        <span id="filter-active" style={styles.statBadge}>
                            🔍 Filter: Nur mit Modulen
                        </span>
                    )}
                </div>
            </div>

            {/* Edit Modal */}
            {editingUser && (
                <UserEditModal
                    user={editingUser}
                    availableModules={templates}
                    onSave={handleSaveUserEdit}
                    onClose={() => setEditingUser(null)}
                />
            )}
        </div>
    );
};

const styles: { [key: string]: React.CSSProperties } = {
    container: { padding: '1rem', maxWidth: '100%', overflowX: 'auto' },
    header: { marginBottom: '1rem' },
    toolbar: { display: 'flex', gap: '0.5rem', marginTop: '1rem', flexWrap: 'wrap' },
    button: { 
        padding: '0.5rem 1rem', 
        backgroundColor: '#3b6b94', 
        color: '#e0f2ff', 
        border: 'none', 
        borderRadius: '4px', 
        cursor: 'pointer',
        fontSize: '0.9rem',
        fontWeight: 500,
    },
    buttonActive: { 
        padding: '0.5rem 1rem', 
        backgroundColor: '#5a9bd5', 
        color: '#fff', 
        border: '2px solid #80c0ff', 
        borderRadius: '4px', 
        cursor: 'pointer',
        fontSize: '0.9rem',
        fontWeight: 600,
    },
    buttonPrimary: { 
        padding: '0.5rem 1rem', 
        backgroundColor: '#2d7a3f', 
        color: '#e0ffe0', 
        border: 'none', 
        borderRadius: '4px', 
        cursor: 'pointer',
        fontSize: '0.9rem',
        fontWeight: 600,
    },
    createForm: {
        backgroundColor: '#2a4d6e',
        border: '2px solid #3b6b94',
        borderRadius: '6px',
        padding: '1.5rem',
        marginBottom: '1.5rem',
    },
    formTitle: { marginTop: 0, marginBottom: '1rem', color: '#e0f2ff' },
    formField: { marginBottom: '1rem' },
    label: { display: 'block', marginBottom: '0.25rem', color: '#b3d9ff', fontSize: '0.9rem', fontWeight: 500 },
    input: {
        width: '100%',
        padding: '0.5rem',
        backgroundColor: '#1a1a1a',
        border: '1px solid #444',
        borderRadius: '4px',
        color: '#eee',
        fontSize: '0.9rem',
        boxSizing: 'border-box',
    },
    labelCheckboxes: { display: 'flex', gap: '1rem', flexWrap: 'wrap' },
    checkboxLabel: { display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#b3d9ff', cursor: 'pointer' },
    checkbox: { cursor: 'pointer' },
    formActions: { display: 'flex', gap: '0.5rem', marginTop: '1.5rem' },
    loadingText: { color: '#aaa', textAlign: 'center' as const, padding: '2rem' },
    errorText: { 
        color: '#ff8080', 
        textAlign: 'center' as const, 
        padding: '1rem', 
        backgroundColor: '#3d1f1f', 
        borderRadius: '4px', 
        border: '1px solid #662222',
        marginBottom: '1rem',
    },
    table: { 
        width: '100%', 
        borderCollapse: 'collapse' as const, 
        backgroundColor: '#2a2a2a', 
        borderRadius: '4px', 
        overflow: 'hidden',
    },
    th: { 
        textAlign: 'left' as const, 
        padding: '0.75rem', 
        backgroundColor: '#333', 
        color: '#eee', 
        borderBottom: '2px solid #444', 
        fontSize: '0.9rem', 
        fontWeight: 600,
    },
    td: { padding: '0.75rem', borderBottom: '1px solid #333', color: '#ccc', fontSize: '0.85rem' },
    labelContainer: { display: 'flex', flexWrap: 'wrap' as const, gap: '0.25rem' },
    labelBadge: { 
        display: 'inline-block', 
        padding: '0.25rem 0.5rem', 
        backgroundColor: '#3b6b94', 
        color: '#e0f2ff', 
        borderRadius: '3px', 
        fontSize: '0.75rem', 
        fontWeight: 500,
    },
    noLabels: { color: '#888', fontStyle: 'italic' as const, fontSize: '0.8rem' },
    actionButtons: { display: 'flex', gap: '0.5rem' },
    actionButton: {
        padding: '0.25rem 0.5rem',
        backgroundColor: '#3b6b94',
        color: '#e0f2ff',
        border: 'none',
        borderRadius: '3px',
        cursor: 'pointer',
        fontSize: '1rem',
    },
    deleteButton: {
        padding: '0.25rem 0.5rem',
        backgroundColor: '#8b3a3a',
        color: '#ffe0e0',
        border: 'none',
        borderRadius: '3px',
        cursor: 'pointer',
        fontSize: '1rem',
    },
    emptyText: { 
        color: '#888', 
        textAlign: 'center' as const, 
        padding: '2rem', 
        fontStyle: 'italic' as const,
    },
    footer: { marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid #444' },
    stats: { display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' },
    statText: { color: '#b3d9ff', fontSize: '0.9rem' },
    statBadge: {
        display: 'inline-block',
        padding: '0.25rem 0.75rem',
        backgroundColor: '#2d5a3f',
        color: '#b3ffb3',
        borderRadius: '12px',
        fontSize: '0.8rem',
        fontWeight: 500,
    },
};

export default UserManagementPanel;

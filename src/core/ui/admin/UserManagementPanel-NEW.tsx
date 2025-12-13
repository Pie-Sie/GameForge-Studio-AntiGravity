import React, { useState, useEffect, useCallback } from 'react';
import { appwriteUserService, AppwriteAuthUser } from '../../auth/appwriteUserService';

const UserManagementPanel: React.FC = () => {
    const [users, setUsers] = useState<AppwriteAuthUser[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const availableLabels = ['superadmin', 'admin', 'templateadmin', 'user'];

    const fetchUsers = useCallback(async () => {
        setIsLoading(true);
        try {
            const userList = await appwriteUserService.listUsers();
            setUsers(userList);
        } catch (err) {
            setError('Fehler beim Laden der Benutzer aus Appwrite Auth.');
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchUsers();
    }, [fetchUsers]);

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <h4>Benutzerverwaltung (Appwrite Auth)</h4>
                <div style={styles.infoBox}>
                    <p style={styles.infoText}>
                        <strong>Hinweis:</strong> Vollständiges User-Management (Erstellen, Löschen, Label-Updates) erfordert ein Backend mit node-appwrite SDK.
                    </p>
                    <p style={styles.infoText}>
                        Das Client SDK kann nur den aktuell angemeldeten Benutzer anzeigen.
                    </p>
                </div>
            </div>

            {isLoading && <p style={styles.loadingText}>Lade Benutzer...</p>}
            {error && <p style={styles.errorText}>{error}</p>}

            <table style={styles.table}>
                <thead>
                    <tr>
                        <th style={styles.th}>ID</th>
                        <th style={styles.th}>Name</th>
                        <th style={styles.th}>E-Mail</th>
                        <th style={styles.th}>Labels</th>
                        <th style={styles.th}>E-Mail verifiziert</th>
                        <th style={styles.th}>Status</th>
                        <th style={styles.th}>Registriert am</th>
                    </tr>
                </thead>
                <tbody>
                    {users.map(user => (
                        <tr key={user.$id}>
                            <td style={styles.td} title={user.$id}>{user.$id.substring(0, 8)}...</td>
                            <td style={styles.td}>{user.name}</td>
                            <td style={styles.td}>{user.email}</td>
                            <td style={styles.td}>
                                <div style={styles.labelContainer}>
                                    {user.labels && user.labels.length > 0 ? (
                                        user.labels.map(label => (
                                            <span key={label} style={styles.labelBadge}>{label}</span>
                                        ))
                                    ) : (
                                        <span style={styles.noLabels}>Keine Labels</span>
                                    )}
                                </div>
                            </td>
                            <td style={styles.td}>
                                <span style={user.emailVerification ? styles.verified : styles.unverified}>
                                    {user.emailVerification ? 'Verifiziert' : 'Nicht verifiziert'}
                                </span>
                            </td>
                            <td style={styles.td}>
                                <span style={user.status ? styles.active : styles.inactive}>
                                    {user.status ? 'Aktiv' : 'Inaktiv'}
                                </span>
                            </td>
                            <td style={styles.td}>
                                {new Date(user.registration).toLocaleDateString('de-DE')}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>

            {users.length === 0 && !isLoading && (
                <p style={styles.emptyText}>Keine Benutzer gefunden.</p>
            )}

            <div style={styles.footer}>
                <h5 style={styles.sectionTitle}>Verfügbare Labels:</h5>
                <div style={styles.labelList}>
                    {availableLabels.map(label => (
                        <span key={label} style={styles.labelBadge}>{label}</span>
                    ))}
                </div>
                <p style={styles.footerNote}>
                    Labels werden in Appwrite Auth verwaltet und steuern die Berechtigungen im System.
                </p>
            </div>
        </div>
    );
};

const styles: { [key: string]: React.CSSProperties } = {
    container: { padding: '1rem', maxWidth: '100%', overflowX: 'auto' },
    header: { marginBottom: '1.5rem' },
    infoBox: { backgroundColor: '#2a4d6e', border: '1px solid #3b6b94', borderRadius: '4px', padding: '1rem', marginTop: '1rem' },
    infoText: { margin: '0.5rem 0', color: '#b3d9ff', fontSize: '0.9rem' },
    loadingText: { color: '#aaa', textAlign: 'center' as const, padding: '2rem' },
    errorText: { color: '#ff8080', textAlign: 'center' as const, padding: '1rem', backgroundColor: '#3d1f1f', borderRadius: '4px', border: '1px solid #662222' },
    table: { width: '100%', borderCollapse: 'collapse' as const, backgroundColor: '#2a2a2a', borderRadius: '4px', overflow: 'hidden' },
    th: { textAlign: 'left' as const, padding: '0.75rem', backgroundColor: '#333', color: '#eee', borderBottom: '2px solid #444', fontSize: '0.9rem', fontWeight: 600 },
    td: { padding: '0.75rem', borderBottom: '1px solid #333', color: '#ccc', fontSize: '0.85rem' },
    labelContainer: { display: 'flex', flexWrap: 'wrap' as const, gap: '0.25rem' },
    labelBadge: { display: 'inline-block', padding: '0.25rem 0.5rem', backgroundColor: '#3b6b94', color: '#e0f2ff', borderRadius: '3px', fontSize: '0.75rem', fontWeight: 500, marginRight: '0.25rem' },
    noLabels: { color: '#888', fontStyle: 'italic' as const, fontSize: '0.8rem' },
    verified: { color: '#80ff80', fontWeight: 500 },
    unverified: { color: '#ff8080', fontWeight: 500 },
    active: { color: '#80ff80', fontWeight: 500 },
    inactive: { color: '#ff8080', fontWeight: 500 },
    emptyText: { textAlign: 'center' as const, color: '#888', padding: '2rem', fontSize: '0.9rem' },
    footer: { marginTop: '2rem', padding: '1rem', backgroundColor: '#2a2a2a', borderRadius: '4px', border: '1px solid #444' },
    sectionTitle: { margin: '0 0 0.75rem 0', color: '#eee', fontSize: '0.95rem' },
    labelList: { display: 'flex', flexWrap: 'wrap' as const, gap: '0.5rem', marginBottom: '1rem' },
    footerNote: { margin: '0.5rem 0 0 0', color: '#999', fontSize: '0.85rem', fontStyle: 'italic' as const },
};

export default UserManagementPanel;

/**
 * EndUserView
 * DATAFLOW DEBUG: end-user-view
 * 
 * DEBUG-PFLICHT-BLOCK
 * Diese Komponente zeigt End-Usern nur das als "Default" markierte Template.
 * End-User haben keinen Zugang zum System (Editoren, Admin Panel, etc.)
 * 
 * FLOW:
 * 1. User ist eingeloggt ohne Admin/Mod Labels → zeige EndUserView
 * 2. Lade das als "isDefaultLauncher: true" markierte Template
 * 3. Rendere nur den Published UI Output (keine Editoren)
 * 
 * LAUNCHER ENFORCEMENT (Phase 1.5.11):
 * - End-Users MÜSSEN über GameForge Launcher starten (wenn VITE_ENABLE_LAUNCHER_ENFORCEMENT=true)
 * - Template-Admins/System-Users bypassen den Launcher (direkt zum Editor)
 */
import React, { useState, useEffect } from 'react';
import { useAuth } from '../auth/AuthContext';
import { dataService } from '../data/dataService';
import { DataflowServiceRegistry } from './admin/dataflow-debugging/DataflowServiceRegistry';
import { LauncherContextProvider, LauncherGuard } from '../auth/LauncherContextProvider'; // Phase 1.5.11 - End-User only

// Dataflow Debug Trigger Callback
DataflowServiceRegistry.registerTriggerCallback('end-user-view', () => {
    console.log('[EndUserView] 🎯 TRIGGERED - End-User Template View');
});

interface DefaultTemplate {
    id: string;
    name: string;
    previewImageUrl?: string;
    layoutJson?: string;
}

interface EndUserViewProps {
    onLogout: () => void;
}

const EndUserView: React.FC<EndUserViewProps> = ({ onLogout }) => {
    const { user } = useAuth();
    const [defaultTemplate, setDefaultTemplate] = useState<DefaultTemplate | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    
    // LAUNCHER ENFORCEMENT (Phase 1.5.11)
    // Only active in production or when explicitly enabled via env var
    const ENABLE_LAUNCHER_ENFORCEMENT = import.meta.env.VITE_ENABLE_LAUNCHER_ENFORCEMENT === 'true';

    useEffect(() => {
        loadDefaultTemplate();
    }, []);

    const loadDefaultTemplate = async () => {
        try {
            setIsLoading(true);
            setError(null);

            // Query for the default template (isDefaultLauncher: true)
            const templates = await dataService.getAll<any>('PROJECTS');
            const defaultTpl = templates.find((t: any) => t.isDefaultLauncher === true);

            if (defaultTpl) {
                setDefaultTemplate({
                    id: defaultTpl.id,
                    name: defaultTpl.name,
                    previewImageUrl: defaultTpl.previewImageUrl,
                    layoutJson: defaultTpl.layoutJson
                });
                console.log('[EndUserView] Loaded default template:', defaultTpl.name);
            } else {
                setError('No default template configured. Please contact an administrator.');
                console.warn('[EndUserView] No default template found (isDefaultLauncher: true)');
            }
        } catch (err: any) {
            console.error('[EndUserView] Failed to load default template:', err);
            setError('Failed to load template. Please try again later.');
        } finally {
            setIsLoading(false);
        }
    };

    // Render Content (either with or without LauncherGuard)
    const renderContent = () => {
        // Loading State
        if (isLoading) {
            return (
                <div style={styles.container}>
                    <div style={styles.loadingBox}>
                        <div style={styles.spinner} />
                        <p style={styles.loadingText}>Loading your experience...</p>
                    </div>
                </div>
            );
        }

        // Error State
        if (error) {
            return (
                <div style={styles.container}>
                    <div style={styles.errorBox}>
                        <h2 style={styles.errorTitle}>⚠️ Unable to Load</h2>
                        <p style={styles.errorText}>{error}</p>
                        <button onClick={loadDefaultTemplate} style={styles.retryButton}>
                            Try Again
                        </button>
                        <button onClick={onLogout} style={styles.logoutButton}>
                            Logout
                        </button>
                    </div>
                </div>
            );
        }

        // No Template Found
        if (!defaultTemplate) {
            return (
                <div style={styles.container}>
                    <div style={styles.errorBox}>
                        <h2 style={styles.errorTitle}>🚀 Coming Soon</h2>
                        <p style={styles.errorText}>No content is available yet. Please check back later!</p>
                        <button onClick={onLogout} style={styles.logoutButton}>
                            Logout
                        </button>
                    </div>
                </div>
            );
        }

        // Main End-User View
        return (
            <div style={styles.container}>
                {/* Header Bar */}
                <header style={styles.header}>
                    <h1 style={styles.title}>{defaultTemplate.name}</h1>
                    <div style={styles.userInfo}>
                        <span style={styles.userName}>{user?.name || user?.email || 'User'}</span>
                        <button onClick={onLogout} style={styles.headerLogoutButton}>
                            Logout
                        </button>
                    </div>
                </header>

                {/* Template Content Area */}
                <main style={styles.main}>
                    {defaultTemplate.layoutJson ? (
                        <TemplateRenderer layoutJson={defaultTemplate.layoutJson} />
                    ) : defaultTemplate.previewImageUrl ? (
                        <div style={styles.previewContainer}>
                            <img 
                                src={defaultTemplate.previewImageUrl} 
                                alt={defaultTemplate.name}
                                style={styles.previewImage}
                            />
                            <p style={styles.previewNote}>Template preview - Full version coming soon!</p>
                        </div>
                    ) : (
                        <div style={styles.noContentBox}>
                            <h2 style={styles.noContentTitle}>🎮 {defaultTemplate.name}</h2>
                            <p style={styles.noContentText}>Content is being prepared. Stay tuned!</p>
                        </div>
                    )}
                </main>
            </div>
        );
    };

    // LAUNCHER GUARD WRAPPER (Phase 1.5.11)
    // Wrap content in LauncherGuard only if enforcement is enabled
    if (ENABLE_LAUNCHER_ENFORCEMENT) {
        return (
            <LauncherContextProvider>
                <LauncherGuard>
                    {renderContent()}
                </LauncherGuard>
            </LauncherContextProvider>
        );
    }

    // Development Mode or Launcher Disabled
    return renderContent();
};

/**
 * TemplateRenderer - Renders the UI layout JSON
 * TODO: Connect to actual UI rendering system when ready
 */
const TemplateRenderer: React.FC<{ layoutJson: string }> = ({ layoutJson }) => {
    try {
        const layout = JSON.parse(layoutJson);
        // For now, just show a placeholder
        // In full implementation, this would render the actual UI components
        return (
            <div style={styles.rendererContainer}>
                <p style={styles.rendererPlaceholder}>
                    🎨 Template loaded with {layout.sections?.length || 0} sections
                </p>
                {/* TODO: Render actual layout components */}
            </div>
        );
    } catch (e) {
        console.error('[TemplateRenderer] Failed to parse layout:', e);
        return (
            <div style={styles.rendererError}>
                ⚠️ Failed to render template
            </div>
        );
    }
};

const styles: { [key: string]: React.CSSProperties } = {
    container: {
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        backgroundColor: '#1e1e1e',
        color: '#d4d4d4',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    },
    header: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '1rem 2rem',
        backgroundColor: '#252526',
        borderBottom: '1px solid #444',
    },
    title: {
        margin: 0,
        fontSize: '1.5rem',
        color: '#fff',
    },
    userInfo: {
        display: 'flex',
        alignItems: 'center',
        gap: '1rem',
    },
    userName: {
        color: '#aaa',
        fontSize: '0.9rem',
    },
    headerLogoutButton: {
        padding: '0.5rem 1rem',
        backgroundColor: '#555',
        color: '#fff',
        border: 'none',
        borderRadius: '4px',
        cursor: 'pointer',
        fontSize: '0.85rem',
        transition: 'background-color 0.2s',
    },
    main: {
        flex: 1,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '2rem',
    },
    loadingBox: {
        textAlign: 'center',
    },
    spinner: {
        width: '48px',
        height: '48px',
        border: '3px solid #444',
        borderTopColor: '#007acc',
        borderRadius: '50%',
        animation: 'spin 1s linear infinite',
        margin: '0 auto 1rem',
    },
    loadingText: {
        color: '#aaa',
        fontSize: '1rem',
    },
    errorBox: {
        textAlign: 'center',
        maxWidth: '400px',
        padding: '2rem',
        backgroundColor: '#2a2a2a',
        borderRadius: '8px',
        border: '1px solid #444',
    },
    errorTitle: {
        color: '#f48771',
        marginBottom: '1rem',
    },
    errorText: {
        color: '#aaa',
        marginBottom: '1.5rem',
        lineHeight: 1.5,
    },
    retryButton: {
        padding: '0.75rem 1.5rem',
        backgroundColor: '#007acc',
        color: '#fff',
        border: 'none',
        borderRadius: '4px',
        cursor: 'pointer',
        marginRight: '1rem',
        fontSize: '0.9rem',
    },
    logoutButton: {
        padding: '0.75rem 1.5rem',
        backgroundColor: '#555',
        color: '#fff',
        border: 'none',
        borderRadius: '4px',
        cursor: 'pointer',
        fontSize: '0.9rem',
    },
    previewContainer: {
        textAlign: 'center',
    },
    previewImage: {
        maxWidth: '100%',
        maxHeight: '70vh',
        borderRadius: '8px',
        boxShadow: '0 4px 24px rgba(0,0,0,0.4)',
    },
    previewNote: {
        marginTop: '1rem',
        color: '#888',
        fontSize: '0.9rem',
    },
    noContentBox: {
        textAlign: 'center',
        padding: '3rem',
        backgroundColor: '#2a2a2a',
        borderRadius: '12px',
        border: '1px solid #444',
    },
    noContentTitle: {
        fontSize: '2rem',
        marginBottom: '1rem',
        color: '#fff',
    },
    noContentText: {
        color: '#aaa',
        fontSize: '1.1rem',
    },
    rendererContainer: {
        width: '100%',
        height: '100%',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
    },
    rendererPlaceholder: {
        fontSize: '1.2rem',
        color: '#aaa',
    },
    rendererError: {
        color: '#f48771',
        fontSize: '1rem',
    },
};

// Add CSS animation for spinner
const styleSheet = document.createElement('style');
styleSheet.textContent = `
    @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
    }
`;
document.head.appendChild(styleSheet);

export default EndUserView;

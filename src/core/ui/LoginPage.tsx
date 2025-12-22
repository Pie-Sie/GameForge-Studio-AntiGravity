import React, { useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { AssetManagerService } from '../services/AssetManagerService';
import { ProjectManager } from '../project/ProjectManager';
import { databaseConfigService, DatabaseConfigService } from '../services/DatabaseConfigService';
import { dataService } from '../data/dataService';
import { EventBus } from '../ecs/EventBus';

const LoginPage: React.FC = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const { login, logout, isLoading, error } = useAuth();

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        login(email, password);
    };

    const handleQuickLogin = (userType: 'superadmin' | 'template-admin' | 'admin' | 'user') => {
        const credentials = {
            superadmin: { email: 'superadmin@gameforge.com', pass: 'superadmin_password' },
            'template-admin': { email: 'template-admin@gameforge.com', pass: 'template_admin_password' },
            admin: { email: 'admin@gameforge.com', pass: 'admin_password' },
            user: { email: 'user@gameforge.com', pass: 'user_password' },
        };
        setEmail(credentials[userType].email);
        setPassword(credentials[userType].pass);
    };

    const handleDebugLogin = async () => {
        try {
            console.log('[LoginPage] 🐞 Debug Login Triggered');

            // 0. Ensure no active session exists
            console.log('[LoginPage] 🧹 Clearing existing session...');
            await logout();

            // 1. Set Global Reset Flags BEFORE login
            console.log('[LoginPage] 🚩 Setting Force Reset Flag...');
            window.__DEBUG_FORCE_RESET = true;
            window.__DEBUG_SKIP_TEMPLATE_CHECK = true;

            // 2. Login FIRST (so we have correct user context for storage keys)
            console.log('[LoginPage] Logging in as Template Admin...');
            await login('template-admin@gameforge.com', 'template_admin_password');

            // 2b. CRITICAL: Wipe the Database Content before resetting config
            // The user wants "Reset DB" to actually delete remote data
            console.log('[LoginPage] 🔥 Wiping Database Content...');
            const activeConfig = databaseConfigService.getActiveConfig();
            // Prefer active config, else fallback to built-in Dev Appwrite 1 preset with API key for full wipe
            const devPreset = DatabaseConfigService.getDevPresets().find(p => p.name === 'Dev Appwrite 1');
            const apiKey = devPreset?.config.credentials?.apiKey;
            const endpoint = devPreset?.config.credentials?.endpoint;
            const projectId = devPreset?.config.credentials?.projectId;
            const dbIdFromPreset = devPreset?.config.credentials?.databaseId;

            if (activeConfig && activeConfig.credentials.databaseId) {
                await dataService.clearDatabase(activeConfig.credentials.databaseId, { apiKey, endpoint, projectId });
            } else if (dbIdFromPreset) {
                console.log('[LoginPage] No active config found, wiping preset Dev Appwrite 1 db...');
                await dataService.clearDatabase(dbIdFromPreset, { apiKey, endpoint, projectId });
            } else {
                console.log('[LoginPage] No active config or preset DB found, wiping default gameforge-db...');
                await dataService.clearDatabase('gameforge-db', { apiKey, endpoint, projectId });
            }

            // 3. NOW reset everything with the correct user context
            console.log('[LoginPage] 🧹 Resetting Database Config...');
            await databaseConfigService.resetActiveConfig();

            // 4. Clear ALL localStorage keys related to loaded assets and db config
            const keysToRemove = Object.keys(localStorage).filter(key =>
                key.startsWith('user:') ||
                key.includes('template-admin') ||
                key.includes('db_config') ||
                key.includes('loaded_assets') ||
                key.includes('loaded-assets') ||
                key.includes('project') ||
                key.includes('asset') ||
                key.includes('config') ||
                key.startsWith('gameforge:') ||
                key.startsWith('project_') ||
                key.startsWith('template_')
            );
            keysToRemove.forEach(key => {
                console.log(`[LoginPage] 🗑️ Clearing localStorage: ${key}`);
                localStorage.removeItem(key);
            });

            // Also clear SessionStorage completely
            sessionStorage.clear();
            console.log('[LoginPage] 🗑️ Cleared sessionStorage completely');

            // 5. Reset In-Memory Managers AFTER login (with correct user scope)
            console.log('[LoginPage] 🧹 Resetting AssetManager and ProjectManager...');
            AssetManagerService.getInstance().reset();
            ProjectManager.getInstance().reset();

            // 5b. CRITICAL: Publish reset event so MainApplication re-inits ProjectManager
            EventBus.getInstance().publish('asset:reset', { source: 'debug-login' });

            // 6. IMPORTANT: Set the flag AFTER a small delay to ensure state is propagated
            setTimeout(() => {
                console.log('[LoginPage] 🐞 Setting post-reset flag for UI refresh');
                window.__DEBUG_FORCE_RESET = true; // Re-set for MainApp to catch
                AssetManagerService.getInstance().reset(); // Extra reset
                // Publish reset event again to ensure MainApp catches it
                EventBus.getInstance().publish('asset:reset', { source: 'debug-login-delayed' });
            }, 100);

            console.log('[LoginPage] 🐞 Debug Login Complete - User should see MainApplication now');

        } catch (e: any) {
            console.warn('[LoginPage] Debug Login (non-critical error):', e.message);
            // Silent fail - debug login continues anyway since login already succeeded
        }
    };

    return (
        <div style={styles.container}>
            <div style={styles.loginBox}>
                <h1 style={styles.title}>GameForge Studio</h1>
                <p style={styles.subtitle}>Please sign in to continue</p>
                <form onSubmit={handleSubmit}>
                    <div style={styles.inputGroup}>
                        <label htmlFor="email" style={styles.label}>Email Address</label>
                        <input
                            type="email"
                            id="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            style={styles.input}
                            required
                            autoComplete="email"
                        />
                    </div>
                    <div style={styles.inputGroup}>
                        <label htmlFor="password" style={styles.label}>Password</label>
                        <input
                            type="password"
                            id="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            style={styles.input}
                            required
                            autoComplete="current-password"
                        />
                    </div>
                    {error && <p style={styles.errorText}>{error}</p>}
                    <button type="submit" disabled={isLoading} style={styles.button}>
                        {isLoading ? 'Signing In...' : 'Sign In'}
                    </button>

                    <div style={styles.quickLoginContainer}>
                        <button type="button" onClick={() => handleQuickLogin('superadmin')} style={styles.quickLoginButton}>
                            SuperAdmin
                        </button>
                        <button type="button" onClick={() => handleQuickLogin('template-admin')} style={styles.quickLoginButton}>
                            Template Admin
                        </button>
                        <button type="button" onClick={() => handleQuickLogin('admin')} style={styles.quickLoginButton}>
                            Admin
                        </button>
                        <button type="button" onClick={() => handleQuickLogin('user')} style={styles.quickLoginButton}>
                            User
                        </button>
                    </div>

                    <div style={{ marginTop: '0.5rem', display: 'flex' }}>
                        <button type="button" onClick={handleDebugLogin} style={{ ...styles.quickLoginButton, backgroundColor: '#581818', borderColor: '#a00000', color: '#ffcccc' }}>
                            🐞 Debug: Template Admin (Reset DB)
                        </button>
                    </div>

                    <p style={styles.infoText}>
                        Hint: Use quick login buttons or enter credentials manually.
                    </p>
                </form>
            </div>
        </div>
    );
};

const styles: { [key: string]: React.CSSProperties } = {
    container: {
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        backgroundColor: '#1e1e1e',
        color: '#d4d4d4',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    },
    loginBox: {
        width: '100%',
        maxWidth: '400px',
        padding: '3rem',
        backgroundColor: '#2a2a2a',
        borderRadius: '8px',
        boxShadow: '0 10px 25px rgba(0, 0, 0, 0.3)',
        border: '1px solid #444',
    },
    title: {
        textAlign: 'center',
        margin: '0 0 0.5rem 0',
        fontSize: '2rem',
        fontWeight: 600,
    },
    subtitle: {
        textAlign: 'center',
        margin: '0 0 2rem 0',
        color: '#999',
    },
    inputGroup: {
        marginBottom: '1.5rem',
    },
    label: {
        display: 'block',
        marginBottom: '0.5rem',
        fontSize: '0.9rem',
        color: '#ccc',
    },
    input: {
        width: '100%',
        padding: '0.75rem',
        backgroundColor: '#1e1e1e',
        border: '1px solid #444',
        borderRadius: '4px',
        color: '#d4d4d4',
        fontSize: '1rem',
        boxSizing: 'border-box',
    },
    button: {
        width: '100%',
        padding: '0.75rem',
        backgroundColor: '#007acc',
        border: 'none',
        borderRadius: '4px',
        color: 'white',
        fontSize: '1rem',
        fontWeight: 'bold',
        cursor: 'pointer',
        transition: 'background-color 0.2s',
    },
    errorText: {
        color: '#ff8080',
        textAlign: 'center',
        marginBottom: '1rem',
    },
    infoText: {
        fontSize: '0.8rem',
        color: '#777',
        textAlign: 'center',
        marginTop: '1.5rem',
    },
    quickLoginContainer: {
        display: 'flex',
        justifyContent: 'space-between',
        gap: '0.5rem',
        marginTop: '1rem',
    },
    quickLoginButton: {
        flex: 1,
        padding: '0.5rem',
        backgroundColor: '#444',
        border: '1px solid #666',
        borderRadius: '4px',
        color: '#eee',
        fontSize: '0.8rem',
        cursor: 'pointer',
        transition: 'background-color 0.2s',
    },
};

export default LoginPage;

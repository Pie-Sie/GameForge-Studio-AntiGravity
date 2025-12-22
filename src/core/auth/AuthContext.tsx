import React, { createContext, useState, useContext, ReactNode, useEffect, useCallback } from 'react';
import { Client, Account, Models, ID } from 'appwrite';
import { APPWRITE_ENDPOINT, APPWRITE_PROJECT_ID, USE_REMOTE_DB } from '../config/appwrite';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';
import { userSessionService } from '../services/UserSessionService';
import { dataService } from '../data/dataService';
import { databaseConfigService } from '../services/DatabaseConfigService';

// Dataflow Debug Trigger Callback (Module-Level)
DataflowServiceRegistry.registerTriggerCallback('auth-context', () => {
    console.log('[AuthContext] 🎯 TRIGGERED - React Auth Context Provider');
});

// Create a singleton client instance
const client = new Client()
    .setEndpoint(APPWRITE_ENDPOINT)
    .setProject(APPWRITE_PROJECT_ID);

// Create a singleton account instance
const account = new Account(client);

interface AuthContextType {
    user: Models.User<Models.Preferences> | null;
    loading: boolean;
    error: string | null;
    login: (email: string, password: string) => Promise<boolean>;
    logout: () => void;
    register: (name: string, email: string, password: string) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<Models.User<Models.Preferences> | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const checkActiveSession = async () => {
            try {
                const currentUser = await account.get();
                setUser(currentUser);

                // BUG-B FIX: Set user in UserSessionService for user-specific localStorage
                const role = getUserRole(currentUser);
                userSessionService.setCurrentUser(currentUser.$id, role);
                userSessionService.migrateOldStorageKeys(); // One-time migration
            } catch (e: any) {
                // Ignore 401 Unauthorized (No active session) - it's expected for guests
                if (e.code === 401) {
                    setUser(null);
                    userSessionService.clearCurrentUser();
                } else {
                    console.error('[AuthContext] Session check failed:', e);
                    setUser(null);
                    userSessionService.clearCurrentUser();
                }
            } finally {
                setLoading(false);
            }
        };
        checkActiveSession();
    }, []);

    // Helper function to extract user role from Appwrite labels
    // Note: Appwrite labels don't allow hyphens, so we use e.g. 'templateadmin' instead of 'template-admin'
    const getUserRole = (user: Models.User<Models.Preferences>): 'superadmin' | 'template-admin' | 'template-mod' | 'template-designer' | 'admin' | 'moderator' | 'end-user' => {
        const labels = user.labels || [];
        if (labels.includes('superadmin')) return 'superadmin';
        if (labels.includes('templateadmin')) return 'template-admin';  // Appwrite: templateadmin → App: template-admin
        if (labels.includes('templatemod')) return 'template-mod';      // Appwrite: templatemod → App: template-mod
        if (labels.includes('templatedesigner')) return 'template-designer'; // Appwrite: templatedesigner → App: template-designer
        if (labels.includes('admin')) return 'admin';
        if (labels.includes('moderator')) return 'moderator';
        return 'end-user';
    };

    const login = useCallback(async (email: string, password: string) => {
        setLoading(true);
        setError(null);

        try {
            // SIMULATION MODE
            // We use the config value to decide, allowing fallback if needed
            if (!USE_REMOTE_DB) {
                const isSimulation = true;

                if (isSimulation) {
                    console.log('[AuthContext] 🎭 SIMULATION LOGIN');
                    // Create mock user
                    const mockUser: Models.User<Models.Preferences> = {
                        $id: 'sim-user-' + Date.now(),
                        $createdAt: new Date().toISOString(),
                        $updatedAt: new Date().toISOString(),
                        name: 'Simulated User',
                        registration: new Date().toISOString(),
                        status: true,
                        labels: email.includes('superadmin') ? ['superadmin'] :
                            email.includes('template-admin') ? ['templateadmin'] : [],
                        passwordUpdate: new Date().toISOString(),
                        email: email,
                        phone: '',
                        emailVerification: true,
                        phoneVerification: false,
                        prefs: {} as Models.Preferences,
                        accessedAt: new Date().toISOString()
                    };

                    setUser(mockUser);
                    const role = getUserRole(mockUser);
                    userSessionService.setCurrentUser(mockUser.$id, role);
                    return true;
                }
            }

            // REAL REMOTE LOGIN
            await account.createEmailSession(email, password);
            const currentUser = await account.get();
            setUser(currentUser);

            // BUG-B FIX: Set user in UserSessionService for user-specific localStorage
            const role = getUserRole(currentUser);
            userSessionService.setCurrentUser(currentUser.$id, role);
            userSessionService.migrateOldStorageKeys(); // One-time migration

            return true;
        } catch (err: any) {
            console.error('[AuthContext] Login error:', err);
            setError(err.message || 'Failed to log in.');
            return false;
        } finally {
            setLoading(false);
        }
    }, []);

    const logout = useCallback(async () => {
        setLoading(true);
        try {
            // Check if user is template-admin BEFORE logging out (cleaner)
            const isTemplateAdmin = user?.labels?.includes('templateadmin') ||
                user?.email?.includes('template-admin') ||
                userSessionService.getCurrentRole() === 'template-admin';

            // CLEANUP REQUEST: WIPE DB ON LOGOUT FOR TEMPLATE ADMIN
            // MUST be done BEFORE deleting session so we have permission to delete!
            if (isTemplateAdmin) {
                console.log('[AuthContext] 🧹 Template Admin Logout - Wiping Database & Config...');
                try {
                    const activeConfig = databaseConfigService.getActiveConfig();
                    const dbId = activeConfig?.credentials?.databaseId || 'gameforge-db';

                    console.log(`[AuthContext] 🗑️ TARGET DB FOR WIPE: ${dbId} (Config: ${activeConfig?.name || 'None'})`);

                    // Wipe Remote Data
                    await dataService.clearDatabase(dbId);
                    console.log('[AuthContext] ✅ Database wiped successfully.');

                    // Wipe Local Config
                    await databaseConfigService.resetActiveConfig();
                    console.log('[AuthContext] ✅ Local config reset.');
                } catch (cleanupErr) {
                    console.error('[AuthContext] ❌ Cleanup failed:', cleanupErr);
                }
            }

            await account.deleteSession('current');

            setUser(null);

            // BUG-B FIX: Clear UserSessionService
            userSessionService.clearCurrentUser();
        } catch (err: any) {
            console.error('[AuthContext] Logout error:', err);
            setError(err.message || 'Failed to log out.');
        } finally {
            setLoading(false);
        }
    }, [user]); // Added user dependency

    const register = useCallback(async (name: string, email: string, password: string): Promise<boolean> => {
        setLoading(true);
        setError(null);
        try {
            // Create the user account
            await account.create(ID.unique(), email, password, name);

            // After successful registration, log the user in automatically
            await account.createEmailSession(email, password);
            const newUser = await account.get();
            setUser(newUser);

            // BUG-B FIX: Set user in UserSessionService (new users are end-user by default)
            userSessionService.setCurrentUser(newUser.$id, 'end-user');

            return true;
        } catch (err: any) {
            console.error('[AuthContext] Registration error:', err);
            setError(err.message || 'Failed to register.');
            return false;
        } finally {
            setLoading(false);
        }
    }, []);

    const value = {
        user,
        loading,
        error,
        login,
        logout,
        register
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

/**
 * Safe version of useAuth that doesn't throw during HMR transitions.
 * Returns null for all values when AuthProvider is not available.
 * Use this in components that may render before AuthProvider is ready.
 */
export const useSafeAuth = (): AuthContextType | null => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        // During HMR or before AuthProvider mounts, return null gracefully
        console.warn('[useSafeAuth] AuthProvider not available - returning null (likely HMR transition)');
        return null;
    }
    return context;
};

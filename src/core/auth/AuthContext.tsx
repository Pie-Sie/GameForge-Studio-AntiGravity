import React, { createContext, useState, useContext, ReactNode, useEffect, useCallback } from 'react';
import { Client, Account, Models, ID } from 'appwrite';
import { APPWRITE_ENDPOINT, APPWRITE_PROJECT_ID } from '../config/appwrite';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';
import { userSessionService } from '../services/UserSessionService';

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
    }, []);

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

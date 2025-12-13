/**
 * UserSessionService
 * DATAFLOW DEBUG: user-session
 * 
 * DEBUG-PFLICHT-BLOCK
 * Verwaltet die User-Session und stellt User-spezifische Storage Keys bereit
 * 
 * KRITISCH: Dieser Service löst BUG-B (Cross-Account localStorage Pollution)
 * Alle localStorage-Keys werden jetzt User-spezifisch generiert
 */
declare global {
    interface Window {
        __DEBUG_USER_SESSION__?: boolean;
        __TRIGGER_USER_SESSION__?: boolean;
    }
}
const DEBUG = () => window.__DEBUG_USER_SESSION__ ?? false;

import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

/**
 * EXECUTION FLOW:
 * 
 *   [User Login]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ UserSessionService      │ → setCurrentUser(userId)
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getStorageKey('assets') │ → 'gameforge:user-123:assets'
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ localStorage.getItem()  │ → User-spezifische Daten
 *   └─────────────────────────┘
 */

export class UserSessionService {
    private static instance: UserSessionService;
    private currentUserId: string | null = null;
    private userRole: 'superadmin' | 'template-admin' | 'template-mod' | 'template-designer' | 'admin' | 'moderator' | 'end-user' | null = null;

    private constructor() {
        // Dataflow Debug Registration
        DataflowServiceRegistry.registerTriggerCallback('user-session', () => {
            console.log('[UserSession] 🎯 TRIGGERED - State:', {
                userId: this.currentUserId,
                role: this.userRole,
                storagePrefix: this.getStoragePrefix()
            });
        });

        if (DEBUG()) {
            console.log('[UserSession] Initialized');
        }
    }

    public static getInstance(): UserSessionService {
        if (!UserSessionService.instance) {
            UserSessionService.instance = new UserSessionService();
        }
        return UserSessionService.instance;
    }

    // ============================================
    // PUBLIC API
    // ============================================

    /**
     * Setzt den aktuellen User (nach Login)
     * KRITISCH: Muss beim Login aufgerufen werden!
     */
    public setCurrentUser(userId: string, role: 'superadmin' | 'template-admin' | 'template-mod' | 'template-designer' | 'admin' | 'moderator' | 'end-user'): void {
        const previousUserId = this.currentUserId;
        this.currentUserId = userId;
        this.userRole = role;

        if (DEBUG()) {
            console.log('[UserSession] User set:', { userId, role, previousUserId });
        }

        // Wenn der User gewechselt hat, müssen Services ihre Daten neu laden
        if (previousUserId && previousUserId !== userId) {
            console.log('[UserSession] ⚠️ User changed! Services should reload their data.');
            // EventBus publish hier falls nötig
        }
    }

    /**
     * Löscht den aktuellen User (nach Logout)
     */
    public clearCurrentUser(): void {
        this.currentUserId = null;
        this.userRole = null;

        if (DEBUG()) {
            console.log('[UserSession] User cleared');
        }
    }

    /**
     * Gibt die aktuelle User-ID zurück
     */
    public getCurrentUserId(): string | null {
        return this.currentUserId;
    }

    /**
     * Gibt die aktuelle User-Rolle zurück
     */
    public getCurrentRole(): 'superadmin' | 'template-admin' | 'template-mod' | 'template-designer' | 'admin' | 'moderator' | 'end-user' | null {
        return this.userRole;
    }

    /**
     * Generiert einen User-spezifischen localStorage Key
     * Format: gameforge:user-{userId}:{key}
     * Fallback: gameforge:anonymous:{key}
     */
    public getStorageKey(key: string): string {
        const prefix = this.getStoragePrefix();
        return `${prefix}:${key}`;
    }

    /**
     * Gibt das Storage-Prefix für den aktuellen User zurück
     */
    public getStoragePrefix(): string {
        if (this.currentUserId) {
            return `gameforge:user-${this.currentUserId}`;
        }
        return 'gameforge:anonymous';
    }

    /**
     * Prüft ob ein User eingeloggt ist
     */
    public isLoggedIn(): boolean {
        return this.currentUserId !== null;
    }

    /**
     * Prüft ob der aktuelle User SuperAdmin ist
     */
    public isSuperAdmin(): boolean {
        return this.userRole === 'superadmin';
    }

    /**
     * Prüft ob der aktuelle User Template-Admin ist
     */
    public isTemplateAdmin(): boolean {
        return this.userRole === 'template-admin';
    }

    /**
     * Gibt eine user-spezifische Project ID für den Logic Graph zurück
     * KRITISCH: Verhindert Cross-Account Data Sharing im Logic Graph
     * Format: project-{userId} oder 'anonymous-project' falls nicht eingeloggt
     */
    public getLogicGraphProjectId(): string {
        if (this.currentUserId) {
            return `project-${this.currentUserId}`;
        }
        return 'anonymous-project';
    }

    // ============================================
    // MIGRATION HELPERS
    // ============================================

    /**
     * Migriert alte globale Keys zum neuen User-spezifischen Format
     * Wird einmalig beim ersten Login nach dem Update aufgerufen
     */
    public migrateOldStorageKeys(): void {
        if (!this.currentUserId) {
            console.warn('[UserSession] Cannot migrate: No user logged in');
            return;
        }

        const oldKeys = [
            'gameforge:loaded-assets',
            'gameforge:admin-permissions'
        ];

        for (const oldKey of oldKeys) {
            try {
                const oldData = localStorage.getItem(oldKey);
                if (oldData) {
                    const newKey = this.getStorageKey(oldKey.replace('gameforge:', ''));

                    // Only migrate if new key doesn't exist yet
                    if (!localStorage.getItem(newKey)) {
                        localStorage.setItem(newKey, oldData);
                        console.log('[UserSession] Migrated:', oldKey, '→', newKey);
                    }

                    // Remove old key to prevent future cross-account pollution
                    localStorage.removeItem(oldKey);
                    console.log('[UserSession] Removed old key:', oldKey);
                }
            } catch (error) {
                console.error('[UserSession] Migration error for', oldKey, ':', error);
            }
        }
    }
}

// Singleton export
export const userSessionService = UserSessionService.getInstance();

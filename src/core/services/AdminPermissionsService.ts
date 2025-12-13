/**
 * AdminPermissionsService
 * DATAFLOW DEBUG: admin-permissions
 * 
 * DEBUG-PFLICHT-BLOCK
 * Verwaltet Admin-Berechtigungen für Template-Admins (via SuperAdmin)
 */
declare global {
    interface Window {
        __DEBUG_ADMIN_PERMISSIONS__?: boolean;
        __TRIGGER_ADMIN_PERMISSIONS__?: boolean;
    }
}
const DEBUG = () => window.__DEBUG_ADMIN_PERMISSIONS__ ?? false;

import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';
import { userSessionService } from './UserSessionService';

/**
 * EXECUTION FLOW:
 * 
 *   [SuperAdmin: Admin Panel → Asset Permissions]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ AdminPermissionsService │ → getPermission('canDeleteAssets')
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ localStorage:           │
 *   │ gameforge:admin-perms   │
 *   └─────────────────────────┘
 */

export interface AdminPermissions {
    // Asset Management
    canDeleteAssets: boolean;      // Template-Admin darf Custom Assets löschen
    canCreateAssets: boolean;      // Template-Admin darf Assets erstellen (normalerweise nur SuperAdmin)
    
    // Future permissions
    canManageCategories: boolean;  // Template-Admin darf Kategorien verwalten
    canExportProjects: boolean;    // Template-Admin darf Projekte exportieren
    
    // BUG-C FIX: UI Element Visibility Permissions
    canUseSaveAsAsset: boolean;    // Template-Admin kann "Save as Asset" nutzen
    canAccessLogicGraph: boolean;  // Template-Admin kann Logic Graph öffnen
    canAccessUIEditor: boolean;    // Template-Admin kann UI Editor öffnen
    canAccessScene: boolean;       // Template-Admin kann Scene Editor öffnen
    canAccessWindows: boolean;     // Template-Admin kann Windows Editor öffnen
}

const DEFAULT_PERMISSIONS: AdminPermissions = {
    canDeleteAssets: false,        // Default: nur SuperAdmin
    canCreateAssets: false,        // Default: nur SuperAdmin
    canManageCategories: false,    // Default: nur SuperAdmin
    canExportProjects: true,       // Default: erlaubt
    
    // BUG-C FIX: UI Element Visibility - Default alle deaktiviert für Template-Admin
    canUseSaveAsAsset: false,      // Default: nur SuperAdmin
    canAccessLogicGraph: true,     // Default: erlaubt
    canAccessUIEditor: true,       // Default: erlaubt
    canAccessScene: true,          // Default: erlaubt
    canAccessWindows: true,        // Default: erlaubt
};

// BUG-B FIX: Storage key suffix (full key is now user-specific)
const STORAGE_KEY_SUFFIX = 'admin-permissions';

export class AdminPermissionsService {
    private static instance: AdminPermissionsService;
    private permissions: AdminPermissions;

    private constructor() {
        this.permissions = this.loadFromStorage();

        // Dataflow Debug Registration
        DataflowServiceRegistry.registerTriggerCallback('admin-permissions', () => {
            console.log('[AdminPermissions] 🎯 TRIGGERED - State:', {
                permissions: this.permissions
            });
        });

        if (DEBUG()) {
            console.log('[AdminPermissions] Initialized with:', this.permissions);
        }
    }

    public static getInstance(): AdminPermissionsService {
        if (!AdminPermissionsService.instance) {
            AdminPermissionsService.instance = new AdminPermissionsService();
        }
        return AdminPermissionsService.instance;
    }

    // ============================================
    // PUBLIC API
    // ============================================

    /**
     * Prüft ob eine Berechtigung aktiv ist
     */
    public hasPermission(key: keyof AdminPermissions): boolean {
        return this.permissions[key] ?? DEFAULT_PERMISSIONS[key];
    }

    /**
     * Setzt eine Berechtigung (nur SuperAdmin)
     */
    public setPermission(key: keyof AdminPermissions, value: boolean): void {
        this.permissions[key] = value;
        this.saveToStorage();

        if (DEBUG()) {
            console.log('[AdminPermissions] Permission updated:', key, '=', value);
        }
    }

    /**
     * Gibt alle Berechtigungen zurück
     */
    public getAllPermissions(): AdminPermissions {
        return { ...this.permissions };
    }

    /**
     * Setzt alle Berechtigungen zurück auf Default
     */
    public resetToDefaults(): void {
        this.permissions = { ...DEFAULT_PERMISSIONS };
        this.saveToStorage();

        if (DEBUG()) {
            console.log('[AdminPermissions] Reset to defaults');
        }
    }

    // ============================================
    // PRIVATE HELPERS
    // ============================================

    /**
     * BUG-B FIX: Generates user-specific storage key
     */
    private getStorageKey(): string {
        return userSessionService.getStorageKey(STORAGE_KEY_SUFFIX);
    }

    private loadFromStorage(): AdminPermissions {
        try {
            const stored = localStorage.getItem(this.getStorageKey());
            if (stored) {
                return { ...DEFAULT_PERMISSIONS, ...JSON.parse(stored) };
            }
        } catch (error) {
            console.error('[AdminPermissions] Error loading from storage:', error);
        }
        return { ...DEFAULT_PERMISSIONS };
    }

    private saveToStorage(): void {
        try {
            localStorage.setItem(this.getStorageKey(), JSON.stringify(this.permissions));
        } catch (error) {
            console.error('[AdminPermissions] Error saving to storage:', error);
        }
    }
}

// Singleton export
export const adminPermissions = AdminPermissionsService.getInstance();

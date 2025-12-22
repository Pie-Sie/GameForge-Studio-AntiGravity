export type UserRole = 'superadmin' | 'admin' | 'template_admin' | 'user';

export interface VisibilityContext {
    role: UserRole;
    userId?: string;
    assetId?: string; // If loaded
    allowedNodes?: string[]; // Whitelist from Asset Manifest
    allowedWidgets?: string[]; // Whitelist from Asset Manifest
    isDebugMode?: boolean;
}

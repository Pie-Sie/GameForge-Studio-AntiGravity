/**
 * userApiClient
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_USER_API_CLIENT__?: boolean;
    __TRIGGER_USER_API_CLIENT__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_USER_API_CLIENT__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [Admin Panel / User Management]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getAllUsers()           │ → Fetch all users with pagination
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ createUser()            │ → Create new user
 *   │ deleteUser()            │ → Delete user
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ updateUserLabels()      │ → Update user roles/labels
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ assignModuleToUser()    │ → Module assignment
 *   │ unassignModuleFromUser()│ → Module removal
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ updateUserSettings()    │ → Templates + blocking
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - REST API client for backend (localhost:3002)
 * - User CRUD operations
 * - Module assignment management
 * - User settings (templates, blocking)
 */

const API_BASE_URL = 'http://localhost:3002/api'; // Changed from 3001 to 3002

export interface ApiUser {
    $id: string;
    email: string;
    name: string;
    labels: string[];
    $createdAt: string;
    $updatedAt: string;
}

export interface ApiUserAssignment {
    $id: string;
    userId: string;
    moduleId: string;
    assignedAt?: string;
    assignedBy?: string;
    isActive: boolean;
}

export interface CreateUserRequest {
    email: string;
    password: string;
    name?: string;
    labels?: string[];
}

export interface UpdateLabelsRequest {
    labels: string[];
}

export interface CreateAssignmentRequest {
    userId: string;
    moduleId: string;
    assignedBy?: string;
}

export interface UpdateUserSettingsRequest {
    defaultTemplates?: string[];
    isBlocked?: boolean;
    blockUntil?: string;
    notifications?: any[]; // Strike/notification messages
}

export interface UserSettings {
    $id: string;
    userId: string;
    defaultTemplates: string[];
    isBlocked: boolean;
    blockUntil?: string;
    notifications?: any[];
}

/**
 * Alle User abrufen
 */
export async function getAllUsers(limit = 100, offset = 0): Promise<{ users: ApiUser[]; total: number }> {
    try {
        const response = await fetch(`${API_BASE_URL}/users?limit=${limit}&offset=${offset}`);
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to fetch users');
        }
        return response.json();
    } catch (err: any) {
        // Re-throw with cleaner message for connection errors
        if (err.message?.includes('Failed to fetch') || err.name === 'TypeError') {
            throw new Error('ERR_CONNECTION_REFUSED: Server nicht erreichbar');
        }
        throw err;
    }
}

/**
 * User mit aktiven Modulen abrufen
 */
export async function getUsersWithActiveModules(): Promise<{ users: ApiUser[]; total: number }> {
    try {
        const response = await fetch(`${API_BASE_URL}/users/active`);
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to fetch active users');
        }
        return response.json();
    } catch (err: any) {
        // Re-throw with cleaner message for connection errors
        if (err.message?.includes('Failed to fetch') || err.name === 'TypeError') {
            throw new Error('ERR_CONNECTION_REFUSED: Server nicht erreichbar');
        }
        throw err;
    }
}

/**
 * Neuen User erstellen
 */
export async function createUser(data: CreateUserRequest): Promise<ApiUser> {
    const response = await fetch(`${API_BASE_URL}/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to create user');
    }
    return response.json();
}

/**
 * User Labels aktualisieren
 */
export async function updateUserLabels(userId: string, labels: string[]): Promise<ApiUser> {
    const response = await fetch(`${API_BASE_URL}/users/${userId}/labels`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ labels }),
    });
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update user labels');
    }
    return response.json();
}

/**
 * User löschen
 */
export async function deleteUser(userId: string): Promise<{ success: boolean }> {
    const response = await fetch(`${API_BASE_URL}/users/${userId}`, {
        method: 'DELETE',
    });
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to delete user');
    }
    return response.json();
}

/**
 * User Assignments abrufen
 */
export async function getUserAssignments(userId: string): Promise<{ documents: ApiUserAssignment[]; total: number }> {
    const response = await fetch(`${API_BASE_URL}/users/${userId}/assignments`);
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to fetch user assignments');
    }
    return response.json();
}

/**
 * Modul einem User zuweisen
 */
export async function assignModuleToUser(data: CreateAssignmentRequest): Promise<ApiUserAssignment> {
    const response = await fetch(`${API_BASE_URL}/assignments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to assign module');
    }
    return response.json();
}

/**
 * Modul-Zuweisung entfernen
 */
export async function unassignModuleFromUser(userId: string, moduleId: string): Promise<ApiUserAssignment> {
    const response = await fetch(`${API_BASE_URL}/assignments`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, moduleId }),
    });
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to unassign module');
    }
    return response.json();
}

/**
 * User Settings aktualisieren (Templates + Blockierung)
 */
export async function updateUserSettings(userId: string, settings: UpdateUserSettingsRequest): Promise<UserSettings> {
    const response = await fetch(`${API_BASE_URL}/users/${userId}/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
    });
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update user settings');
    }
    return response.json();
}

/**
 * User Settings abrufen
 */
export async function getUserSettings(userId: string): Promise<UserSettings | null> {
    const response = await fetch(`${API_BASE_URL}/users/${userId}/settings`);
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to fetch user settings');
    }
    const data = await response.json();
    return Object.keys(data).length === 0 ? null : data;
}

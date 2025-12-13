/**
 * User Management Service (Backend)
 * 
 * Verwendet node-appwrite SDK für vollständige User-Verwaltung
 * Funktionen:
 * - Alle User abrufen
 * - User mit aktiven Modulen filtern
 * - User erstellen
 * - User Labels/Rollen aktualisieren
 * - User löschen
 */

import { Client, Users, Databases, Query, Models } from 'node-appwrite';
import * as dotenv from 'dotenv';
import { UserAssetAssignment } from '../core/data/types';
import { DataflowServiceRegistry } from '../core/ui/admin/dataflow-debugging/DataflowServiceRegistry';

dotenv.config();

// Dataflow Debug Trigger Callback (Module-Level)
DataflowServiceRegistry.registerTriggerCallback('user-service', () => {
    console.log('[userService] 🎯 TRIGGERED - Backend service for user management');
});

const client = new Client()
    .setEndpoint(process.env.VITE_APPWRITE_PUBLIC_ENDPOINT || 'http://localhost/v1')
    .setProject(process.env.VITE_APPWRITE_PROJECT_ID || '')
    .setKey(process.env.VITE_APPWRITE_API_KEY || '');

const users = new Users(client);
const databases = new Databases(client);
const DATABASE_ID = 'gameforge-db';
const ASSIGNMENTS_COLLECTION = 'user_asset_assignments';
const USER_SETTINGS_COLLECTION = 'user_settings';

/**
 * Alle User abrufen
 */
export async function listAllUsers(limit = 100, offset = 0) {
    try {
        const response = await users.list([
            Query.limit(limit),
            Query.offset(offset)
        ]);
        return {
            users: response.users,
            total: response.total
        };
    } catch (error) {
        console.error('Error listing users:', error);
        throw error;
    }
}

/**
 * User mit aktiven Modulen filtern
 */
export async function listUsersWithActiveModules() {
    try {
        // 1. Alle aktiven Assignments abrufen
        const assignments = await databases.listDocuments(
            DATABASE_ID,
            ASSIGNMENTS_COLLECTION,
            [
                Query.equal('isActive', true)
            ]
        );

        // 2. Eindeutige User-IDs sammeln
        const userIds = [...new Set(assignments.documents.map(a => (a as unknown as UserAssetAssignment).userId))];

        if (userIds.length === 0) {
            return { users: [], total: 0 };
        }

        // 3. User-Details für alle IDs abrufen
        const userDetails = await Promise.all(
            userIds.map(async (userId) => {
                try {
                    return await users.get(userId);
                } catch (error) {
                    console.warn(`Could not fetch user ${userId}:`, error);
                    return null;
                }
            })
        );

        // 4. Null-Werte filtern
        const validUsers = userDetails.filter(u => u !== null);

        return {
            users: validUsers,
            total: validUsers.length
        };
    } catch (error) {
        console.error('Error listing users with active modules:', error);
        throw error;
    }
}

/**
 * Neuen User erstellen
 * 
 * Task 230 - Schritt 5: Auto-Zuweisung des Default Launchers bei User-Registrierung
 */
export async function createUser(
    email: string,
    password: string,
    name?: string,
    labels?: string[]
) {
    try {
        const userId = `user_${Date.now()}`;
        const user = await users.create(
            userId,
            email,
            undefined, // phone (optional)
            password,
            name
        );

        // Labels setzen (z.B. Rollen)
        if (labels && labels.length > 0) {
            await users.updateLabels(userId, labels);
        }

        // Task 230 - Schritt 5: Auto-Zuweisung Default Launcher
        // Hole aktuellen Default Launcher und setze ihn als defaultTemplates für neuen User
        try {
            const defaultLauncher = await getDefaultLauncherForNewUser();
            if (defaultLauncher) {
                await updateUserSettings(userId, {
                    defaultTemplates: [defaultLauncher.$id]
                });
                const launcherName = (defaultLauncher as any).name || 'Unknown';
                console.log(`✓ User ${userId} assigned default launcher: ${launcherName} (${defaultLauncher.$id})`);
            } else {
                console.log(`⚠ No default launcher found for new user ${userId}`);
            }
        } catch (settingsError) {
            console.warn(`Warning: Could not assign default launcher to new user ${userId}:`, settingsError);
            // Nicht abbrechen - User-Erstellung soll erfolgreich sein, auch wenn Default-Zuweisung fehlschlägt
        }

        return user;
    } catch (error) {
        console.error('Error creating user:', error);
        throw error;
    }
}

/**
 * Hilfsfunktion: Default Launcher für neue User abrufen
 * (Separiert, um Zirkular-Imports zu vermeiden)
 */
async function getDefaultLauncherForNewUser() {
    try {
        const projectsRes = await databases.listDocuments(
            DATABASE_ID,
            'projects',
            [
                Query.equal('isDefaultLauncher', true),
                Query.limit(1)
            ]
        );
        return projectsRes.total > 0 ? projectsRes.documents[0] : null;
    } catch (e) {
        // Fallback: Scan wenn Index noch nicht vorhanden
        console.warn('[userService] getDefaultLauncherForNewUser query failed, falling back to scan');
        const allProjects = await databases.listDocuments(DATABASE_ID, 'projects', [Query.limit(100)]);
        return allProjects.documents.find((d: any) => d?.isDefaultLauncher === true) || null;
    }
}

/**
 * User Labels/Rollen aktualisieren
 */
export async function updateUserLabels(userId: string, labels: string[]) {
    try {
        return await users.updateLabels(userId, labels);
    } catch (error) {
        console.error('Error updating user labels:', error);
        throw error;
    }
}

/**
 * User löschen
 */
export async function deleteUser(userId: string) {
    try {
        // 1. Alle Assignments des Users deaktivieren
        const assignments = await databases.listDocuments(
            DATABASE_ID,
            ASSIGNMENTS_COLLECTION,
            [
                Query.equal('userId', userId)
            ]
        );

        await Promise.all(
            assignments.documents.map(assignment =>
                databases.updateDocument(
                    DATABASE_ID,
                    ASSIGNMENTS_COLLECTION,
                    assignment.$id,
                    { isActive: false }
                )
            )
        );

        // 2. User löschen
        await users.delete(userId);

        return { success: true };
    } catch (error) {
        console.error('Error deleting user:', error);
        throw error;
    }
}

/**
 * Module einem User zuweisen
 */
export async function assignModuleToUser(
    userId: string,
    moduleId: string,
    assignedBy?: string
) {
    try {
        return await databases.createDocument(
            DATABASE_ID,
            ASSIGNMENTS_COLLECTION,
            'unique()',
            {
                userId,
                moduleId,
                assignedAt: new Date().toISOString(),
                assignedBy,
                isActive: true
            }
        );
    } catch (error: any) {
        if (error.code === 409) {
            // Assignment existiert bereits, aktiviere es
            const existing = await databases.listDocuments(
                DATABASE_ID,
                ASSIGNMENTS_COLLECTION,
                [
                    Query.equal('userId', userId),
                    Query.equal('moduleId', moduleId)
                ]
            );

            if (existing.documents.length > 0) {
                return await databases.updateDocument(
                    DATABASE_ID,
                    ASSIGNMENTS_COLLECTION,
                    existing.documents[0].$id,
                    { isActive: true, assignedAt: new Date().toISOString(), assignedBy }
                );
            }
        }
        throw error;
    }
}

/**
 * Modul-Zuweisung entfernen
 */
export async function unassignModuleFromUser(userId: string, moduleId: string) {
    try {
        const assignments = await databases.listDocuments(
            DATABASE_ID,
            ASSIGNMENTS_COLLECTION,
            [
                Query.equal('userId', userId),
                Query.equal('moduleId', moduleId)
            ]
        );

        if (assignments.documents.length === 0) {
            throw new Error('Assignment not found');
        }

        return await databases.updateDocument(
            DATABASE_ID,
            ASSIGNMENTS_COLLECTION,
            assignments.documents[0].$id,
            { isActive: false }
        );
    } catch (error) {
        console.error('Error unassigning module:', error);
        throw error;
    }
}

/**
 * Alle Assignments eines Users abrufen
 */
export async function getUserAssignments(userId: string) {
    try {
        return await databases.listDocuments(
            DATABASE_ID,
            ASSIGNMENTS_COLLECTION,
            [
                Query.equal('userId', userId),
                Query.equal('isActive', true)
            ]
        );
    } catch (error) {
        console.error('Error fetching user assignments:', error);
        throw error;
    }
}

/**
 * User Settings aktualisieren (Default Templates + Blockierung)
 */
export async function updateUserSettings(
    userId: string,
    updates: {
        defaultTemplates?: string[];
        isBlocked?: boolean;
        blockUntil?: string;
    }
) {
    try {
        // Hole oder erstelle User Settings Document
        const existingSettings = await databases.listDocuments(
            DATABASE_ID,
            USER_SETTINGS_COLLECTION,
            [Query.equal('userId', userId)]
        );

        const settingsData: any = {
            userId,
            ...(updates.defaultTemplates !== undefined && {
                defaultTemplates: JSON.stringify(updates.defaultTemplates)
            }),
            ...(updates.isBlocked !== undefined && {
                isBlocked: updates.isBlocked
            }),
            ...(updates.blockUntil !== undefined && {
                blockUntil: updates.blockUntil || null
            })
        };

        if (existingSettings.total > 0) {
            // Update existierendes Document
            const docId = existingSettings.documents[0].$id;
            return await databases.updateDocument(
                DATABASE_ID,
                USER_SETTINGS_COLLECTION,
                docId,
                settingsData
            );
        } else {
            // Erstelle neues Document
            return await databases.createDocument(
                DATABASE_ID,
                USER_SETTINGS_COLLECTION,
                'unique()',
                settingsData
            );
        }
    } catch (error) {
        console.error('Error updating user settings:', error);
        throw error;
    }
}

/**
 * User Settings abrufen
 */
export async function getUserSettings(userId: string) {
    try {
        const response = await databases.listDocuments(
            DATABASE_ID,
            USER_SETTINGS_COLLECTION,
            [Query.equal('userId', userId)]
        );

        if (response.total > 0) {
            const settings = response.documents[0] as any;
            return {
                ...settings,
                defaultTemplates: settings.defaultTemplates 
                    ? JSON.parse(settings.defaultTemplates as string)
                    : []
            };
        }

        return null;
    } catch (error) {
        console.error('Error fetching user settings:', error);
        throw error;
    }
}

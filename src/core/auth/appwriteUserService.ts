import { Client, Account, Models } from 'appwrite';
import { APPWRITE_ENDPOINT, APPWRITE_PROJECT_ID } from '../config/appwrite';

const client = new Client()
    .setEndpoint(APPWRITE_ENDPOINT)
    .setProject(APPWRITE_PROJECT_ID);

const account = new Account(client);

export interface AppwriteAuthUser {
    $id: string;
    name: string;
    email: string;
    labels: string[];
    emailVerification: boolean;
    registration: string;
    status: boolean;
}

export const appwriteUserService = {
    /**
     * Aktuellen Benutzer abrufen
     * HINWEIS: Client SDK kann keine User-Liste abrufen.
     * Für echtes User-Management wird ein Backend mit node-appwrite benötigt.
     */
    async getCurrentUser(): Promise<Models.User<Models.Preferences> | null> {
        try {
            const user = await account.get();
            return user;
        } catch (error) {
            console.error('Fehler beim Laden des aktuellen Benutzers:', error);
            return null;
        }
    },

    /**
     * MOCK: Liste aller Benutzer
     * In einer echten Implementierung würde dies über ein Backend-API mit node-appwrite erfolgen
     */
    async listUsers(): Promise<AppwriteAuthUser[]> {
        // Mock-Implementierung - zeigt nur den aktuellen Benutzer
        try {
            const currentUser = await account.get();
            return [{
                $id: currentUser.$id,
                name: currentUser.name,
                email: currentUser.email,
                labels: currentUser.labels || [],
                emailVerification: currentUser.emailVerification,
                registration: currentUser.registration,
                status: currentUser.status,
            }];
        } catch (error) {
            console.error('Fehler beim Laden der Benutzer:', error);
            return [];
        }
    },

    /**
     * HINWEIS: User-Erstellung, Label-Updates, etc. erfordern Server-Side API
     * Das Client SDK hat keinen Zugriff auf diese Admin-Funktionen
     * 
     * Für vollständiges User-Management:
     * 1. Backend-Service mit node-appwrite erstellen
     * 2. API-Endpunkte für User-Management
     * 3. Admin-API-Key verwenden (nicht im Client!)
     */
};


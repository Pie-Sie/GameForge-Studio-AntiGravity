/**
 * Appwrite Configuration
 */

export const APPWRITE_PROJECT_ID = import.meta.env.VITE_APPWRITE_PROJECT_ID || "690af549003ce1ecac70";
export const APPWRITE_ENDPOINT = import.meta.env.VITE_APPWRITE_PUBLIC_ENDPOINT || "http://72.60.34.15/v1";

// Toggle for database access mode.
// When false, DataService will use localStorage simulation to avoid network errors in development.
// UPDATE: Enable Remote DB by default for System Integration Test
export const USE_REMOTE_DB = true;
/**
 * launcher.types.ts
 * 
 * Type definitions for GameForge Launcher-Only Enforcement (Phase 1.5.11)
 * 
 * Purpose: Templates können NUR über den GameForge Launcher gestartet werden.
 * Strategy: HYBRID Enforcement (Context Check + JWT Validation)
 * 
 * @version 1.0.0
 * @date 2025-12-06
 */

/**
 * Launch Token Structure
 * 
 * JWT Payload für Launcher-Auth (signiert vom Launcher)
 */
export interface LaunchToken {
  /** User ID des Template-Admins */
  userId: string;
  
  /** Template ID (unique identifier) */
  templateId: string;
  
  /** Device ID für Hardware-Binding (optional) */
  deviceId: string;
  
  /** Permissions für dieses Template */
  permissions: ('read' | 'write' | 'admin')[];
  
  /** Timestamp des Launch-Events (Unix ms) */
  launchTimestamp: number;
  
  /** Token expiration (Unix ms) */
  expiresAt: number;
  
  /** Session nonce (verhindert Token-Replay) */
  sessionNonce: string;
}

/**
 * JWT Claims Structure
 * 
 * Erweitert LaunchToken um Standard JWT Claims
 */
export interface LaunchTokenClaims extends LaunchToken {
  /** Issuer: immer 'gameforge-launcher' */
  iss: 'gameforge-launcher';
  
  /** Audience: Template ID */
  aud: string;
  
  /** Issued At (Unix seconds) */
  iat?: number;
  
  /** Expiration Time (Unix seconds) */
  exp?: number;
}

/**
 * Launcher Context Error Codes
 */
export type LauncherContextErrorCode = 
  | 'NOT_LAUNCHER'       // Template wurde direkt gestartet (kein window.opener)
  | 'TOKEN_EXPIRED'      // JWT Token ist abgelaufen
  | 'TOKEN_INVALID'      // JWT Signature ungültig
  | 'TOKEN_MISSING'      // Kein Token im URL Query String
  | 'TOKEN_REVOKED'      // Token wurde vom Server revoked (Blacklist)
  | 'NETWORK_ERROR';     // Server nicht erreichbar (Validation fehlgeschlagen)

/**
 * Launcher Context Error Class
 * 
 * Custom Error für Launcher-Auth Failures
 */
export class LauncherContextError extends Error {
  constructor(
    message: string,
    public code: LauncherContextErrorCode,
    public details?: unknown
  ) {
    super(message);
    this.name = 'LauncherContextError';
    
    // Maintains proper stack trace for where our error was thrown (only available on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, LauncherContextError);
    }
  }
}

/**
 * Launcher Auth State
 * 
 * React Context State für LauncherContextProvider
 */
export interface LauncherAuthState {
  /** Ist der User über Launcher authentifiziert? */
  isAuthenticated: boolean;
  
  /** Decoded Launch Token (wenn authenticated) */
  token: LaunchToken | null;
  
  /** Auth Error (wenn nicht authenticated) */
  error: LauncherContextError | null;
  
  /** Loading State während Token-Validation */
  isLoading: boolean;
}

/**
 * Connection Test Result (für Layer 1 Check)
 */
export interface LauncherContextCheck {
  /** Hat window.opener? */
  hasWindowOpener: boolean;
  
  /** Hat launchToken Query Parameter? */
  hasLaunchToken: boolean;
  
  /** Ist Launcher Context vorhanden? (OR von beiden) */
  isLauncherContext: boolean;
  
  /** Timestamp des Checks */
  timestamp: number;
}

/**
 * Token Validation Result (für Layer 2 Check)
 */
export interface TokenValidationResult {
  /** Ist Token gültig? */
  valid: boolean;
  
  /** Decoded Claims (wenn valid) */
  claims: LaunchTokenClaims | null;
  
  /** Error Message (wenn invalid) */
  error: string | null;
  
  /** Error Code (wenn invalid) */
  errorCode: LauncherContextErrorCode | null;
}

/**
 * Token Refresh Request
 */
export interface TokenRefreshRequest {
  /** Aktueller Token (expired) */
  currentToken: string;
  
  /** Session Nonce */
  sessionNonce: string;
}

/**
 * Token Refresh Response
 */
export interface TokenRefreshResponse {
  /** Neuer Token */
  token: string;
  
  /** Neues Expiration Date (Unix ms) */
  expiresAt: number;
}

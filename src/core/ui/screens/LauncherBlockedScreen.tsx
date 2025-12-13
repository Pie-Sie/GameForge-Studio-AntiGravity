/**
 * LauncherBlockedScreen.tsx
 * 
 * Fullscreen Overlay für Launcher-Only Enforcement (Phase 1.5.11)
 * 
 * Purpose: Zeigt Error-Screen wenn Template direkt gestartet wird
 * Display: "Diese App kann nur über den GameForge Launcher gestartet werden"
 * 
 * @version 1.0.0
 * @date 2025-12-06
 */

import React from 'react';
import { LauncherContextError } from '../../types/launcher.types';
import './LauncherBlockedScreen.css';

// ============================================================================
// DEBUG-PFLICHT-BLOCK
// ============================================================================

declare global {
  interface Window {
    __DEBUG_LAUNCHER_BLOCKED_SCREEN__?: boolean;
    __TRIGGER_LAUNCHER_BLOCKED_SCREEN__?: boolean;
  }
}

const DEBUG = () => window.__DEBUG_LAUNCHER_BLOCKED_SCREEN__ ?? false;

// ============================================================================
// COMPONENT
// ============================================================================

/**
 * LauncherBlockedScreen Props
 */
interface LauncherBlockedScreenProps {
  /** Error Object from LauncherAuthService */
  error: LauncherContextError | null;
}

/**
 * Error Message Mapping
 */
const ERROR_MESSAGES: Record<string, { title: string; message: string; icon: string }> = {
  NOT_LAUNCHER: {
    title: 'Launcher Required',
    message: 'Diese Applikation kann nur über den GameForge Launcher gestartet werden.',
    icon: '🚫'
  },
  TOKEN_MISSING: {
    title: 'Token Missing',
    message: 'Kein Launch-Token gefunden. Bitte starten Sie die Applikation über den Launcher.',
    icon: '🔑'
  },
  TOKEN_EXPIRED: {
    title: 'Session Expired',
    message: 'Ihre Session ist abgelaufen. Bitte starten Sie die Applikation neu über den Launcher.',
    icon: '⏰'
  },
  TOKEN_INVALID: {
    title: 'Invalid Token',
    message: 'Der Launch-Token ist ungültig. Bitte starten Sie die Applikation erneut über den Launcher.',
    icon: '❌'
  },
  TOKEN_REVOKED: {
    title: 'Token Revoked',
    message: 'Der Launch-Token wurde zurückgezogen. Bitte starten Sie die Applikation erneut über den Launcher.',
    icon: '🚫'
  },
  NETWORK_ERROR: {
    title: 'Network Error',
    message: 'Verbindung zum Server fehlgeschlagen. Bitte prüfen Sie Ihre Internetverbindung.',
    icon: '🌐'
  }
};

/**
 * LauncherBlockedScreen Component
 */
export const LauncherBlockedScreen: React.FC<LauncherBlockedScreenProps> = ({ error }) => {
  if (DEBUG()) console.log('[LauncherBlockedScreen] 🎨 Rendering with error:', error);

  const errorCode = error?.code || 'NOT_LAUNCHER';
  const errorInfo = ERROR_MESSAGES[errorCode] || ERROR_MESSAGES.NOT_LAUNCHER;

  return (
    <div className="launcher-blocked-screen">
      <div className="launcher-blocked-content">
        {/* Icon */}
        <div className="launcher-blocked-icon">
          {errorInfo.icon}
        </div>

        {/* Title */}
        <h1 className="launcher-blocked-title">
          {errorInfo.title}
        </h1>

        {/* Message */}
        <p className="launcher-blocked-message">
          {errorInfo.message}
        </p>

        {/* Error Details (Expandable) */}
        <details className="launcher-blocked-details">
          <summary>Technical Details</summary>
          <div className="launcher-blocked-error-info">
            <div className="error-row">
              <span className="error-label">Error Code:</span>
              <code className="error-value">{errorCode}</code>
            </div>
            {error?.message && (
              <div className="error-row">
                <span className="error-label">Error Message:</span>
                <code className="error-value">{error.message}</code>
              </div>
            )}
            {error?.details && (
              <div className="error-row">
                <span className="error-label">Details:</span>
                <pre className="error-value">{JSON.stringify(error.details, null, 2)}</pre>
              </div>
            )}
            <div className="error-row">
              <span className="error-label">Timestamp:</span>
              <code className="error-value">{new Date().toISOString()}</code>
            </div>
          </div>
        </details>

        {/* Download Button */}
        <div className="launcher-blocked-actions">
          <a 
            href="https://gameforge-launcher.example.com/download" 
            className="launcher-blocked-button"
            target="_blank"
            rel="noopener noreferrer"
          >
            <span className="button-icon">⬇️</span>
            GameForge Launcher herunterladen
          </a>
        </div>

        {/* Help Text */}
        <p className="launcher-blocked-help">
          Benötigen Sie Hilfe? Besuchen Sie unsere{' '}
          <a 
            href="https://gameforge.example.com/support" 
            target="_blank" 
            rel="noopener noreferrer"
            className="launcher-blocked-link"
          >
            Support-Seite
          </a>
        </p>
      </div>
    </div>
  );
};

export default LauncherBlockedScreen;

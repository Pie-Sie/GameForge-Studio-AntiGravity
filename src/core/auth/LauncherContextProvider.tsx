/**
 * LauncherContextProvider.tsx
 * 
 * React Context Provider für Launcher-Only Enforcement (Phase 1.5.11)
 * 
 * Purpose: Globaler Auth-State für Launcher-basierte Templates
 * Usage: Wrappen um <App /> in index.tsx
 * 
 * EXECUTION FLOW:
 * 
 *   [Component Mount]
 *          │
 *          ▼
 *   ┌──────────────────┐
 *   │ useEffect Trigger│
 *   └──────┬───────────┘
 *          │
 *          ▼
 *   ┌──────────────────┐
 *   │ Layer 1 Check    │ → isLauncherContext()
 *   └──────┬───────────┘
 *          │ (Pass)
 *          ▼
 *   ┌──────────────────┐
 *   │ Layer 2 Validate │ → validateLaunchToken()
 *   └──────┬───────────┘
 *          │
 *          ├─► (Valid) → setIsAuthenticated(true)
 *          └─► (Invalid) → setError(LauncherContextError)
 * 
 * @version 1.0.0
 * @date 2025-12-06
 */

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { LauncherAuthService } from '../services/LauncherAuthService';
import {
  LaunchToken,
  LauncherContextError,
  LauncherAuthState
} from '../types/launcher.types';
import { EventBus } from '../ecs/EventBus';
import LauncherBlockedScreen from '../ui/screens/LauncherBlockedScreen';

// ============================================================================
// DEBUG-PFLICHT-BLOCK
// ============================================================================

declare global {
  interface Window {
    __DEBUG_LAUNCHER_CONTEXT__?: boolean;
    __TRIGGER_LAUNCHER_CONTEXT__?: boolean;
  }
}

const DEBUG = () => window.__DEBUG_LAUNCHER_CONTEXT__ ?? false;

// ============================================================================
// CONTEXT DEFINITION
// ============================================================================

/**
 * Launcher Context Value
 */
interface LauncherContextValue extends LauncherAuthState {
  /** Refresh Token manually */
  refreshToken: () => Promise<void>;
}

/**
 * Launcher Context
 */
const LauncherContext = createContext<LauncherContextValue | null>(null);

// ============================================================================
// CONTEXT PROVIDER
// ============================================================================

/**
 * LauncherContextProvider Props
 */
interface LauncherContextProviderProps {
  children: ReactNode;
}

/**
 * LauncherContextProvider Component
 * 
 * Wraps App and provides Launcher Auth State
 */
export const LauncherContextProvider: React.FC<LauncherContextProviderProps> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [token, setToken] = useState<LaunchToken | null>(null);
  const [error, setError] = useState<LauncherContextError | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  /**
   * Initialize Launcher Auth
   */
  useEffect(() => {
    if (DEBUG()) console.log('[LauncherContext] 🚀 useEffect: Initializing auth...');
    
    const authService = LauncherAuthService.getInstance();
    
    // Async Auth Check
    const checkAuth = async () => {
      try {
        // Layer 1: Context Check
        const contextCheck = authService.isLauncherContext();
        
        if (DEBUG()) console.log('[LauncherContext] Layer 1 Check:', contextCheck);
        
        if (!contextCheck.isLauncherContext) {
          const err = new LauncherContextError(
            'Template wurde direkt gestartet. Bitte über GameForge Launcher starten.',
            'NOT_LAUNCHER'
          );
          setError(err);
          setIsAuthenticated(false);
          setIsLoading(false);
          
          if (DEBUG()) console.error('[LauncherContext] ❌ Layer 1 Failed:', err);
          return;
        }
        
        // Layer 2: JWT Validation (nur wenn Token vorhanden)
        if (contextCheck.hasLaunchToken) {
          const launchToken = new URLSearchParams(window.location.search).get('launchToken');
          
          if (!launchToken) {
            const err = new LauncherContextError(
              'Launch Token fehlt im URL Query String',
              'TOKEN_MISSING'
            );
            setError(err);
            setIsAuthenticated(false);
            setIsLoading(false);
            return;
          }
          
          const validation = await authService.validateLaunchToken(launchToken);
          
          if (DEBUG()) console.log('[LauncherContext] Layer 2 Validation:', validation);
          
          if (validation.valid && validation.claims) {
            setToken(validation.claims);
            setIsAuthenticated(true);
            setError(null);
            
            if (DEBUG()) console.log('[LauncherContext] ✅ Auth SUCCESS');
          } else {
            const err = new LauncherContextError(
              validation.error || 'Token validation failed',
              validation.errorCode || 'TOKEN_INVALID'
            );
            setError(err);
            setIsAuthenticated(false);
            
            if (DEBUG()) console.error('[LauncherContext] ❌ Layer 2 Failed:', err);
          }
        } else {
          // Nur window.opener vorhanden (kein Token) - Legacy Support
          setIsAuthenticated(true);
          setError(null);
          
          if (DEBUG()) console.log('[LauncherContext] ✅ Auth SUCCESS (window.opener only)');
        }
        
      } catch (err) {
        const error = err instanceof LauncherContextError 
          ? err 
          : new LauncherContextError(
              err instanceof Error ? err.message : 'Unknown error',
              'NETWORK_ERROR',
              err
            );
        
        setError(error);
        setIsAuthenticated(false);
        
        console.error('[LauncherContext] ❌ Auth Error:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    checkAuth();
    
    // EventBus Listeners
    const eventBus = EventBus.getInstance();
    
    const handleAuthExpired = () => {
      if (DEBUG()) console.log('[LauncherContext] ⏰ Token expired event received');
      setIsAuthenticated(false);
      setError(new LauncherContextError(
        'Session abgelaufen. Bitte Template neu starten.',
        'TOKEN_EXPIRED'
      ));
    };
    
    const handleAuthFailed = (payload: { errorCode: string }) => {
      if (DEBUG()) console.log('[LauncherContext] ❌ Auth failed event received:', payload);
      setIsAuthenticated(false);
      setError(new LauncherContextError(
        'Authentifizierung fehlgeschlagen',
        payload.errorCode as any
      ));
    };
    
    eventBus.subscribe('launcher:auth:expired', handleAuthExpired);
    eventBus.subscribe('launcher:auth:failed', handleAuthFailed);
    
    // Cleanup
    return () => {
      eventBus.unsubscribe('launcher:auth:expired', handleAuthExpired);
      eventBus.unsubscribe('launcher:auth:failed', handleAuthFailed);
    };
  }, []);

  /**
   * Manual Token Refresh
   */
  const refreshToken = async () => {
    if (DEBUG()) console.log('[LauncherContext] 🔄 Manual token refresh...');
    
    const authService = LauncherAuthService.getInstance();
    await authService.refreshToken();
    
    // Re-check auth state
    const validation = authService.getValidationState();
    if (validation && validation.valid && validation.claims) {
      setToken(validation.claims);
      setIsAuthenticated(true);
      setError(null);
    }
  };

  /**
   * Context Value
   */
  const value: LauncherContextValue = {
    isAuthenticated,
    token,
    error,
    isLoading,
    refreshToken
  };

  return (
    <LauncherContext.Provider value={value}>
      {children}
    </LauncherContext.Provider>
  );
};

// ============================================================================
// HOOK
// ============================================================================

/**
 * useLauncherAuth Hook
 * 
 * Access Launcher Auth State
 * 
 * @returns LauncherContextValue
 * @throws Error if used outside LauncherContextProvider
 */
export const useLauncherAuth = (): LauncherContextValue => {
  const context = useContext(LauncherContext);
  
  if (!context) {
    throw new Error('useLauncherAuth must be used within LauncherContextProvider');
  }
  
  return context;
};

// ============================================================================
// LAUNCHER GUARD (HOC)
// ============================================================================

/**
 * LauncherGuard Props
 */
interface LauncherGuardProps {
  children: ReactNode;
}

/**
 * LauncherGuard Component
 * 
 * HOC that blocks rendering if not authenticated via Launcher
 * Shows LauncherBlockedScreen instead
 */
export const LauncherGuard: React.FC<LauncherGuardProps> = ({ children }) => {
  const { isAuthenticated, error, isLoading } = useLauncherAuth();

  if (DEBUG()) console.log('[LauncherGuard] 🔍 Render Check:', {
    isAuthenticated,
    isLoading,
    hasError: !!error
  });

  // Loading State
  if (isLoading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        background: '#1a1a1a',
        color: '#fff',
        fontFamily: 'Arial, sans-serif'
      }}>
        <div>
          <div style={{ fontSize: '24px', marginBottom: '10px' }}>🚀</div>
          <div>Validating Launcher Context...</div>
        </div>
      </div>
    );
  }

  // Not Authenticated - show LauncherBlockedScreen
  if (!isAuthenticated) {
    return <LauncherBlockedScreen error={error} />;
  }

  // Authenticated - render children
  return <>{children}</>;
};

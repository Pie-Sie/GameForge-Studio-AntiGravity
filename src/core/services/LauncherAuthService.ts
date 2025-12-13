/**
 * LauncherAuthService.ts
 * 
 * Launcher-Only Enforcement Service (Phase 1.5.11)
 * 
 * Purpose: Verhindert direkten Template-Start ohne Launcher
 * Strategy: HYBRID - Layer 1 (Context Check O(1)) + Layer 2 (JWT Validation)
 * 
 * EXECUTION FLOW:
 * 
 *   [App Start]
 *          │
 *          ▼
 *   ┌──────────────────┐
 *   │ Layer 1 Check    │ → isLauncherContext() → O(1), no network
 *   └──────┬───────────┘
 *          │ (Pass)
 *          ▼
 *   ┌──────────────────┐
 *   │ Layer 2 Validate │ → validateLaunchToken() → JWT + Server
 *   └──────┬───────────┘
 *          │
 *          ├─► (Valid) → LauncherGuard → App
 *          └─► (Invalid) → LauncherBlockedScreen
 * 
 * @version 1.0.0
 * @date 2025-12-06
 */

import { EventBus } from '../ecs/EventBus';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';
import {
  LaunchToken,
  LaunchTokenClaims,
  LauncherContextError,
  LauncherContextCheck,
  TokenValidationResult,
  TokenRefreshRequest,
  TokenRefreshResponse
} from '../types/launcher.types';

// ============================================================================
// DEBUG-PFLICHT-BLOCK
// ============================================================================

declare global {
  interface Window {
    __DEBUG_LAUNCHER_AUTH__?: boolean;
    __TRIGGER_LAUNCHER_AUTH__?: boolean;
  }
}

const DEBUG = () => window.__DEBUG_LAUNCHER_AUTH__ ?? false;

// ============================================================================
// SERVICE IMPLEMENTATION
// ============================================================================

/**
 * LauncherAuthService
 * 
 * Singleton Service für Launcher-Only Enforcement
 */
export class LauncherAuthService {
  private static instance: LauncherAuthService | null = null;
  private readonly SERVICE_ID = 'launcher-auth-service';
  
  // Cache für Context Check (Layer 1)
  private contextCheck: LauncherContextCheck | null = null;
  
  // Cache für Token Validation (Layer 2)
  private validationResult: TokenValidationResult | null = null;
  
  // Token aus URL Query String
  private launchToken: string | null = null;
  
  // Refresh Timer
  private refreshTimer: NodeJS.Timeout | null = null;

  private constructor() {
    if (DEBUG()) console.log('[LauncherAuthService] 🏗️ Constructor called'); // ALWAYS log constructor
    
    this.initialize();
    this.registerDebugCallbacks();
  }

  /**
   * Singleton Instance
   */
  public static getInstance(): LauncherAuthService {
    if (!LauncherAuthService.instance) {
      LauncherAuthService.instance = new LauncherAuthService();
    }
    return LauncherAuthService.instance;
  }

  /**
   * Service Initialization
   */
  private initialize(): void {
    if (DEBUG()) console.log('[LauncherAuthService] 🚀 Initializing...'); // ALWAYS log init
    
    // Extract Launch Token from URL
    this.launchToken = this.extractTokenFromURL();
    
    if (DEBUG()) console.log('[LauncherAuthService] 📝 Launch Token extracted:', {
      hasToken: !!this.launchToken,
      tokenLength: this.launchToken?.length ?? 0
    }); // ALWAYS log token extraction
    
    // Publish init event
    EventBus.getInstance().publish('launcher:auth:initialized', {
      hasToken: !!this.launchToken,
      timestamp: Date.now()
    });
  }

  /**
   * Register Debug Callbacks (DataflowServiceRegistry)
   */
  private registerDebugCallbacks(): void {
    // Snapshot Trigger
    DataflowServiceRegistry.registerTriggerCallback(this.SERVICE_ID, () => {
      if (DEBUG()) console.log(`[${this.SERVICE_ID}] 🎯 TRIGGERED - State Snapshot:`, {
        timestamp: Date.now(),
        contextCheck: this.contextCheck,
        validationResult: this.validationResult,
        hasLaunchToken: !!this.launchToken,
        tokenLength: this.launchToken?.length ?? 0
      });
    });

    // Example Flow Trigger
    DataflowServiceRegistry.registerExampleCallback(this.SERVICE_ID, async () => {
      if (DEBUG()) console.log(`[${this.SERVICE_ID}] 🧪 Example Flow - Starting Simulation...`);
      
      // Reset State
      this.contextCheck = null;
      this.validationResult = null;
      
      // Layer 1: Context Check
      const contextCheck = this.isLauncherContext();
      if (DEBUG()) console.log(`[${this.SERVICE_ID}] 🧪 Layer 1 Check:`, contextCheck);
      
      // Layer 2: Token Validation (only if mock token exists)
      if (this.launchToken) {
        const validation = await this.validateLaunchToken(this.launchToken);
        if (DEBUG()) console.log(`[${this.SERVICE_ID}] 🧪 Layer 2 Validation:`, validation);
      } else {
        if (DEBUG()) console.log(`[${this.SERVICE_ID}] 🧪 Layer 2 Skipped (no token)`);
      }
      
      if (DEBUG()) console.log(`[${this.SERVICE_ID}] 🧪 Simulation Complete`);
    });
  }

  // ==========================================================================
  // LAYER 1: CONTEXT CHECK (O(1), No Network)
  // ==========================================================================

  /**
   * Layer 1: Context Check
   * 
   * Prüft ob Template über Launcher gestartet wurde (schnell, ohne Network)
   * 
   * @returns LauncherContextCheck
   */
  public isLauncherContext(): LauncherContextCheck {
    if (DEBUG()) console.log('[LauncherAuthService] 🔍 Layer 1: Context Check...');
    
    // Check if already cached
    if (this.contextCheck) {
      if (DEBUG()) console.log('[LauncherAuthService] ✅ Using cached context check');
      return this.contextCheck;
    }
    
    // Check 1: window.opener (Template wurde als Popup geöffnet)
    const hasWindowOpener = window.opener !== null;
    
    // Check 2: launchToken Query Parameter vorhanden
    const hasLaunchToken = !!this.launchToken;
    
    // Result: OR Verknüpfung (mindestens einer muss true sein)
    const isLauncherContext = hasWindowOpener || hasLaunchToken;
    
    this.contextCheck = {
      hasWindowOpener,
      hasLaunchToken,
      isLauncherContext,
      timestamp: Date.now()
    };
    
    if (DEBUG()) console.log('[LauncherAuthService] ✅ Layer 1 Result:', this.contextCheck);
    
    return this.contextCheck;
  }

  // ==========================================================================
  // LAYER 2: JWT VALIDATION (Signed Token + Server Check)
  // ==========================================================================

  /**
   * Layer 2: JWT Token Validation
   * 
   * Validiert JWT Token (Signature + Expiration + Blacklist)
   * 
   * @param token - JWT Token String
   * @returns TokenValidationResult
   */
  public async validateLaunchToken(token: string): Promise<TokenValidationResult> {
    if (DEBUG()) console.log('[LauncherAuthService] 🔍 Layer 2: JWT Validation...', {
      tokenLength: token.length
    });
    
    try {
      // Server-Side Validation
      const response = await fetch('/api/validate-launch', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ token })
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const errorCode = errorData.error || 'TOKEN_INVALID';
        
        if (DEBUG()) console.error('[LauncherAuthService] ❌ Validation Failed:', errorData);
        
        this.validationResult = {
          valid: false,
          claims: null,
          error: errorData.message || 'Token validation failed',
          errorCode: errorCode
        };
        
        // Publish failure event
        EventBus.getInstance().publish('launcher:auth:failed', {
          errorCode,
          timestamp: Date.now()
        });
        
        return this.validationResult;
      }
      
      const data = await response.json();
      
      if (DEBUG()) console.log('[LauncherAuthService] ✅ Validation Success:', data);
      
      this.validationResult = {
        valid: true,
        claims: data.claims,
        error: null,
        errorCode: null
      };
      
      // Publish success event
      EventBus.getInstance().publish('launcher:auth:success', {
        userId: data.claims.userId,
        templateId: data.claims.templateId,
        timestamp: Date.now()
      });
      
      // Setup Token Refresh Timer
      this.setupRefreshTimer(data.claims.expiresAt);
      
      return this.validationResult;
      
    } catch (error) {
      if (DEBUG()) console.error('[LauncherAuthService] ❌ Network Error:', error);
      
      this.validationResult = {
        valid: false,
        claims: null,
        error: error instanceof Error ? error.message : 'Network error',
        errorCode: 'NETWORK_ERROR'
      };
      
      // Publish failure event
      EventBus.getInstance().publish('launcher:auth:failed', {
        errorCode: 'NETWORK_ERROR',
        timestamp: Date.now()
      });
      
      return this.validationResult;
    }
  }

  // ==========================================================================
  // TOKEN REFRESH
  // ==========================================================================

  /**
   * Setup Token Refresh Timer
   * 
   * Refresh Token 5 Minuten vor Ablauf
   */
  private setupRefreshTimer(expiresAt: number): void {
    if (this.refreshTimer) {
      clearTimeout(this.refreshTimer);
    }
    
    const now = Date.now();
    const timeUntilExpiry = expiresAt - now;
    const refreshTime = timeUntilExpiry - (5 * 60 * 1000); // 5 min vor Ablauf
    
    if (refreshTime > 0) {
      if (DEBUG()) console.log('[LauncherAuthService] ⏰ Refresh Timer set:', {
        expiresAt,
        refreshTime: Math.floor(refreshTime / 1000) + 's'
      });
      
      this.refreshTimer = setTimeout(() => {
        this.refreshToken();
      }, refreshTime);
    }
  }

  /**
   * Refresh Token
   * 
   * Holt neuen Token vom Server
   */
  public async refreshToken(): Promise<void> {
    if (DEBUG()) console.log('[LauncherAuthService] 🔄 Refreshing token...');
    
    if (!this.launchToken || !this.validationResult?.claims) {
      console.error('[LauncherAuthService] ❌ Cannot refresh: No token/claims');
      return;
    }
    
    try {
      const response = await fetch('/api/refresh-launch-token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          currentToken: this.launchToken,
          sessionNonce: this.validationResult.claims.sessionNonce
        } as TokenRefreshRequest)
      });
      
      if (!response.ok) {
        throw new Error('Token refresh failed');
      }
      
      const data: TokenRefreshResponse = await response.json();
      
      this.launchToken = data.token;
      
      // Re-validate new token
      await this.validateLaunchToken(data.token);
      
      if (DEBUG()) console.log('[LauncherAuthService] ✅ Token refreshed');
      
    } catch (error) {
      console.error('[LauncherAuthService] ❌ Refresh Error:', error);
      
      // Publish token expired event
      EventBus.getInstance().publish('launcher:auth:expired', {
        timestamp: Date.now()
      });
    }
  }

  /**
   * Token Expired Handler
   */
  public onTokenExpired(): void {
    if (DEBUG()) console.log('[LauncherAuthService] ⏰ Token expired');
    
    EventBus.getInstance().publish('launcher:auth:expired', {
      timestamp: Date.now()
    });
  }

  // ==========================================================================
  // UTILITY METHODS
  // ==========================================================================

  /**
   * Extract Token from URL Query String
   */
  private extractTokenFromURL(): string | null {
    const params = new URLSearchParams(window.location.search);
    return params.get('launchToken');
  }

  /**
   * Get Current Validation State
   */
  public getValidationState(): TokenValidationResult | null {
    return this.validationResult;
  }

  /**
   * Get Current Context Check
   */
  public getContextCheck(): LauncherContextCheck | null {
    return this.contextCheck;
  }

  /**
   * Is Authenticated (Layer 1 + Layer 2 passed)
   */
  public isAuthenticated(): boolean {
    const contextOK = this.contextCheck?.isLauncherContext ?? false;
    const validationOK = this.validationResult?.valid ?? false;
    return contextOK && validationOK;
  }

  /**
   * Cleanup (Hot-Reload Support)
   */
  public cleanup(): void {
    if (this.refreshTimer) {
      clearTimeout(this.refreshTimer);
      this.refreshTimer = null;
    }
    
    if (DEBUG()) console.log('[LauncherAuthService] 🧹 Cleanup complete');
  }
}

// ============================================================================
// SINGLETON EXPORT
// ============================================================================

export default LauncherAuthService.getInstance();

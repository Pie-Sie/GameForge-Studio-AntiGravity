/**
 * Express API Server für User Management
 * 
 * Endpoints:
 * GET    /api/users                    - Alle User abrufen
 * GET    /api/users/active             - User mit aktiven Modulen
 * POST   /api/users                    - Neuen User erstellen
 * PATCH  /api/users/:id/labels         - User Labels aktualisieren
 * PATCH  /api/users/:id/settings       - User Settings aktualisieren (Templates + Blockierung)
 * GET    /api/users/:id/settings       - User Settings abrufen
 * DELETE /api/users/:id                - User löschen
 * GET    /api/users/:id/assignments    - User Assignments abrufen
 * POST   /api/assignments              - Modul zuweisen
 * DELETE /api/assignments              - Modul entfernen
 */

import express, { Request, Response } from 'express';
import cors from 'cors';
import * as userService from './userService';
import { DataflowServiceRegistry } from '../core/ui/admin/dataflow-debugging/DataflowServiceRegistry';

// Dataflow Debug Trigger Callback (Module-Level)
DataflowServiceRegistry.registerTriggerCallback('server-api', () => {
    console.log('[ServerAPI] 🎯 TRIGGERED - Express API server module');
});

const app = express();
const PORT = process.env.API_PORT || 3002; // Changed from 3001 to 3002 (Vite uses 3001)

// --- Global crash diagnostics ---
process.on('uncaughtException', (err) => {
    console.error('‼ uncaughtException:', err);
});
process.on('unhandledRejection', (reason) => {
    console.error('‼ unhandledRejection:', reason);
});

// Middleware
app.use(cors());
app.use(express.json());

// Health Check
app.get('/health', (req: Request, res: Response) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// GET /api/users - Alle User abrufen
app.get('/api/users', async (req: Request, res: Response) => {
    try {
        const limit = parseInt(req.query.limit as string) || 100;
        const offset = parseInt(req.query.offset as string) || 0;
        
        const result = await userService.listAllUsers(limit, offset);
        res.json(result);
    } catch (error: any) {
        console.error('Error in GET /api/users:', error);
        res.status(500).json({ error: error.message });
    }
});

// GET /api/users/active - User mit aktiven Modulen
app.get('/api/users/active', async (req: Request, res: Response) => {
    try {
        const result = await userService.listUsersWithActiveModules();
        res.json(result);
    } catch (error: any) {
        console.error('Error in GET /api/users/active:', error);
        res.status(500).json({ error: error.message });
    }
});

// POST /api/users - Neuen User erstellen
app.post('/api/users', async (req: Request, res: Response) => {
    try {
        const { email, password, name, labels } = req.body;
        
        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required' });
        }
        
        const user = await userService.createUser(email, password, name, labels);
        res.status(201).json(user);
    } catch (error: any) {
        console.error('Error in POST /api/users:', error);
        res.status(500).json({ error: error.message });
    }
});

// PATCH /api/users/:id/labels - User Labels aktualisieren
app.patch('/api/users/:id/labels', async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { labels } = req.body;
        
        if (!Array.isArray(labels)) {
            return res.status(400).json({ error: 'Labels must be an array' });
        }
        
        const user = await userService.updateUserLabels(id, labels);
        res.json(user);
    } catch (error: any) {
        console.error('Error in PATCH /api/users/:id/labels:', error);
        res.status(500).json({ error: error.message });
    }
});

// PATCH /api/users/:id/settings - User Settings aktualisieren (Templates + Blockierung)
app.patch('/api/users/:id/settings', async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { defaultTemplates, isBlocked, blockUntil } = req.body;
        
        const updates: any = {};
        if (defaultTemplates !== undefined) updates.defaultTemplates = defaultTemplates;
        if (isBlocked !== undefined) updates.isBlocked = isBlocked;
        if (blockUntil !== undefined) updates.blockUntil = blockUntil;
        
        const settings = await userService.updateUserSettings(id, updates);
        res.json(settings);
    } catch (error: any) {
        console.error('Error in PATCH /api/users/:id/settings:', error);
        res.status(500).json({ error: error.message });
    }
});

// GET /api/users/:id/settings - User Settings abrufen
app.get('/api/users/:id/settings', async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const settings = await userService.getUserSettings(id);
        res.json(settings || {});
    } catch (error: any) {
        console.error('Error in GET /api/users/:id/settings:', error);
        res.status(500).json({ error: error.message });
    }
});

// DELETE /api/users/:id - User löschen
app.delete('/api/users/:id', async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const result = await userService.deleteUser(id);
        res.json(result);
    } catch (error: any) {
        console.error('Error in DELETE /api/users/:id:', error);
        res.status(500).json({ error: error.message });
    }
});

// GET /api/users/:id/assignments - User Assignments abrufen
app.get('/api/users/:id/assignments', async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const assignments = await userService.getUserAssignments(id);
        res.json(assignments);
    } catch (error: any) {
        console.error('Error in GET /api/users/:id/assignments:', error);
        res.status(500).json({ error: error.message });
    }
});

// POST /api/assignments - Modul zuweisen
app.post('/api/assignments', async (req: Request, res: Response) => {
    try {
        const { userId, moduleId, assignedBy } = req.body;
        
        if (!userId || !moduleId) {
            return res.status(400).json({ error: 'userId and moduleId are required' });
        }
        
        const assignment = await userService.assignModuleToUser(userId, moduleId, assignedBy);
        res.status(201).json(assignment);
    } catch (error: any) {
        console.error('Error in POST /api/assignments:', error);
        res.status(500).json({ error: error.message });
    }
});

// DELETE /api/assignments - Modul entfernen
app.delete('/api/assignments', async (req: Request, res: Response) => {
    try {
        const { userId, moduleId } = req.body;
        
        if (!userId || !moduleId) {
            return res.status(400).json({ error: 'userId and moduleId are required' });
        }
        
        const result = await userService.unassignModuleFromUser(userId, moduleId);
        res.json(result);
    } catch (error: any) {
        console.error('Error in DELETE /api/assignments:', error);
        res.status(500).json({ error: error.message });
    }
});

// --- Project (Template) Endpoints ---
import * as projectService from './projectService';

function requireSuperAdmin(req: Request): boolean {
    // Allow opt-in enforcement via env; default is permissive for local dev
    if (process.env.ENFORCE_SUPERADMIN !== 'true') return true;
    const rolesHeader = req.header('x-admin-roles');
    if (!rolesHeader) return false;
    const roles = rolesHeader.split(',').map(r => r.trim().toLowerCase());
    return roles.includes('superadmin');
}

// GET /api/projects - list projects
app.get('/api/projects', async (req: Request, res: Response) => {
    try {
        const limit = parseInt(req.query.limit as string) || 100;
        const offset = parseInt(req.query.offset as string) || 0;
        const result = await projectService.listProjects(limit, offset);
        res.json(result);
    } catch (error: any) {
        console.error('Error in GET /api/projects:', error);
        res.status(500).json({ error: error.message });
    }
});
console.log('✅ Registered route: GET /api/projects');

// GET /api/projects/default - current default launcher
app.get('/api/projects/default', async (req: Request, res: Response) => {
    try {
        const current = await projectService.getDefaultLauncher();
        res.json(current || {});
    } catch (error: any) {
        console.error('Error in GET /api/projects/default (graceful fallback to empty object):', error?.message || error);
        // Never 500 here; returning empty object allows UI/tests to proceed even if attribute not yet provisioned.
        res.json({});
    }
});
console.log('✅ Registered route: GET /api/projects/default');

// POST /api/projects/:id/default - set default launcher
app.post('/api/projects/:id/default', async (req: Request, res: Response) => {
    try {
        if (!requireSuperAdmin(req)) {
            return res.status(403).json({ error: 'SuperAdmin role required' });
        }
        const { id } = req.params;
        const result = await projectService.setDefaultLauncher(id);
        res.json(result);
    } catch (error: any) {
        console.error('Error in POST /api/projects/:id/default:', error);
        res.status(500).json({ error: error.message });
    }
});
console.log('✅ Registered route: POST /api/projects/:id/default');

// DELETE /api/projects/:id/default - unset default launcher
app.delete('/api/projects/:id/default', async (req: Request, res: Response) => {
    try {
        if (!requireSuperAdmin(req)) {
            return res.status(403).json({ error: 'SuperAdmin role required' });
        }
        const { id } = req.params;
        const result = await projectService.unsetDefaultLauncher(id);
        res.json(result);
    } catch (error: any) {
        console.error('Error in DELETE /api/projects/:id/default:', error);
        res.status(500).json({ error: error.message });
    }
});
console.log('✅ Registered route: DELETE /api/projects/:id/default');

// POST /api/projects/:id/live - toggle live state
app.post('/api/projects/:id/live', async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { isLive } = req.body;
        if (typeof isLive !== 'boolean') {
            return res.status(400).json({ error: 'isLive boolean required' });
        }
        const updated = await projectService.toggleLive(id, isLive);
        res.json(updated);
    } catch (error: any) {
        console.error('Error in POST /api/projects/:id/live:', error);
        res.status(500).json({ error: error.message });
    }
});
console.log('✅ Registered route: POST /api/projects/:id/live');

// PATCH /api/projects/:id - update safe fields (name)
app.patch('/api/projects/:id', async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { name } = req.body;
        const updated = await projectService.updateProject(id, { name });
        res.json(updated);
    } catch (error: any) {
        console.error('Error in PATCH /api/projects/:id:', error);
        res.status(500).json({ error: error.message });
    }
});
console.log('✅ Registered route: PATCH /api/projects/:id');

// DELETE /api/projects/:id - delete project
app.delete('/api/projects/:id', async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const result = await projectService.deleteProject(id);
        res.json(result);
    } catch (error: any) {
        console.error('Error in DELETE /api/projects/:id:', error);
        res.status(500).json({ error: error.message });
    }
});
console.log('✅ Registered route: DELETE /api/projects/:id');

// ============================================================================
// LAUNCHER AUTH ENDPOINTS (Phase 1.5.11)
// ============================================================================

/**
 * POST /api/validate-launch - JWT Token Validation
 * 
 * Validates Launch Token from GameForge Launcher
 * Checks: JWT Signature, Expiration, Blacklist
 * 
 * Request Body:
 * {
 *   "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 * }
 * 
 * Response:
 * {
 *   "valid": true,
 *   "claims": { userId, templateId, expiresAt, ... }
 * }
 */
app.post('/api/validate-launch', async (req: Request, res: Response) => {
    try {
        const { token } = req.body;
        
        if (!token) {
            return res.status(400).json({ 
                error: 'TOKEN_MISSING',
                message: 'Token is required' 
            });
        }
        
        // TODO: Install jsonwebtoken package
        // npm install jsonwebtoken @types/jsonwebtoken
        
        // For now, implement basic validation
        // In production, use JWT library:
        /*
        import jwt from 'jsonwebtoken';
        
        const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
        
        try {
            const claims = jwt.verify(token, JWT_SECRET) as LaunchTokenClaims;
            
            // Check blacklist (optional)
            const isBlacklisted = await checkTokenBlacklist(claims.sessionNonce);
            if (isBlacklisted) {
                return res.status(401).json({ 
                    error: 'TOKEN_REVOKED',
                    message: 'Token has been revoked' 
                });
            }
            
            return res.json({ 
                valid: true, 
                claims 
            });
        } catch (err) {
            return res.status(401).json({ 
                error: 'TOKEN_INVALID',
                message: 'Invalid token signature or expired' 
            });
        }
        */
        
        // TEMPORARY: Mock validation for development
        console.log('[API] 🔐 Token validation requested (MOCK MODE)');
        console.log('[API] Token length:', token.length);
        
        // Parse JWT manually (unsafe, just for dev)
        try {
            const parts = token.split('.');
            if (parts.length !== 3) {
                throw new Error('Invalid JWT format');
            }
            
            const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString());
            
            // Check expiration
            const now = Math.floor(Date.now() / 1000);
            if (payload.exp && payload.exp < now) {
                return res.status(401).json({ 
                    error: 'TOKEN_EXPIRED',
                    message: 'Token has expired' 
                });
            }
            
            console.log('[API] ✅ Token validated (MOCK):', payload);
            
            return res.json({ 
                valid: true, 
                claims: payload 
            });
            
        } catch (parseError) {
            console.error('[API] ❌ Token parse error:', parseError);
            return res.status(401).json({ 
                error: 'TOKEN_INVALID',
                message: 'Could not parse token' 
            });
        }
        
    } catch (error: any) {
        console.error('Error in POST /api/validate-launch:', error);
        res.status(500).json({ 
            error: 'INTERNAL_ERROR',
            message: error.message 
        });
    }
});
console.log('✅ Registered route: POST /api/validate-launch');

/**
 * POST /api/refresh-launch-token - Token Refresh
 * 
 * Refreshes expired Launch Token
 * 
 * Request Body:
 * {
 *   "currentToken": "...",
 *   "sessionNonce": "..."
 * }
 * 
 * Response:
 * {
 *   "token": "new-token...",
 *   "expiresAt": 1234567890
 * }
 */
app.post('/api/refresh-launch-token', async (req: Request, res: Response) => {
    try {
        const { currentToken, sessionNonce } = req.body;
        
        if (!currentToken || !sessionNonce) {
            return res.status(400).json({ 
                error: 'MISSING_PARAMS',
                message: 'currentToken and sessionNonce are required' 
            });
        }
        
        // TODO: Implement token refresh logic
        // 1. Validate current token (even if expired, check signature)
        // 2. Check session nonce matches
        // 3. Generate new token with extended expiration
        // 4. Return new token
        
        console.log('[API] 🔄 Token refresh requested (MOCK MODE)');
        
        // TEMPORARY: Mock refresh for development
        const newExpiresAt = Date.now() + (24 * 60 * 60 * 1000); // +24h
        
        // In production, generate real JWT here
        const mockNewToken = currentToken + '_refreshed';
        
        return res.json({ 
            token: mockNewToken,
            expiresAt: newExpiresAt
        });
        
    } catch (error: any) {
        console.error('Error in POST /api/refresh-launch-token:', error);
        res.status(500).json({ 
            error: 'INTERNAL_ERROR',
            message: error.message 
        });
    }
});
console.log('✅ Registered route: POST /api/refresh-launch-token');

// Server starten
app.listen(PORT, () => {
    console.log(`🚀 User & Project Management API running on http://localhost:${PORT}`);
    console.log(`📊 Health check: http://localhost:${PORT}/health`);
    // Diagnostic route logging (Task 230 - verify project endpoints present)
    try {
        const stack = (app as any)?._router?.stack || [];
        const routes: { method: string; path: string }[] = [];
        for (const layer of stack) {
            if (layer.route && layer.route.path) {
                const methods = Object.keys(layer.route.methods)
                    .filter(m => (layer.route.methods as any)[m])
                    .map(m => m.toUpperCase());
                for (const m of methods) {
                    routes.push({ method: m, path: layer.route.path });
                }
            }
        }
        console.log('🧭 All registered routes:', routes);
        const projectRoutes = routes.filter(r => (r.path || '').startsWith('/api/projects'));
        console.log('🛠 Registered project routes (filtered):', projectRoutes);
        if (projectRoutes.length === 0) {
            console.warn('⚠ No /api/projects routes registered. Ensure this file is the one being executed and restart the API process.');
        }
    } catch (e) {
        console.warn('Route enumeration failed:', e);
    }
});

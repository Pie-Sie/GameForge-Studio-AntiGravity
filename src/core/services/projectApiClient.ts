/**
 * projectApiClient
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_PROJECT_API_CLIENT__?: boolean;
    __TRIGGER_PROJECT_API_CLIENT__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_PROJECT_API_CLIENT__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [Admin Panel / Project Management]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getProjects()           │ → Fetch all projects (templates)
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ setDefaultLauncher()    │ → Mark project as default launcher
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ toggleLive()            │ → Toggle project live state
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ updateProject()         │ → Update project name/flags
 *   │ deleteProject()         │ → Delete project
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - REST API client for backend (localhost:3002)
 * - Default launcher management
 * - Live state toggling
 * - Error handling with user-friendly messages
 */

const API_BASE_URL = 'http://localhost:3002/api';

export interface ApiProject {
  $id: string;
  name: string;
  ownerId?: string;
  isLive?: boolean;
  isDefaultLauncher?: boolean;
  assetId?: string;
  $createdAt?: string;
  $updatedAt?: string;
}

export interface SetDefaultLauncherResponse {
  success: boolean;
  previousDefaultId?: string | null;
  newDefaultId: string;
}

function handleApiError(response: Response, fallbackMessage: string): Promise<never> {
  return response.json().then(err => {
    const message = err?.error || fallbackMessage;
    throw new Error(message);
  });
}

/**
 * Fetch all projects (templates). Limited default to avoid huge payload.
 */
export async function getProjects(limit = 100, offset = 0): Promise<{ documents: ApiProject[]; total: number }> {
  const res = await fetch(`${API_BASE_URL}/projects?limit=${limit}&offset=${offset}`);
  if (!res.ok) return handleApiError(res, 'Failed to fetch projects');
  return res.json();
}

/**
 * Set a specified project as the default launcher.
 * Backend responsibility:
 *  - Validate caller has SuperAdmin permission.
 *  - Unset previous default (if any) atomically.
 *  - Ensure only 1 default exists post-operation.
 *  - Return IDs for audit/UI update.
 *
 * Client logic here remains simple: call endpoint and surface errors.
 */
export async function setDefaultLauncher(projectId: string): Promise<SetDefaultLauncherResponse> {
  const res = await fetch(`${API_BASE_URL}/projects/${projectId}/default`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  });
  if (!res.ok) return handleApiError(res, 'Failed to set default launcher');
  return res.json();
}

/**
 * Unset current default launcher explicitly (optional convenience).
 * Backend may treat this as idempotent if project isn't default.
 */
export async function unsetDefaultLauncher(projectId: string): Promise<{ success: boolean; unsetId: string }> {
  const res = await fetch(`${API_BASE_URL}/projects/${projectId}/default`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' }
  });
  if (!res.ok) return handleApiError(res, 'Failed to unset default launcher');
  return res.json();
}

/**
 * Get current default launcher (shortcut endpoint).
 */
export async function getDefaultLauncher(): Promise<ApiProject | null> {
  const res = await fetch(`${API_BASE_URL}/projects/default`);
  if (!res.ok) return handleApiError(res, 'Failed to fetch default launcher');
  const data = await res.json();
  return Object.keys(data || {}).length === 0 ? null : data;
}

/**
 * Update a project (name or flags). Only allow safe fields client-side.
 */
export async function updateProject(projectId: string, updates: Partial<Pick<ApiProject, 'name' | 'isLive' | 'isDefaultLauncher'>>): Promise<ApiProject> {
  const res = await fetch(`${API_BASE_URL}/projects/${projectId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates)
  });
  if (!res.ok) return handleApiError(res, 'Failed to update project');
  return res.json();
}

/**
 * Toggle live state with optional server-side constraints (ownerId, assetId).
 * Server enforces asset-scoped rule; client just requests change.
 */
export async function toggleLive(projectId: string, desiredLive: boolean): Promise<ApiProject> {
  const res = await fetch(`${API_BASE_URL}/projects/${projectId}/live`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ isLive: desiredLive })
  });
  if (!res.ok) return handleApiError(res, 'Failed to toggle live state');
  return res.json();
}

/**
 * Delete a project.
 */
export async function deleteProject(projectId: string): Promise<{ success: boolean; deletedId: string }> {
  const res = await fetch(`${API_BASE_URL}/projects/${projectId}`, {
    method: 'DELETE'
  });
  if (!res.ok) return handleApiError(res, 'Failed to delete project');
  return res.json();
}

/**
 * Project (Template) Management Service
 * Provides operations for listing projects, setting/unsetting default launcher,
 * toggling live state with asset-based exclusivity, updating and deleting.
 * Uses node-appwrite SDK (server-side privileged key required).
 */
import { Client, Databases, Query } from 'node-appwrite';
import * as dotenv from 'dotenv';

dotenv.config();

const client = new Client()
  .setEndpoint(process.env.VITE_APPWRITE_PUBLIC_ENDPOINT || 'http://localhost/v1')
  .setProject(process.env.VITE_APPWRITE_PROJECT_ID || '')
  .setKey(process.env.VITE_APPWRITE_API_KEY || '');

const databases = new Databases(client);
const DATABASE_ID = 'gameforge-db';
const PROJECTS_COLLECTION = 'projects';

export interface ProjectDoc {
  $id: string;
  name: string;
  ownerId?: string;
  assetId?: string;
  isLive?: boolean;
  isDefaultLauncher?: boolean;
  $createdAt?: string;
  $updatedAt?: string;
}

function map(doc: any): ProjectDoc { return doc as ProjectDoc; }

export async function listProjects(limit = 100, offset = 0) {
  const res = await databases.listDocuments(DATABASE_ID, PROJECTS_COLLECTION, [
    Query.limit(limit),
    Query.offset(offset)
  ]);
  return { documents: res.documents.map(map), total: res.total };
}

export async function getProject(projectId: string): Promise<ProjectDoc> {
  const doc = await databases.getDocument(DATABASE_ID, PROJECTS_COLLECTION, projectId);
  return map(doc);
}

export async function getDefaultLauncher(): Promise<ProjectDoc | null> {
  try {
    const res = await databases.listDocuments(DATABASE_ID, PROJECTS_COLLECTION, [
      Query.equal('isDefaultLauncher', true),
      Query.limit(1)
    ]);
    return res.total > 0 ? map(res.documents[0]) : null;
  } catch (e: any) {
    // Graceful fallback when attribute index is missing in Appwrite schema
    console.warn('[projectService] getDefaultLauncher query failed, falling back to scan:', e?.message || e);
    try {
      const res = await databases.listDocuments(DATABASE_ID, PROJECTS_COLLECTION, [Query.limit(100)]);
      const found = res.documents.find((d: any) => d?.isDefaultLauncher === true);
      return found ? map(found) : null;
    } catch (inner: any) {
      console.error('[projectService] Fallback scan failed:', inner?.message || inner);
      return null;
    }
  }
}

export async function setDefaultLauncher(projectId: string) {
  const currentDefault = await getDefaultLauncher();
  if (currentDefault && currentDefault.$id === projectId) {
    return { success: true, previousDefaultId: currentDefault.$id, newDefaultId: currentDefault.$id, unchanged: true };
  }

  // Unset previous default if exists
  if (currentDefault) {
    await databases.updateDocument(DATABASE_ID, PROJECTS_COLLECTION, currentDefault.$id, { isDefaultLauncher: false });
  }

  // Set new default
  await databases.updateDocument(DATABASE_ID, PROJECTS_COLLECTION, projectId, { isDefaultLauncher: true });
  return { success: true, previousDefaultId: currentDefault ? currentDefault.$id : null, newDefaultId: projectId };
}

export async function unsetDefaultLauncher(projectId: string) {
  const target = await getProject(projectId);
  if (!target.isDefaultLauncher) {
    return { success: true, unsetId: projectId, unchanged: true };
  }
  await databases.updateDocument(DATABASE_ID, PROJECTS_COLLECTION, projectId, { isDefaultLauncher: false });
  return { success: true, unsetId: projectId };
}

export async function toggleLive(projectId: string, desiredLive: boolean) {
  const project = await getProject(projectId);
  if (desiredLive) {
    // Find conflicting live templates with same assetId (and optionally ownerId if provided)
    const queries: any[] = [Query.equal('assetId', project.assetId || ''), Query.equal('isLive', true)];
    if (project.ownerId) queries.push(Query.equal('ownerId', project.ownerId));
    const conflicts = await databases.listDocuments(DATABASE_ID, PROJECTS_COLLECTION, queries);
    // Deactivate others
    for (const c of conflicts.documents) {
      if (c.$id !== projectId) {
        await databases.updateDocument(DATABASE_ID, PROJECTS_COLLECTION, c.$id, { isLive: false });
      }
    }
  }
  // Update current project live state
  const updated = await databases.updateDocument(DATABASE_ID, PROJECTS_COLLECTION, projectId, { isLive: desiredLive });
  return map(updated);
}

export async function updateProject(projectId: string, updates: Partial<Pick<ProjectDoc, 'name'>>) {
  // Only allow name change here; flags have dedicated endpoints
  const safe: any = {};
  if (updates.name !== undefined) safe.name = updates.name;
  const updated = await databases.updateDocument(DATABASE_ID, PROJECTS_COLLECTION, projectId, safe);
  return map(updated);
}

export async function deleteProject(projectId: string) {
  await databases.deleteDocument(DATABASE_ID, PROJECTS_COLLECTION, projectId);
  return { success: true, deletedId: projectId };
}

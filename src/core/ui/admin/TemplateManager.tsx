/**
 * TemplateManager
 * DATAFLOW DEBUG: template-manager
 */
import React, { useState, useEffect, useRef } from 'react';
import { dataService, Query } from '../../data/dataService';
import { databaseConfigService } from '../../services/DatabaseConfigService';
import { DataflowServiceRegistry } from './dataflow-debugging/DataflowServiceRegistry';
import { EventBus } from '../../ecs/EventBus';

// Debug Flags für Dataflow Debugging
declare global {
    interface Window {
        __DEBUG_TEMPLATE_MANAGER__?: boolean;
        __TRIGGER_TEMPLATE_MANAGER__?: boolean;
    }
}
const DEBUG = () => window.__DEBUG_TEMPLATE_MANAGER__ ?? false;
const TRIGGER = () => window.__TRIGGER_TEMPLATE_MANAGER__ ?? false;
import { Project } from '../../data/types';
import { getUserSettings, updateUserSettings } from '../../services/userApiClient';
import { setDefaultLauncher, unsetDefaultLauncher } from '../../services/projectApiClient';

interface TemplateManagerProps {
    isOpen: boolean;
    onClose: () => void;
    onProjectSelected?: (projectId: string, projectName: string) => void;
    currentProjectId?: string;
}

interface TemplateEditData {
    id: string;
    name: string;
    isLive: boolean;
    ownerId: string;
    ownerName?: string;
    createdAt: string;
    activeUserCount: number;
    isBlocked: boolean;
    strikeMessage: string;
}

const TemplateManager: React.FC<TemplateManagerProps> = ({ isOpen, onClose, onProjectSelected, currentProjectId }) => {
    const [projects, setProjects] = useState<Project[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
    const [selectedProjects, setSelectedProjects] = useState<Set<string>>(new Set());
    const [searchQuery, setSearchQuery] = useState('');
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

    // Edit Dialog State
    const [editingTemplate, setEditingTemplate] = useState<TemplateEditData | null>(null);
    const [editName, setEditName] = useState('');
    const [editIsLive, setEditIsLive] = useState(false);
    const [editIsBlocked, setEditIsBlocked] = useState(false);
    const [strikeMessage, setStrikeMessage] = useState('');
    const [sendingStrike, setSendingStrike] = useState(false);

    // Dataflow Debug: Trigger Callback Registration
    const triggerRegistered = useRef(false);
    useEffect(() => {
        if (triggerRegistered.current) return;
        triggerRegistered.current = true;

        DataflowServiceRegistry.registerTriggerCallback('template-manager', () => {
            console.log('[TemplateManager] 🎯 TRIGGERED - State:', {
                timestamp: new Date().toISOString(),
                isOpen,
                projectCount: projects.length,
                loading,
                hasError: !!error,
                selectedCount: selectedProjects.size
            });
        });

        // Kein cleanup return - Callback bleibt registriert
    }, []);

    useEffect(() => {
        if (isOpen) {
            loadProjects();
        }
    }, [isOpen]);

    // BUG #4 FIX: Listen for new project creations
    useEffect(() => {
        const handleProjectCreated = (payload: any) => {
            console.log('[TemplateManager] 📢 Event received: project:created', payload);
            // Reload projects to show the new one
            if (isOpen) {
                loadProjects();
            }
        };

        EventBus.getInstance().subscribe('project:created', handleProjectCreated);

        return () => {
            EventBus.getInstance().unsubscribe('project:created', handleProjectCreated);
        };
    }, [isOpen]);

    const loadProjects = async () => {
        setLoading(true);
        setError(null);
        try {
            // FIX: Use active DB context
            const activeConfig = databaseConfigService.getActiveConfig();
            const targetDbId = activeConfig?.credentials?.databaseId; // undefined = default

            console.log('[TemplateManager] Loading projects from DB:', targetDbId || 'default');

            const allProjects = await dataService.getAll<Project>('PROJECTS', targetDbId);

            // Count active users for each template (skip if collection doesn't exist)
            const projectsWithCounts = await Promise.all(
                allProjects.map(async (project) => {
                    let activeCount = 0;
                    try {
                        // FIX: Only try to fetch if we have a valid configuration for dataService
                        // However, dataService inside handles USER_SETTINGS simulation check

                        // We do a safe fetch
                        const users = await dataService.getAll<any>('USER_SETTINGS', targetDbId);

                        // If users is empty, it might be simulation or no data
                        if (users && users.length > 0) {
                            activeCount = users.filter(u =>
                                u.defaultTemplates?.includes(project.$id || project.id)
                            ).length;
                        }
                    } catch (e: any) {
                        // Suppress "Collection not found" (404)
                        // This is expected on fresh environments
                        if (e?.code !== 404 && !e?.message?.includes('not found')) {
                            console.warn('[TemplateManager] Failed to count users for project:', project.$id, e);
                        }
                    }
                    return { ...project, activeUserCount: activeCount };
                })
            );

            setProjects(projectsWithCounts as any);
        } catch (err: any) {
            // Main project loading error
            // Suppress 404 if 'projects' collection itself is missing (fresh DB)
            if (err?.code === 404) {
                console.log('[TemplateManager] No projects collection found (Fresh Database). Showing empty list.');
                setProjects([]);
                return;
            }
            console.error('Failed to load projects:', err);
            setError('Failed to load projects from database');
        } finally {
            setLoading(false);
        }
    };

    // Live status change pending confirmation (asset-scoped conflict resolution)
    const [pendingLiveChange, setPendingLiveChange] = useState<{ projectId: string; ownerId: string; assetId: string; newStatus: boolean } | null>(null);
    const [confirmLiveOpen, setConfirmLiveOpen] = useState(false);

    const handleToggleLive = async (projectId: string, currentStatus: boolean, ownerId: string, assetId?: string) => {
        try {
            const newStatus = !currentStatus;
            // Turning OFF live: immediate update
            if (!newStatus) {
                await dataService.update('PROJECTS', projectId, { isLive: false } as any);
                await loadProjects();
                return;
            }

            const allProjects = await dataService.getAll<Project>('PROJECTS');
            const currentProject = allProjects.find(p => (p.$id === projectId || p.id === projectId));
            const effectiveAssetId = assetId || (currentProject as any)?.assetId || 'default-asset';

            // Find conflicting live templates for same (ownerId, assetId)
            const conflicts = allProjects.filter(p =>
                p.isLive && p.ownerId === ownerId && (p as any).assetId === effectiveAssetId && (p.$id !== projectId && p.id !== projectId)
            );

            if (conflicts.length === 0) {
                await dataService.update('PROJECTS', projectId, { isLive: true } as any);
                await loadProjects();
                return;
            }

            // Need confirmation: store pending change and open modal
            setPendingLiveChange({ projectId, ownerId, assetId: effectiveAssetId, newStatus });
            setConfirmLiveOpen(true);
        } catch (err) {
            console.error('Failed to prepare live toggle:', err);
            setError('Failed to validate live status');
        }
    };

    const confirmLiveChange = async () => {
        if (!pendingLiveChange) return;
        try {
            const { projectId, ownerId, assetId, newStatus } = pendingLiveChange;
            if (!newStatus) return; // safety guard
            const allProjects = await dataService.getAll<Project>('PROJECTS');
            // Unset all conflicting live templates
            for (const p of allProjects) {
                if (p.isLive && p.ownerId === ownerId && (p as any).assetId === assetId && (p.$id !== projectId && p.id !== projectId)) {
                    await dataService.update('PROJECTS', p.$id || p.id, { isLive: false } as any);
                }
            }
            // Set desired template live
            await dataService.update('PROJECTS', projectId, { isLive: true } as any);
            setConfirmLiveOpen(false);
            setPendingLiveChange(null);
            await loadProjects();
        } catch (err) {
            console.error('Failed to finalize live change:', err);
            setError('Failed to finalize live change');
        }
    };

    const cancelLiveChange = () => {
        setConfirmLiveOpen(false);
        setPendingLiveChange(null);
    };

    const handleToggleSelect = (projectId: string) => {
        setSelectedProjects(prev => {
            const newSet = new Set(prev);
            if (newSet.has(projectId)) {
                newSet.delete(projectId);
            } else {
                newSet.add(projectId);
            }
            return newSet;
        });
    };

    const handleToggleSelectAll = () => {
        if (selectedProjects.size === filteredProjects.length && filteredProjects.length > 0) {
            setSelectedProjects(new Set());
        } else {
            setSelectedProjects(new Set(filteredProjects.map((p: any) => p.$id)));
        }
    };

    const handleDeleteSelected = async () => {
        if (selectedProjects.size === 0) return;
        setIsDeleteModalOpen(true);
    };

    const confirmDeleteSelected = async () => {
        console.log('[TemplateManager] confirmDeleteSelected called');
        console.log('[TemplateManager] Selected projects:', Array.from(selectedProjects));
        console.log('[TemplateManager] Total projects:', projects.length);

        if (selectedProjects.size === 0) {
            console.warn('[TemplateManager] No projects selected for deletion');
            setIsDeleteModalOpen(false);
            return;
        }

        // Filter out locked templates
        const unlocked = Array.from(selectedProjects).filter((id: string) => {
            const project = projects.find((p: any) => p.$id === id);
            console.log(`[TemplateManager] Checking project ${id}: isLocked=${project?.isLocked}`);
            return !project?.isLocked;
        });

        console.log('[TemplateManager] Unlocked projects to delete:', unlocked);

        if (unlocked.length === 0) {
            setError('All selected templates are locked. Unlock them first.');
            setIsDeleteModalOpen(false);
            return;
        }

        if (unlocked.length < selectedProjects.size) {
            const lockedCount = selectedProjects.size - unlocked.length;
            console.warn(`[TemplateManager] Skipping ${lockedCount} locked template(s)`);
        }

        try {
            console.log('[TemplateManager] Starting deletion of', unlocked.length, 'projects');

            // Delete one by one with better error handling
            const activeConfig = databaseConfigService.getActiveConfig();
            const databaseId = activeConfig?.credentials?.databaseId;

            const deleteResults = await Promise.allSettled(
                unlocked.map(async (id: string) => {
                    console.log('[TemplateManager] Attempting to delete project:', id);
                    try {
                        await dataService.delete('PROJECTS', id, databaseId); // Pass databaseId
                        console.log('[TemplateManager] Successfully deleted:', id);
                        return { id, success: true };
                    } catch (err) {
                        console.error('[TemplateManager] Failed to delete:', id, err);
                        throw err;
                    }
                })
            );

            // Check results
            const successful = deleteResults.filter(r => r.status === 'fulfilled').length;
            const failed = deleteResults.filter(r => r.status === 'rejected').length;

            console.log(`[TemplateManager] Deletion complete: ${successful} successful, ${failed} failed`);

            if (failed > 0) {
                setError(`Deleted ${successful} template(s), but ${failed} failed. Check console for details.`);
            }

            setSelectedProjects(new Set());
            setIsDeleteModalOpen(false);
            await loadProjects();
        } catch (err) {
            console.error('[TemplateManager] Unexpected error during bulk delete:', err);
            setError('Failed to delete templates. Check console for details.');
            setIsDeleteModalOpen(false);
        }
    };

    const handleToggleLock = async (projectId: string, currentStatus: boolean) => {
        try {
            await dataService.update('PROJECTS', projectId, { isLocked: !currentStatus } as any);
            await loadProjects();
        } catch (err: any) {
            console.error('Failed to toggle lock status:', err);

            // Check if error is due to missing attribute
            if (err.message?.includes('Unknown attribute') || err.message?.includes('isLocked')) {
                setError('⚠️ Lock feature requires database update. Please add "isLocked" (boolean) attribute to projects collection in Appwrite Console.');
            } else {
                setError('Failed to update lock status');
            }
        }
    };

    // Filter projects based on search query
    const filteredProjects = projects.filter((project: any) => {
        if (!searchQuery.trim()) return true;
        const query = searchQuery.toLowerCase();
        const name = project.name?.toLowerCase() || '';
        const owner = (project.ownerName || project.ownerId)?.toLowerCase() || '';
        return name.includes(query) || owner.includes(query);
    });

    const handleDelete = async (projectId: string) => {
        // Check if project is locked
        const project = projects.find((p: any) => p.$id === projectId);
        if (project?.isLocked) {
            setError('Locked templates cannot be deleted. Unlock first.');
            return;
        }

        if (deleteConfirm !== projectId) {
            setDeleteConfirm(projectId);
            return;
        }

        try {
            // FIX: Use active DB context for deletion
            const activeConfig = databaseConfigService.getActiveConfig();
            const databaseId = activeConfig?.credentials?.databaseId;

            await dataService.delete('PROJECTS', projectId, databaseId); // Pass databaseId
            await loadProjects();
            setDeleteConfirm(null);
        } catch (err) {
            console.error('Failed to delete project:', err);
            setError('Failed to delete project');
        }
    };

    const handleEdit = async (project: Project & { activeUserCount?: number }) => {
        const editData: TemplateEditData = {
            id: project.$id || project.id,
            name: project.name,
            isLive: project.isLive || false,
            ownerId: project.ownerId || '1',
            ownerName: project.ownerName,
            createdAt: project.createdAt || project.$createdAt || new Date().toISOString(),
            activeUserCount: project.activeUserCount || 0,
            isBlocked: false,
            strikeMessage: ''
        };

        setEditingTemplate(editData);
        setEditName(editData.name);
        setEditIsLive(editData.isLive);
        setEditIsBlocked(editData.isBlocked);
        setStrikeMessage('');
    };

    const handleSaveEdit = async () => {
        if (!editingTemplate) return;

        try {
            // Update project name and live status
            await dataService.update('PROJECTS', editingTemplate.id, {
                name: editName,
                isLive: editIsLive
            } as any);

            // If blocked status changed or strike message, update template owner's settings
            if (editIsBlocked || strikeMessage) {
                try {
                    const ownerSettings = await getUserSettings(editingTemplate.ownerId);
                    await updateUserSettings(editingTemplate.ownerId, {
                        ...ownerSettings,
                        isBlocked: editIsBlocked,
                        blockUntil: editIsBlocked ? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() : undefined
                    });
                } catch (e) {
                    console.warn('Could not update owner settings:', e);
                }
            }

            await loadProjects();
            setEditingTemplate(null);
            setError(null);
        } catch (err) {
            console.error('Failed to save template:', err);
            setError('Failed to save template changes');
        }
    };

    const handleSendStrike = async () => {
        if (!editingTemplate || !strikeMessage.trim()) {
            setError('Please enter a strike message');
            return;
        }

        setSendingStrike(true);
        try {
            // In a real implementation, you would send a notification to the template author
            // For now, we'll add it to a strikes collection or user notifications

            // Option 1: Add to user's settings as a notification
            const ownerSettings = await getUserSettings(editingTemplate.ownerId);
            const notifications = ownerSettings.notifications || [];
            notifications.push({
                type: 'strike',
                templateId: editingTemplate.id,
                templateName: editingTemplate.name,
                message: strikeMessage,
                timestamp: new Date().toISOString(),
                read: false
            });

            await updateUserSettings(editingTemplate.ownerId, {
                ...ownerSettings,
                notifications
            });

            setStrikeMessage('');
            setError(null);
            alert(`Strike sent to template author: ${editingTemplate.ownerName || editingTemplate.ownerId}`);
        } catch (err) {
            console.error('Failed to send strike:', err);
            setError('Failed to send strike notification');
        } finally {
            setSendingStrike(false);
        }
    };

    const [confirmDefaultOpen, setConfirmDefaultOpen] = useState(false);
    const [pendingDefaultId, setPendingDefaultId] = useState<string | null>(null);
    const [pendingDefaultIsUnset, setPendingDefaultIsUnset] = useState(false);

    const handleSetDefaultLauncher = async (projectId: string, currentStatus?: boolean) => {
        // store intent and open custom modal
        setPendingDefaultId(projectId);
        setPendingDefaultIsUnset(!!currentStatus);
        setConfirmDefaultOpen(true);
    };

    const executeDefaultLauncherChange = async () => {
        if (!pendingDefaultId) return;
        try {
            if (pendingDefaultIsUnset) {
                await unsetDefaultLauncher(pendingDefaultId);
            } else {
                await setDefaultLauncher(pendingDefaultId);
            }
            setConfirmDefaultOpen(false);
            setPendingDefaultId(null);
            setPendingDefaultIsUnset(false);
            await loadProjects();
        } catch (err: any) {
            console.error('Default launcher change failed:', err);
            setError(err.message || 'Failed to change default launcher');
            setConfirmDefaultOpen(false);
        }
    };

    const cancelDefaultLauncherChange = () => {
        setConfirmDefaultOpen(false);
        setPendingDefaultId(null);
        setPendingDefaultIsUnset(false);
    };

    if (!isOpen) return null;

    return (
        <div style={styles.overlay}>
            <div style={styles.modal}>
                <div style={styles.header}>
                    <h2 style={styles.title}>📋 Template Manager</h2>
                    <button onClick={onClose} style={styles.closeButton}>✕</button>
                </div>

                <div style={styles.content}>
                    {error && (
                        <div style={styles.errorBanner}>
                            {error}
                        </div>
                    )}

                    {loading ? (
                        <div style={styles.loading}>Loading templates...</div>
                    ) : (
                        <>
                            {/* Search Field */}
                            <div style={styles.searchContainer}>
                                <input
                                    type="text"
                                    placeholder="🔍 Search by name or owner..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    style={styles.searchInput}
                                />
                                {selectedProjects.size > 0 && (
                                    <button
                                        onClick={handleDeleteSelected}
                                        style={styles.deleteSelectedButton}
                                        title={`Delete ${selectedProjects.size} selected template(s)`}
                                    >
                                        🗑️ Delete Selected ({selectedProjects.size})
                                    </button>
                                )}
                            </div>

                            <div style={styles.tableContainer}>
                                <table style={styles.table}>
                                    <thead>
                                        <tr>
                                            <th style={styles.th}>
                                                <input
                                                    type="checkbox"
                                                    checked={selectedProjects.size === filteredProjects.length && filteredProjects.length > 0}
                                                    onChange={handleToggleSelectAll}
                                                    title="Select all"
                                                />
                                            </th>
                                            <th style={styles.th}>🔒</th>
                                            <th style={styles.th}>⭐</th>
                                            <th style={styles.th}>Status</th>
                                            <th style={styles.th}>Name</th>
                                            <th style={styles.th}>Owner</th>
                                            <th style={styles.th}>Active Users</th>
                                            <th style={styles.th}>Created</th>
                                            <th style={styles.th}>Actions</th>
                                            {onProjectSelected && <th style={styles.th}>Load</th>}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredProjects.length === 0 ? (
                                            <tr>
                                                <td colSpan={onProjectSelected ? 10 : 9} style={styles.emptyCell}>
                                                    {searchQuery ? 'No templates match your search' : 'No templates found'}
                                                </td>
                                            </tr>
                                        ) : (
                                            filteredProjects.map((project: any) => (
                                                <tr key={project.$id} style={{
                                                    ...styles.row,
                                                    ...(currentProjectId === project.$id ? {
                                                        backgroundColor: 'rgba(78, 201, 176, 0.1)',
                                                        outline: '1px solid #4ec9b0'
                                                    } : {})
                                                }}>
                                                    <td style={styles.td}>
                                                        <input
                                                            type="checkbox"
                                                            checked={selectedProjects.has(project.$id)}
                                                            onChange={() => handleToggleSelect(project.$id)}
                                                            disabled={project.isLocked}
                                                            title={project.isLocked ? 'Locked templates cannot be selected' : ''}
                                                        />
                                                    </td>
                                                    <td style={styles.td}>
                                                        <button
                                                            onClick={() => handleToggleLock(project.$id, project.isLocked || false)}
                                                            style={{
                                                                ...styles.lockButton,
                                                                backgroundColor: 'transparent',
                                                                border: 'none',
                                                                fontSize: '20px',
                                                                cursor: 'pointer',
                                                                padding: '4px'
                                                            }}
                                                            title={project.isLocked ? 'Unlock template (allow deletion)' : 'Lock template (prevent deletion)'}
                                                        >
                                                            {project.isLocked ? '🔒' : '🔓'}
                                                        </button>
                                                    </td>
                                                    <td style={styles.td}>
                                                        {project.isDefaultLauncher && (
                                                            <span
                                                                style={styles.defaultBadge}
                                                                title="Default launcher for new users"
                                                            >
                                                                ⭐
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td style={styles.td}>
                                                        <button
                                                            onClick={() => handleToggleLive(project.$id, project.isLive, project.ownerId, (project as any).assetId)}
                                                            style={{
                                                                ...styles.statusButton,
                                                                backgroundColor: project.isLive ? '#4caf50' : '#666'
                                                            }}
                                                            title={project.isLive ? 'Click to set Draft' : 'Click to set Live'}
                                                        >
                                                            {project.isLive ? '🟢 Live' : '⚫ Draft'}
                                                        </button>
                                                    </td>
                                                    <td style={styles.td}>{project.name}</td>
                                                    <td style={styles.td}>
                                                        {project.ownerName || project.ownerId}
                                                    </td>
                                                    <td style={styles.td}>
                                                        <span style={styles.badge}>
                                                            {project.activeUserCount || 0}
                                                        </span>
                                                    </td>
                                                    <td style={styles.td}>
                                                        {new Date(project.createdAt || project.$createdAt).toLocaleString()}
                                                    </td>
                                                    <td style={styles.td}>
                                                        <div style={styles.actionButtons}>
                                                            {project.isLive && (
                                                                <button
                                                                    onClick={() => handleSetDefaultLauncher(project.$id, project.isDefaultLauncher)}
                                                                    style={{
                                                                        ...styles.defaultButton,
                                                                        backgroundColor: project.isDefaultLauncher ? '#ff9800' : '#555',
                                                                        fontWeight: project.isDefaultLauncher ? 'bold' : 'normal'
                                                                    }}
                                                                    title={project.isDefaultLauncher ? 'Remove as default launcher' : 'Set as default launcher for new users'}
                                                                >
                                                                    {project.isDefaultLauncher ? '⭐ Default' : '☆'}
                                                                </button>
                                                            )}
                                                            <button
                                                                onClick={() => handleEdit(project)}
                                                                style={styles.editButton}
                                                                title="Edit template"
                                                            >
                                                                ✏️
                                                            </button>
                                                            <button
                                                                onClick={() => handleDelete(project.$id)}
                                                                disabled={project.isLocked}
                                                                style={{
                                                                    ...styles.deleteButton,
                                                                    backgroundColor: project.isLocked
                                                                        ? '#444'
                                                                        : (deleteConfirm === project.$id ? '#f44336' : '#666'),
                                                                    cursor: project.isLocked ? 'not-allowed' : 'pointer',
                                                                    opacity: project.isLocked ? 0.5 : 1
                                                                }}
                                                                title={project.isLocked
                                                                    ? 'Locked templates cannot be deleted'
                                                                    : (deleteConfirm === project.$id ? 'Click again to confirm' : 'Delete template')}
                                                            >
                                                                {deleteConfirm === project.$id ? '⚠️ Confirm' : '🗑️'}
                                                            </button>
                                                        </div>
                                                    </td>
                                                    {onProjectSelected && (
                                                        <td style={styles.td}>
                                                            <button
                                                                onClick={() => {
                                                                    onProjectSelected(project.$id, project.name);
                                                                    onClose();
                                                                }}
                                                                style={{
                                                                    ...styles.loadButton,
                                                                    backgroundColor: '#4ec9b0',
                                                                    color: '#1e1e1e',
                                                                    fontWeight: 'bold',
                                                                    padding: '8px 16px',
                                                                    borderRadius: '4px',
                                                                    border: 'none',
                                                                    cursor: 'pointer'
                                                                }}
                                                                title={`Load template "${project.name}"`}
                                                            >
                                                                📂 Load
                                                            </button>
                                                        </td>
                                                    )}
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}
                </div>

                <div style={styles.footer}>
                    <button onClick={loadProjects} style={styles.refreshButton}>
                        🔄 Refresh
                    </button>
                    <button onClick={onClose} style={styles.closeFooterButton}>
                        Close
                    </button>
                </div>
            </div>

            {/* Edit Dialog */}
            {editingTemplate && (
                <div style={styles.editOverlay}>
                    <div style={styles.editModal}>
                        <div style={styles.editHeader}>
                            <h3 style={styles.editTitle}>✏️ Edit Template</h3>
                            <button onClick={() => setEditingTemplate(null)} style={styles.closeButton}>✕</button>
                        </div>

                        <div style={styles.editContent}>
                            <div style={styles.formGroup}>
                                <label style={styles.label}>Template Name</label>
                                <input
                                    type="text"
                                    value={editName}
                                    onChange={(e) => setEditName(e.target.value)}
                                    style={styles.input}
                                />
                            </div>

                            <div style={styles.formGroup}>
                                <label style={styles.checkboxLabel}>
                                    <input
                                        type="checkbox"
                                        checked={editIsLive}
                                        onChange={(e) => setEditIsLive(e.target.checked)}
                                        style={styles.checkbox}
                                    />
                                    <span style={styles.checkboxText}>
                                        {editIsLive ? '🟢 Live (visible to users)' : '⚫ Draft (hidden)'}
                                    </span>
                                </label>
                            </div>

                            <div style={styles.statsSection}>
                                <div style={styles.statItem}>
                                    <span style={styles.statLabel}>Owner:</span>
                                    <span style={styles.statValue}>
                                        {editingTemplate.ownerName || editingTemplate.ownerId}
                                    </span>
                                </div>
                                <div style={styles.statItem}>
                                    <span style={styles.statLabel}>Active Users:</span>
                                    <span style={{ ...styles.statValue, ...styles.badge }}>
                                        {editingTemplate.activeUserCount}
                                    </span>
                                </div>
                                <div style={styles.statItem}>
                                    <span style={styles.statLabel}>Created:</span>
                                    <span style={styles.statValue}>
                                        {new Date(editingTemplate.createdAt).toLocaleString()}
                                    </span>
                                </div>
                            </div>

                            <div style={styles.divider} />

                            <div style={styles.formGroup}>
                                <label style={styles.checkboxLabel}>
                                    <input
                                        type="checkbox"
                                        checked={editIsBlocked}
                                        onChange={(e) => setEditIsBlocked(e.target.checked)}
                                        style={styles.checkbox}
                                    />
                                    <span style={styles.checkboxText}>
                                        🚫 Block Template Author (7 days)
                                    </span>
                                </label>
                            </div>

                            <div style={styles.formGroup}>
                                <label style={styles.label}>Strike Message (Notification to Author)</label>
                                <textarea
                                    value={strikeMessage}
                                    onChange={(e) => setStrikeMessage(e.target.value)}
                                    placeholder="Enter message to notify template author about required changes..."
                                    style={styles.textarea}
                                    rows={4}
                                />
                                <button
                                    onClick={handleSendStrike}
                                    disabled={!strikeMessage.trim() || sendingStrike}
                                    style={{
                                        ...styles.strikeButton,
                                        opacity: !strikeMessage.trim() || sendingStrike ? 0.5 : 1,
                                        cursor: !strikeMessage.trim() || sendingStrike ? 'not-allowed' : 'pointer'
                                    }}
                                >
                                    {sendingStrike ? '⏳ Sending...' : '⚠️ Send Strike'}
                                </button>
                            </div>
                        </div>

                        <div style={styles.editFooter}>
                            <button onClick={() => setEditingTemplate(null)} style={styles.cancelButton}>
                                Cancel
                            </button>
                            <button onClick={handleSaveEdit} style={styles.saveButton}>
                                💾 Save Changes
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Confirm Live Conflict Modal */}
            {confirmLiveOpen && pendingLiveChange && (
                <div style={styles.confirmOverlay}>
                    <div style={styles.confirmModal}>
                        <h3 style={styles.confirmTitle}>⚠️ Live-Konflikt</h3>
                        <p style={styles.confirmMessage}>
                            Für Asset <strong>{pendingLiveChange.assetId}</strong> existiert bereits ein Live-Template dieses Owners.<br />
                            Durch Aktivierung werden andere Live-Templates für dieses Asset deaktiviert.
                        </p>
                        <div style={styles.confirmActions}>
                            <button onClick={cancelLiveChange} style={styles.confirmSecondary}>Abbrechen</button>
                            <button onClick={confirmLiveChange} style={styles.confirmPrimary}>Live setzen & andere deaktivieren</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Confirm Default Launcher Modal */}
            {confirmDefaultOpen && pendingDefaultId && (
                <div style={styles.confirmOverlay}>
                    <div style={styles.confirmModal}>
                        <h3 style={styles.confirmTitle}>{pendingDefaultIsUnset ? '⭐ Default entfernen' : '⭐ Als Default setzen'}</h3>
                        <p style={styles.confirmMessage}>
                            {pendingDefaultIsUnset
                                ? 'Dieses Template ist aktuell der Standard-Launcher. Möchtest du den Status entfernen?'
                                : 'Dieses Template wird als neuer Standard-Launcher für neue Benutzer gesetzt. Der bisherige Default wird ersetzt.'}
                        </p>
                        <div style={styles.confirmActions}>
                            <button onClick={cancelDefaultLauncherChange} style={styles.confirmSecondary}>Abbrechen</button>
                            <button onClick={executeDefaultLauncherChange} style={styles.confirmPrimary}>{pendingDefaultIsUnset ? 'Default entfernen' : 'Als Default setzen'}</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Selected Confirmation Modal */}
            {isDeleteModalOpen && (
                <div style={styles.confirmOverlay}>
                    <div style={styles.confirmModal}>
                        <h3 style={styles.confirmTitle}>🗑️ Templates löschen</h3>
                        <p style={styles.confirmMessage}>
                            Möchtest du wirklich <strong>{selectedProjects.size} Template(s)</strong> löschen?<br />
                            Diese Aktion kann nicht rückgängig gemacht werden.
                        </p>
                        <div style={styles.confirmActions}>
                            <button
                                onClick={() => {
                                    console.log('[TemplateManager] Cancel button clicked');
                                    setIsDeleteModalOpen(false);
                                }}
                                style={styles.confirmSecondary}
                            >
                                Abbrechen
                            </button>
                            <button
                                onClick={(e) => {
                                    console.log('[TemplateManager] Delete confirmation button clicked');
                                    e.preventDefault();
                                    e.stopPropagation();
                                    confirmDeleteSelected();
                                }}
                                style={{ ...styles.confirmPrimary, backgroundColor: '#f44336' }}
                            >
                                Löschen
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

const styles: Record<string, React.CSSProperties> = {
    overlay: {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10000,
        padding: '20px'
    },
    modal: {
        backgroundColor: '#1e1e1e',
        borderRadius: '8px',
        width: '90%',
        maxWidth: '1200px',
        maxHeight: '90vh',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.6)',
        border: '1px solid #444'
    },
    header: {
        padding: '20px 24px',
        borderBottom: '1px solid #444',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#2a2a2a'
    },
    title: {
        margin: 0,
        fontSize: '20px',
        fontWeight: 600,
        color: '#e0e0e0'
    },
    closeButton: {
        background: 'transparent',
        border: 'none',
        color: '#aaa',
        fontSize: '24px',
        cursor: 'pointer',
        padding: '0',
        width: '32px',
        height: '32px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: '4px',
        transition: 'all 0.2s'
    },
    content: {
        flex: 1,
        overflow: 'auto',
        padding: '24px'
    },
    errorBanner: {
        backgroundColor: '#f443364d',
        color: '#f44336',
        padding: '12px 16px',
        borderRadius: '4px',
        marginBottom: '16px',
        border: '1px solid #f44336'
    },
    loading: {
        textAlign: 'center',
        padding: '60px 20px',
        color: '#aaa',
        fontSize: '16px'
    },
    searchContainer: {
        display: 'flex',
        gap: '12px',
        marginBottom: '16px',
        alignItems: 'center'
    },
    searchInput: {
        flex: 1,
        padding: '10px 16px',
        backgroundColor: '#2a2a2a',
        border: '1px solid #444',
        borderRadius: '4px',
        color: '#e0e0e0',
        fontSize: '14px',
        outline: 'none',
        transition: 'border-color 0.2s'
    },
    deleteSelectedButton: {
        padding: '10px 20px',
        backgroundColor: '#f44336',
        color: '#fff',
        border: 'none',
        borderRadius: '4px',
        cursor: 'pointer',
        fontSize: '14px',
        fontWeight: 600,
        transition: 'all 0.2s',
        whiteSpace: 'nowrap'
    },
    tableContainer: {
        overflowX: 'auto'
    },
    table: {
        width: '100%',
        borderCollapse: 'collapse'
    },
    th: {
        padding: '12px 16px',
        textAlign: 'left',
        borderBottom: '2px solid #444',
        color: '#aaa',
        fontSize: '13px',
        fontWeight: 600,
        textTransform: 'uppercase',
        letterSpacing: '0.5px'
    },
    td: {
        padding: '12px 16px',
        borderBottom: '1px solid #333',
        color: '#e0e0e0',
        fontSize: '14px'
    },
    row: {
        transition: 'background-color 0.2s'
    },
    emptyCell: {
        textAlign: 'center',
        padding: '60px 20px',
        color: '#888',
        fontSize: '14px'
    },
    statusButton: {
        padding: '6px 12px',
        border: 'none',
        borderRadius: '4px',
        cursor: 'pointer',
        fontSize: '12px',
        fontWeight: 600,
        color: '#fff',
        transition: 'all 0.2s'
    },
    badge: {
        backgroundColor: '#3b6b94',
        color: '#fff',
        padding: '4px 10px',
        borderRadius: '12px',
        fontSize: '12px',
        fontWeight: 600,
        display: 'inline-block'
    },
    actionButtons: {
        display: 'flex',
        gap: '8px'
    },
    lockButton: {
        backgroundColor: 'transparent',
        border: 'none',
        fontSize: '20px',
        cursor: 'pointer',
        padding: '4px',
        transition: 'transform 0.2s'
    },
    editButton: {
        padding: '6px 12px',
        border: 'none',
        borderRadius: '4px',
        backgroundColor: '#3b6b94',
        color: '#fff',
        cursor: 'pointer',
        fontSize: '14px',
        transition: 'all 0.2s'
    },
    deleteButton: {
        padding: '6px 12px',
        border: 'none',
        borderRadius: '4px',
        color: '#fff',
        cursor: 'pointer',
        fontSize: '14px',
        transition: 'all 0.2s'
    },
    defaultButton: {
        padding: '6px 12px',
        border: 'none',
        borderRadius: '4px',
        color: '#fff',
        cursor: 'pointer',
        fontSize: '14px',
        transition: 'all 0.2s',
        minWidth: '80px'
    },
    defaultBadge: {
        fontSize: '20px',
        display: 'inline-block',
        filter: 'drop-shadow(0 0 3px rgba(255, 215, 0, 0.6))'
    },
    footer: {
        padding: '16px 24px',
        borderTop: '1px solid #444',
        display: 'flex',
        justifyContent: 'space-between',
        gap: '12px',
        backgroundColor: '#2a2a2a'
    },
    refreshButton: {
        padding: '10px 20px',
        border: 'none',
        borderRadius: '4px',
        backgroundColor: '#3b6b94',
        color: '#fff',
        cursor: 'pointer',
        fontSize: '14px',
        fontWeight: 500,
        transition: 'all 0.2s'
    },
    closeFooterButton: {
        padding: '10px 20px',
        border: '1px solid #666',
        borderRadius: '4px',
        backgroundColor: 'transparent',
        color: '#e0e0e0',
        cursor: 'pointer',
        fontSize: '14px',
        fontWeight: 500,
        transition: 'all 0.2s'
    },
    // Edit Dialog Styles
    editOverlay: {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.85)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10001,
        padding: '20px'
    },
    editModal: {
        backgroundColor: '#1e1e1e',
        borderRadius: '8px',
        width: '90%',
        maxWidth: '600px',
        maxHeight: '90vh',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 12px 40px rgba(0, 0, 0, 0.8)',
        border: '1px solid #555'
    },
    editHeader: {
        padding: '20px 24px',
        borderBottom: '1px solid #444',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#2a2a2a'
    },
    editTitle: {
        margin: 0,
        fontSize: '18px',
        fontWeight: 600,
        color: '#e0e0e0'
    },
    editContent: {
        flex: 1,
        overflow: 'auto',
        padding: '24px'
    },
    formGroup: {
        marginBottom: '20px'
    },
    label: {
        display: 'block',
        marginBottom: '8px',
        color: '#aaa',
        fontSize: '13px',
        fontWeight: 500,
        textTransform: 'uppercase',
        letterSpacing: '0.5px'
    },
    input: {
        width: '100%',
        padding: '10px 12px',
        backgroundColor: '#2a2a2a',
        border: '1px solid #444',
        borderRadius: '4px',
        color: '#e0e0e0',
        fontSize: '14px',
        outline: 'none',
        transition: 'border-color 0.2s',
        boxSizing: 'border-box'
    },
    textarea: {
        width: '100%',
        padding: '10px 12px',
        backgroundColor: '#2a2a2a',
        border: '1px solid #444',
        borderRadius: '4px',
        color: '#e0e0e0',
        fontSize: '14px',
        outline: 'none',
        transition: 'border-color 0.2s',
        fontFamily: 'inherit',
        resize: 'vertical',
        boxSizing: 'border-box',
        marginBottom: '12px'
    },
    checkboxLabel: {
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        cursor: 'pointer',
        padding: '10px',
        backgroundColor: '#2a2a2a',
        borderRadius: '4px',
        border: '1px solid #444',
        transition: 'background-color 0.2s'
    },
    checkbox: {
        width: '18px',
        height: '18px',
        cursor: 'pointer',
        accentColor: '#3b6b94'
    },
    checkboxText: {
        color: '#e0e0e0',
        fontSize: '14px',
        fontWeight: 500
    },
    statsSection: {
        backgroundColor: '#2a2a2a',
        padding: '16px',
        borderRadius: '6px',
        border: '1px solid #444',
        marginBottom: '20px'
    },
    statItem: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '8px 0',
        borderBottom: '1px solid #333'
    },
    statLabel: {
        color: '#aaa',
        fontSize: '13px',
        fontWeight: 500
    },
    statValue: {
        color: '#e0e0e0',
        fontSize: '14px',
        fontWeight: 500
    },
    divider: {
        height: '1px',
        backgroundColor: '#444',
        margin: '24px 0'
    },
    strikeButton: {
        padding: '10px 20px',
        border: 'none',
        borderRadius: '4px',
        backgroundColor: '#ff9800',
        color: '#fff',
        cursor: 'pointer',
        fontSize: '14px',
        fontWeight: 600,
        transition: 'all 0.2s',
        width: '100%'
    },
    editFooter: {
        padding: '16px 24px',
        borderTop: '1px solid #444',
        display: 'flex',
        justifyContent: 'flex-end',
        gap: '12px',
        backgroundColor: '#2a2a2a'
    },
    cancelButton: {
        padding: '10px 20px',
        border: '1px solid #666',
        borderRadius: '4px',
        backgroundColor: 'transparent',
        color: '#e0e0e0',
        cursor: 'pointer',
        fontSize: '14px',
        fontWeight: 500,
        transition: 'all 0.2s'
    },
    saveButton: {
        padding: '10px 20px',
        border: 'none',
        borderRadius: '4px',
        backgroundColor: '#4caf50',
        color: '#fff',
        cursor: 'pointer',
        fontSize: '14px',
        fontWeight: 600,
        transition: 'all 0.2s'
    },
    // Confirm Modal Styles
    confirmOverlay: {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.75)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 11000,
        padding: '16px'
    },
    confirmModal: {
        backgroundColor: '#242424',
        border: '1px solid #555',
        borderRadius: '8px',
        width: '100%',
        maxWidth: '520px',
        padding: '24px',
        boxShadow: '0 10px 32px rgba(0,0,0,0.65)'
    },
    confirmTitle: {
        margin: '0 0 12px',
        fontSize: '18px',
        fontWeight: 600,
        color: '#ff9800'
    },
    confirmMessage: {
        margin: '0 0 20px',
        color: '#ddd',
        lineHeight: 1.5,
        fontSize: '14px'
    },
    confirmActions: {
        display: 'flex',
        justifyContent: 'flex-end',
        gap: '12px'
    },
    confirmSecondary: {
        padding: '10px 16px',
        border: '1px solid #666',
        background: 'transparent',
        color: '#ccc',
        borderRadius: '4px',
        cursor: 'pointer',
        fontSize: '14px',
        fontWeight: 500
    },
    confirmPrimary: {
        padding: '10px 16px',
        border: 'none',
        background: '#4caf50',
        color: '#fff',
        borderRadius: '4px',
        cursor: 'pointer',
        fontSize: '14px',
        fontWeight: 600
    }
};

export default TemplateManager;

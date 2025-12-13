/**
 * ProjectDashboard
 * DATAFLOW DEBUG: ui-project-dashboard
 * 
 * DEBUG-PFLICHT-BLOCK
 * SuperAdmin/User Dialog zum Verwalten von Projekten (Create, Load, Delete)
 */
declare global {
    interface Window {
        __DEBUG_UI_PROJECT_DASHBOARD__?: boolean;
        __TRIGGER_UI_PROJECT_DASHBOARD__?: boolean;
    }
}
const DEBUG = () => window.__DEBUG_UI_PROJECT_DASHBOARD__ ?? false;

import React, { useState, useEffect } from 'react';
import { DataflowServiceRegistry } from '../admin/dataflow-debugging/DataflowServiceRegistry';
import { ProjectManager } from '../../project/ProjectManager';

/**
 * EXECUTION FLOW:
 * 
 *   [User: Opens App]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Step 1: Show Dashboard  │ → Display existing projects
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Step 2: New Project     │ → Show creation form
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Step 3: Save Project    │ → ProjectManager.saveProject()
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Load Project into App   │
 *   └─────────────────────────┘
 */

interface ProjectDashboardProps {
    isOpen: boolean;
    onClose: () => void;
    onProjectSelected: (projectId: string, projectName: string) => void;
}

interface Project {
    id: string;
    name: string;
    createdAt: string;
    updatedAt: string;
}

export const ProjectDashboard: React.FC<ProjectDashboardProps> = ({ isOpen, onClose, onProjectSelected }) => {
    const [projects, setProjects] = useState<Project[]>([]);
    const [isCreating, setIsCreating] = useState(false);
    const [newProjectName, setNewProjectName] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    // Dataflow Debug Registration (MODULE-LEVEL)
    useEffect(() => {
        DataflowServiceRegistry.registerTriggerCallback('ui-project-dashboard', () => {
            console.log('[ProjectDashboard] 🎯 TRIGGERED - State:', {
                isOpen,
                projectsCount: projects.length,
                isCreating,
                newProjectName
            });
        });
    }, [isOpen, projects, isCreating, newProjectName]);

    // Load existing projects on mount
    useEffect(() => {
        if (isOpen) {
            loadProjects();
        }
    }, [isOpen]);

    const loadProjects = async () => {
        if (DEBUG()) console.log('[ProjectDashboard] Loading projects...');
        setLoading(true);
        setError(null);

        try {
            const projects = await ProjectManager.getInstance().getProjects();
            const mappedProjects = projects.map(proj => ({
                id: proj.id,
                name: proj.name,
                createdAt: proj.createdAt,
                updatedAt: proj.updatedAt
            }));
            setProjects(mappedProjects);

            if (DEBUG()) {
                console.log('[ProjectDashboard] Loaded projects:', mappedProjects.length);
            }
        } catch (err) {
            console.error('[ProjectDashboard] Error loading projects:', err);
            setError('Failed to load projects. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleCreateProject = async () => {
        if (!newProjectName.trim()) {
            setError('Project name cannot be empty.');
            return;
        }

        if (DEBUG()) {
            console.log('[ProjectDashboard] Creating project:', newProjectName);
        }

        setLoading(true);
        setError(null);

        try {
            const projectId = await ProjectManager.getInstance().saveProject(
                null,  // currentProjectId = null (new project)
                [],    // uiLayout
                newProjectName,
                false, // isLive
                {},    // windowDesigns
                'default', // activeLayoutKey
                {}     // options
            );

            if (!projectId) {
                throw new Error('Failed to create project - no ID returned');
            }

            // Refresh project list from database
            await loadProjects();

            setIsCreating(false);
            setNewProjectName('');

            if (DEBUG()) {
                console.log('[ProjectDashboard] Project created:', projectId);
            }

            // Auto-select new project
            handleSelectProject(projectId, newProjectName);
        } catch (err) {
            console.error('[ProjectDashboard] Error creating project:', err);
            setError('Failed to create project. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleSelectProject = (projectId: string, projectName: string) => {
        if (DEBUG()) {
            console.log('[ProjectDashboard] Project selected:', projectId, projectName);
        }

        onProjectSelected(projectId, projectName);
        onClose();
    };

    const handleCancel = () => {
        setIsCreating(false);
        setNewProjectName('');
        setError(null);
    };

    if (!isOpen) return null;

    return (
        <div className="dialog-overlay" onClick={onClose}>
            <div className="project-dashboard-dialog" onClick={(e) => e.stopPropagation()}>
                {/* HEADER */}
                <div className="dialog-header">
                    <h2>📁 Project Dashboard</h2>
                    <button className="close-button" onClick={onClose}>✕</button>
                </div>

                {/* CONTENT */}
                <div className="dialog-content">
                    {!isCreating ? (
                        <>
                            {/* PROJECT LIST */}
                            <div style={{ marginBottom: '20px' }}>
                                <div style={{ 
                                    display: 'flex', 
                                    justifyContent: 'space-between', 
                                    alignItems: 'center',
                                    marginBottom: '16px'
                                }}>
                                    <h3 style={{ margin: 0, color: '#cccccc', fontSize: '16px' }}>
                                        Your Projects
                                    </h3>
                                    <button 
                                        className="button primary"
                                        onClick={() => setIsCreating(true)}
                                        disabled={loading}
                                    >
                                        ➕ New Project
                                    </button>
                                </div>

                                {loading ? (
                                    <div style={{ textAlign: 'center', padding: '40px', color: '#999' }}>
                                        Loading projects...
                                    </div>
                                ) : projects.length === 0 ? (
                                    <div style={{ textAlign: 'center', padding: '40px', color: '#999' }}>
                                        No projects yet. Create your first project!
                                    </div>
                                ) : (
                                    <div style={{ 
                                        display: 'grid', 
                                        gap: '12px',
                                        maxHeight: '400px',
                                        overflowY: 'auto'
                                    }}>
                                        {projects.map((project) => (
                                            <div
                                                key={project.id}
                                                style={{
                                                    backgroundColor: '#1e1e1e',
                                                    border: '1px solid #3e3e42',
                                                    borderRadius: '8px',
                                                    padding: '16px',
                                                    cursor: 'pointer',
                                                    transition: 'all 0.2s'
                                                }}
                                                className="project-card"
                                                onClick={() => handleSelectProject(project.id, project.name)}
                                            >
                                                <div style={{ 
                                                    display: 'flex', 
                                                    justifyContent: 'space-between',
                                                    alignItems: 'center'
                                                }}>
                                                    <div>
                                                        <h4 style={{ 
                                                            margin: '0 0 8px 0', 
                                                            color: '#4ec9b0',
                                                            fontSize: '15px'
                                                        }}>
                                                            {project.name}
                                                        </h4>
                                                        <div style={{ fontSize: '12px', color: '#999' }}>
                                                            Updated: {new Date(project.updatedAt).toLocaleString('de-DE')}
                                                        </div>
                                                    </div>
                                                    <div style={{ fontSize: '24px', opacity: 0.5 }}>
                                                        →
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </>
                    ) : (
                        <>
                            {/* CREATE PROJECT FORM */}
                            <div>
                                <h3 style={{ margin: '0 0 16px 0', color: '#cccccc', fontSize: '16px' }}>
                                    Create New Project
                                </h3>

                                <div style={{ marginBottom: '16px' }}>
                                    <label style={{
                                        display: 'block',
                                        marginBottom: '8px',
                                        color: '#cccccc',
                                        fontSize: '14px'
                                    }}>
                                        Project Name *
                                    </label>
                                    <input
                                        type="text"
                                        value={newProjectName}
                                        onChange={(e) => setNewProjectName(e.target.value)}
                                        placeholder="e.g., My Game Project"
                                        autoFocus
                                        onKeyDown={(e) => e.key === 'Enter' && handleCreateProject()}
                                        style={{
                                            width: '100%',
                                            padding: '10px 12px',
                                            backgroundColor: '#1e1e1e',
                                            border: '1px solid #3e3e42',
                                            borderRadius: '6px',
                                            color: '#cccccc',
                                            fontSize: '14px',
                                            boxSizing: 'border-box'
                                        }}
                                    />
                                </div>

                                <div style={{ 
                                    display: 'flex', 
                                    gap: '12px', 
                                    justifyContent: 'flex-end',
                                    marginTop: '24px'
                                }}>
                                    <button 
                                        className="button secondary"
                                        onClick={handleCancel}
                                        disabled={loading}
                                    >
                                        Cancel
                                    </button>
                                    <button 
                                        className="button primary"
                                        onClick={handleCreateProject}
                                        disabled={loading || !newProjectName.trim()}
                                    >
                                        {loading ? 'Creating...' : 'Create Project'}
                                    </button>
                                </div>
                            </div>
                        </>
                    )}

                    {/* ERROR MESSAGE */}
                    {error && (
                        <div style={{
                            backgroundColor: '#5a1d1d',
                            border: '1px solid #be1100',
                            borderRadius: '6px',
                            padding: '12px',
                            marginTop: '16px',
                            color: '#f48771',
                            fontSize: '14px'
                        }}>
                            ⚠️ {error}
                        </div>
                    )}
                </div>

                {/* CSS-in-JS Styles */}
                <style>{`
                    /* ===== MODAL OVERLAY (CENTERING) ===== */
                    .dialog-overlay {
                        position: fixed;
                        top: 0;
                        left: 0;
                        right: 0;
                        bottom: 0;
                        background: rgba(0, 0, 0, 0.8);
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        z-index: 9999;
                        backdrop-filter: blur(4px);
                        animation: fadeIn 0.2s ease-out;
                    }

                    @keyframes fadeIn {
                        from { opacity: 0; }
                        to { opacity: 1; }
                    }

                    .project-dashboard-dialog {
                        background: #252526;
                        border: 1px solid #3e3e42;
                        border-radius: 12px;
                        width: 90%;
                        max-width: 600px;
                        max-height: 85vh;
                        display: flex;
                        flex-direction: column;
                        box-shadow: 0 8px 32px rgba(0,0,0,0.6);
                        color: #e0e0e0;
                        animation: slideUp 0.3s ease-out;
                    }

                    @keyframes slideUp {
                        from { transform: translateY(20px); opacity: 0; }
                        to { transform: translateY(0); opacity: 1; }
                    }

                    .project-card:hover {
                        border-color: #4ec9b0;
                        background-color: #252526;
                        transform: translateY(-2px);
                        box-shadow: 0 4px 12px rgba(78, 201, 176, 0.2);
                    }

                    .dialog-header {
                        display: flex;
                        justify-content: space-between;
                        align-items: center;
                        padding: 20px 24px;
                        border-bottom: 1px solid #3e3e42;
                    }

                    .dialog-header h2 {
                        margin: 0;
                        font-size: 20px;
                        font-weight: 600;
                        color: #eee;
                    }

                    .close-button {
                        background: transparent;
                        border: none;
                        color: #d8d7d7ff;
                        font-size: 24px;
                        cursor: pointer;
                        padding: '0';
                        min-width: 32px;
                        min-height: 32px;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        border-radius: 4px;
                        transition: all 0.2s;
                    }

                    .close-button:hover {
                        background: #b71c1c;
                        transform: scale(1.05);
                    }

                    .dialog-content {
                        padding: 24px;
                        overflow-y: auto;
                        flex: 1;
                    }

                    .button {
                        padding: 10px 20px;
                        border: none;
                        border-radius: 6px;
                        font-size: 14px;
                        font-weight: 600;
                        cursor: pointer;
                        transition: all 0.2s;
                    }

                    .button:disabled {
                        opacity: 0.5;
                        cursor: not-allowed;
                    }

                    .button.primary {
                        background: #4ec9b0;
                        color: #1e1e1e;
                    }

                    .button.primary:hover:not(:disabled) {
                        background: #5fd9c0;
                    }

                    .button.secondary {
                        background: #3e3e42;
                        color: #e0e0e0;
                    }

                    .button.secondary:hover:not(:disabled) {
                        background: #4e4e52;
                    }
                `}</style>
            </div>
        </div>
    );
};

import React, { useState, useEffect } from 'react';
import { dataService, Query } from '../data/dataService';
import { ProjectData } from '../project/IProject';
import Modal from './Modal';
import { useSafeAuth } from '../auth/AuthContext';

interface ProjectLoadModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSelectProject: (project: ProjectData) => void;
}

const ProjectLoadModal: React.FC<ProjectLoadModalProps> = ({ isOpen, onClose, onSelectProject }) => {
    const [projects, setProjects] = useState<ProjectData[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const auth = useSafeAuth();
    const user = auth?.user ?? null;

    const fetchProjects = async () => {
        setIsLoading(true);
        setError(null);
        try {
            // CRITICAL: Filter projects by owner for non-superadmins
            let items: ProjectData[];
            const isSuperAdmin = user?.labels?.includes('superadmin');
            
            if (isSuperAdmin) {
                // Superadmin sees all projects
                items = await dataService.getAll<ProjectData>('PROJECTS');
                console.log('[ProjectLoadModal] Superadmin: Loaded all projects', items.length);
            } else {
                // Template-Admin/Moderator: Only own projects
                const ownerId = user?.$id || '1';
                items = await dataService.find<ProjectData>('PROJECTS', [Query.equal('ownerId', ownerId)] as any);
                console.log('[ProjectLoadModal] User', ownerId, ': Loaded own projects', items.length);
            }
            
            setProjects(items || []);
        } catch (e: any) {
            console.error('[ProjectLoadModal] Failed to load templates:', e);
            setError('Failed to load templates from Appwrite.');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (isOpen) {
            fetchProjects();
        }
    }, [isOpen, user]);

    const handleSelect = (project: ProjectData) => {
        onSelectProject(project);
        onClose();
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Load Template">
            {isLoading && <p>Loading templates from Appwrite...</p>}
            {error && (
                <div>
                    <p style={{ color: '#ff8080' }}>{error}</p>
                    <button
                        onClick={() => {
                            // retry fetch
                            fetchProjects();
                        }}
                        style={{
                            backgroundColor: '#555',
                            color: '#eee',
                            border: '1px solid #666',
                            padding: '0.5rem 0.75rem',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '0.85rem',
                        }}
                    >
                        Retry
                    </button>
                </div>
            )}
            {!isLoading && !error && (
                <ul id="load-template-list" style={styles.list}>
                    {projects.length === 0 ? (
                        <p style={styles.noProjects}>No saved templates found in Appwrite.</p>
                    ) : (
                        projects.map(project => {
                            // Robustly derive a display name for legacy/new documents
                            const displayName =
                                project?.metadata?.projectName ||
                                // potential legacy/top-level fields
                                (project as any)?.projectName ||
                                (project as any)?.name ||
                                (project as any)?.title ||
                                (project as any)?.metadata?.name ||
                                (project as any)?.metadata?.title ||
                                'Untitled Template';

                            const version = project?.metadata?.version || '1.0.0';

                            return (
                                <li key={project.id} style={styles.listItem} onClick={() => handleSelect(project)}>
                                    <span style={styles.projectName}>{displayName}</span>
                                    <small style={styles.version}>v{version}</small>
                                </li>
                            );
                        })
                    )}
                </ul>
            )}
        </Modal>
    );
};

const styles: { [key: string]: React.CSSProperties } = {
    list: {
        listStyle: 'none',
        padding: 0,
        margin: 0,
        maxHeight: '400px',
        overflowY: 'auto',
    },
    listItem: {
        padding: '1rem',
        borderBottom: '1px solid #444',
        cursor: 'pointer',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        transition: 'background-color 0.2s',
    },
    noProjects: {
        padding: '1rem',
        textAlign: 'center',
        color: '#888',
    },
    projectName: {
        color: '#eee',
        fontWeight: 'bold',
    },
    version: {
        color: '#999',
        fontStyle: 'italic',
    },
};

export default ProjectLoadModal;

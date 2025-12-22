import React, { useState, useEffect } from 'react';
import Modal from '../Modal';
import { AssetManifest } from '../../services/AssetManagerService';

interface ProjectSetupModalProps {
    isOpen: boolean;
    asset: AssetManifest | null;
    onClose: () => void;
    onConfirm: (projectName: string) => void;
}

const ProjectSetupModal: React.FC<ProjectSetupModalProps> = ({ isOpen, asset, onClose, onConfirm }) => {
    const [projectName, setProjectName] = useState('');

    useEffect(() => {
        if (isOpen && asset) {
            setProjectName(`New ${asset.name} Project`);
        }
    }, [isOpen, asset]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onConfirm(projectName);
        onClose();
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Setup New Project">
            <form onSubmit={handleSubmit}>
                <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', color: '#ccc' }}>
                        Selected Template
                    </label>
                    <div style={{
                        padding: '0.5rem',
                        backgroundColor: '#333',
                        borderRadius: '4px',
                        color: '#fff',
                        marginBottom: '1rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem'
                    }}>
                        <span>📦</span>
                        <strong>{asset?.name || 'Unknown Template'}</strong>
                        <span style={{ fontSize: '0.8rem', color: '#999' }}>v{asset?.version}</span>
                    </div>
                </div>

                <div style={{ marginBottom: '1.5rem' }}>
                    <label htmlFor="project-name" style={{ display: 'block', marginBottom: '0.5rem', color: '#ccc' }}>
                        Project Name
                    </label>
                    <input
                        type="text"
                        id="project-name"
                        value={projectName}
                        onChange={(e) => setProjectName(e.target.value)}
                        placeholder="My Awesome Project"
                        style={{
                            width: '100%',
                            padding: '0.75rem',
                            backgroundColor: '#252526',
                            border: '1px solid #444',
                            borderRadius: '4px',
                            color: '#fff',
                            fontSize: '1rem'
                        }}
                        autoFocus
                        required
                    />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
                    <button
                        type="button"
                        onClick={onClose}
                        style={{
                            padding: '0.75rem 1.5rem',
                            backgroundColor: 'transparent',
                            border: '1px solid #666',
                            borderRadius: '4px',
                            color: '#ccc',
                            cursor: 'pointer'
                        }}
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        style={{
                            padding: '0.75rem 1.5rem',
                            backgroundColor: '#007acc',
                            border: 'none',
                            borderRadius: '4px',
                            color: '#fff',
                            fontWeight: 'bold',
                            cursor: 'pointer'
                        }}
                    >
                        Save & Continue
                    </button>
                </div>
            </form>
        </Modal>
    );
};

export default ProjectSetupModal;

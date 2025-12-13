import React, { useEffect } from 'react';

interface HelpManualProps {
    isOpen: boolean;
    onClose: () => void;
}

const HelpManual: React.FC<HelpManualProps> = ({ isOpen, onClose }) => {
    useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onClose();
            }
        };

        if (isOpen) {
            document.addEventListener('keydown', handleEscape);
        }

        return () => {
            document.removeEventListener('keydown', handleEscape);
        };
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return (
        <div id="help-manual-overlay" style={styles.overlay} onClick={onClose}>
            <div id="help-manual-container" style={styles.container} onClick={(e) => e.stopPropagation()}>
                <div id="help-manual-header" style={styles.header}>
                    <h2 style={styles.title}>Hilfe & Handbuch</h2>
                    <button 
                        id="help-manual-close"
                        onClick={onClose} 
                        style={styles.closeButton}
                        aria-label="Close Help Manual"
                    >
                        ×
                    </button>
                </div>
                <div id="help-manual-content" style={styles.content}>
                    <iframe
                        src="/handbuch/handbuch.html"
                        style={styles.iframe}
                        title="GameForge Studio Handbuch"
                    />
                </div>
            </div>
        </div>
    );
};

const styles: { [key: string]: React.CSSProperties } = {
    overlay: {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.75)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 10000,
    },
    container: {
        backgroundColor: '#252526',
        borderRadius: '8px',
        width: '90vw',
        height: '90vh',
        maxWidth: '1400px',
        maxHeight: '900px',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 10px 40px rgba(0,0,0,0.5)',
        border: '1px solid #444',
    },
    header: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '1rem 1.5rem',
        borderBottom: '1px solid #444',
        backgroundColor: '#2d2d2d',
        borderTopLeftRadius: '8px',
        borderTopRightRadius: '8px',
    },
    title: {
        margin: 0,
        color: '#eee',
        fontSize: '1.25rem',
        fontWeight: 500,
    },
    closeButton: {
        background: 'none',
        border: 'none',
        color: '#ccc',
        fontSize: '2rem',
        cursor: 'pointer',
        padding: 0,
        width: '32px',
        height: '32px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: '4px',
        transition: 'background-color 0.2s',
    },
    content: {
        flex: 1,
        overflow: 'hidden',
        padding: '0',
    },
    iframe: {
        width: '100%',
        height: '100%',
        border: 'none',
        backgroundColor: '#fff',
    },
};

export default HelpManual;

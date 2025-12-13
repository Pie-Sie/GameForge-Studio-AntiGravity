import React, { useState, useRef, useEffect } from 'react';
import UserManagementPanel from './UserManagementPanel';
import SystemTestPanel from './SystemTestPanel';
import { useAuth } from '../../auth/AuthContext';
import ModuleManagementPanel from './ModuleManagementPanel';
import CategoryVisibilityManager from './CategoryVisibilityManager';
import EditorVisibilityManager from './EditorVisibilityManager';
import AdminWidgetsPanel from './AdminWidgetsPanel';
import AdminDesignsPanel from './AdminDesignsPanel';
import './admin-styles.css';

interface AdminDashboardProps {
    onRunTests?: (slug?: string) => Promise<string>;
    onToggleColliders?: () => void;
    onClose?: () => void;
    isOpen?: boolean;
    onOpenSystemDebug?: () => void;
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ onRunTests, onToggleColliders, onClose, isOpen = true, onOpenSystemDebug }) => {
    const { user } = useAuth();
    const isSuperAdmin = user?.labels?.includes('superadmin') || false;
    const isTemplateAdmin = user?.labels?.includes('templateadmin') || false;

    // Draggable window state
    const [position, setPosition] = useState({ x: 100, y: 50 });
    const [size, setSize] = useState({ width: 900, height: 600 });
    const [isDragging, setIsDragging] = useState(false);
    const [isResizing, setIsResizing] = useState(false);
    const [activeTab, setActiveTab] = useState(0);
    const dragOffset = useRef({ x: 0, y: 0 });
    const resizeStart = useRef({ x: 0, y: 0, width: 0, height: 0 });
    const windowRef = useRef<HTMLDivElement>(null);

    // Center window on first open
    useEffect(() => {
        if (isOpen && windowRef.current) {
            const { innerWidth, innerHeight } = window;
            setPosition({
                x: (innerWidth - size.width) / 2,
                y: (innerHeight - size.height) / 3,
            });
        }
    }, [isOpen]);

    const handleMouseDownDrag = (e: React.MouseEvent) => {
        if (!windowRef.current) return;
        setIsDragging(true);
        const rect = windowRef.current.getBoundingClientRect();
        dragOffset.current = {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
        };
        e.preventDefault();
    };

    const handleMouseDownResize = (e: React.MouseEvent) => {
        setIsResizing(true);
        resizeStart.current = {
            x: e.clientX,
            y: e.clientY,
            width: size.width,
            height: size.height,
        };
        e.preventDefault();
        e.stopPropagation();
    };

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (isDragging) {
                setPosition({
                    x: e.clientX - dragOffset.current.x,
                    y: e.clientY - dragOffset.current.y,
                });
            } else if (isResizing) {
                const deltaX = e.clientX - resizeStart.current.x;
                const deltaY = e.clientY - resizeStart.current.y;
                setSize({
                    width: Math.max(600, resizeStart.current.width + deltaX),
                    height: Math.max(400, resizeStart.current.height + deltaY),
                });
            }
        };

        const handleMouseUp = () => {
            setIsDragging(false);
            setIsResizing(false);
        };

        if (isDragging || isResizing) {
            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);
        }

        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging, isResizing]);

    if (!isOpen) return null;

    const handleExportDb = () => {
        try {
            const dbState = localStorage.getItem('gameforge-db-simulation');
            if (!dbState) {
                alert('No database found in local storage.');
                return;
            }
            const blob = new Blob([dbState], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `gameforge-db-backup-${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        } catch (error) {
            console.error('Failed to export database:', error);
            alert('An error occurred during database export.');
        }
    };

    const handleImportDb = () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json,application/json';
        input.onchange = (event) => {
            const file = (event.target as HTMLInputElement).files?.[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const content = e.target?.result;
                    if (typeof content !== 'string') throw new Error('File content is not readable.');
                    
                    const parsedContent = JSON.parse(content);
                    if (!parsedContent.users || !parsedContent.roles || !parsedContent.modules) {
                        throw new Error('Invalid database file structure. Make sure it is a valid backup file.');
                    }

                    localStorage.setItem('gameforge-db-simulation', content);
                    alert('Database imported successfully. The application will now reload to apply the changes.');
                    window.location.reload();
                } catch (error) {
                    console.error('Failed to import database:', error);
                    alert(`Failed to import database file: ${(error as Error).message}`);
                }
            };
            reader.readAsText(file);
        };
        input.click();
    };

    const tabs = [
        { id: 'users', label: 'Users', content: <UserManagementPanel /> },
        { id: 'roles', label: 'Roles', content: <EditorVisibilityManager /> },
    ];
    
    if (isSuperAdmin) {
        tabs.push({ id: 'widgets', label: 'Widgets', content: <AdminWidgetsPanel projectId="default-project" /> });
        tabs.push({ id: 'designs', label: 'Designs', content: <AdminDesignsPanel projectId="default-project" /> });
    }

    if (isSuperAdmin || isTemplateAdmin) {
        tabs.push({ id: 'assets', label: 'Assets', content: <ModuleManagementPanel /> });
    }

    if (isSuperAdmin) {
        // Categories tab removed - Editor visibility now handled per-widget in Widgets table
        tabs.push({ 
            id: 'tests', 
            label: 'System Tests', 
            content: <SystemTestPanel 
                onRunTests={onRunTests || (async () => '')} 
                onExportDb={handleExportDb}
                onImportDb={handleImportDb}
                onToggleColliders={onToggleColliders}
                onOpenSystemDebug={onOpenSystemDebug}
            /> 
        });
    }

    const handleTabClick = (index: number) => {
        setActiveTab(index);
    };
    
    return (
        <div 
            id="admin-dashboard-root"
            ref={windowRef}
            style={{
                ...styles.windowContainer,
                left: position.x,
                top: position.y,
                width: size.width,
                height: size.height,
                pointerEvents: 'auto',
            }}
        >
            <div id="admin-dashboard-titlebar" style={styles.titleBar}>
                <div 
                    id="admin-dashboard-drag-handle"
                    style={styles.dragHandle}
                    onMouseDown={handleMouseDownDrag}
                >
                    <h3 id="admin-dashboard-title" style={styles.title}>Admin Dashboard</h3>
                </div>
                <div id="admin-dashboard-header-actions" style={styles.headerActions}>
                    {onClose && (
                        <button id="admin-dashboard-close-btn" onClick={onClose} style={styles.closeButton} aria-label="Close Admin Panel">
                            &times;
                        </button>
                    )}
                </div>
            </div>
            
            {/* Tab Header - direkt unter TitleBar */}
            <div id="tab-system-header" style={styles.tabHeader} role="tablist">
                {tabs.map((tab, index) => {
                    const tabIdentifier = tab.id || (typeof tab.label === 'string' ? tab.label : index.toString());
                    const tabId = `tab-${tabIdentifier.toLowerCase().replace(/\s+/g, '-')}`;
                    const isActive = index === activeTab;
                    
                    return (
                        <button
                            key={tabId}
                            id={tabId}
                            onClick={() => handleTabClick(index)}
                            style={{
                                ...styles.tabButton,
                                ...(isActive ? styles.activeTabButton : {}),
                            }}
                            role="tab"
                            aria-selected={isActive}
                        >
                            {tab.label}
                        </button>
                    );
                })}
            </div>

            {/* Tab Content */}
            <div id="admin-dashboard-content" style={styles.content}>
                <div id="tab-system-content" style={styles.tabContent}>
                    {tabs[activeTab]?.content}
                </div>
            </div>
            
            <div
                id="admin-dashboard-resize-handle"
                style={styles.resizeHandle}
                onMouseDown={handleMouseDownResize}
         />
        </div>
    );
};

const styles: { [key: string]: React.CSSProperties } = {
    windowContainer: {
        position: 'fixed',
        backgroundColor: '#252526',
        border: '1px solid #444',
        borderRadius: '8px',
        boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 10001,
        minWidth: '600px',
        minHeight: '400px',
    },
    titleBar: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '0.75rem 1rem',
        backgroundColor: '#333333',
        borderBottom: '1px solid #444',
        borderTopLeftRadius: '8px',
        borderTopRightRadius: '8px',
        flexShrink: 0,
    },
    dragHandle: {
        flex: 1,
        cursor: 'move',
        userSelect: 'none',
        minWidth: 0,
        pointerEvents: 'auto',
        display: 'flex',
        alignItems: 'center',
    },
    title: {
        margin: 0,
        fontSize: '1.4rem',
        fontWeight: 600,
        color: '#eee',
        pointerEvents: 'none',
        whiteSpace: 'nowrap',
    },
    tabHeader: {
        display: 'flex',
        flexShrink: 0,
        borderBottom: '1px solid #444',
        backgroundColor: '#2a2a2a',
    },
    tabButton: {
        background: 'none',
        // Avoid mixing full 'border' reset with partial borderBottomColor overrides (React warning)
        borderTop: 'none',
        borderLeft: 'none',
        borderRight: 'none',
        borderBottom: '2px solid transparent',
        color: '#aaa',
        padding: '0.75rem 1.5rem',
        cursor: 'pointer',
        fontSize: '0.95rem',
        transition: 'color 0.2s, border-color 0.2s',
    },
    activeTabButton: {
        color: '#007acc',
        // Provide full borderBottom definition to prevent style merging warnings
        borderBottom: '2px solid #007acc',
    },
    content: {
        flex: 1,
        overflow: 'hidden',  // Verhindert zusätzliche Scrollbar am Outer Container
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
    },
    tabContent: {
        flex: 1,
        overflow: 'auto',  // Einzige Scrollbar hier
        position: 'relative',
        // Kein Padding - Child-Komponenten definieren eigenes Padding
    },
    resizeHandle: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        width: '20px',
        height: '20px',
        cursor: 'nwse-resize',
        background: 'linear-gradient(135deg, transparent 50%, #666 50%)',
        borderBottomRightRadius: '8px',
    },
    container: {
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        backgroundColor: '#252526',
    },
    header: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '1rem',
        backgroundColor: '#333333',
        borderBottom: '1px solid #444',
        flexShrink: 0,
    },
    headerActions: {
        display: 'flex',
        alignItems: 'center',
        gap: '1rem',
        flexShrink: 0,
        pointerEvents: 'auto',
    },
    closeButton: {
        background: 'none',
        border: 'none',
        color: '#aaa',
        cursor: 'pointer',
        fontSize: '2rem',
        lineHeight: 1,
        padding: '0 0.5rem',
        transition: 'color 0.2s',
        flexShrink: 0,
        pointerEvents: 'auto',
        zIndex: 10,
    },
    buttonGroup: {
        display: 'flex',
        gap: '1rem',
    },
    debugButton: {
        backgroundColor: '#555',
        color: '#eee',
        border: '1px solid #666',
        padding: '0.5rem 1rem',
        borderRadius: '4px',
        cursor: 'pointer',
    },
};

export default AdminDashboard;
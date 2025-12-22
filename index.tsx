import React, { useState, useEffect, useCallback, useRef } from 'react';
import './src/core/ui/system/system-ui.css';
import './src/styles/theme.css';
import './src/styles/scrollbars.css';
import { createRoot } from 'react-dom/client';
import WidgetManifestService from './src/core/services/WidgetManifestService';
import { databaseConfigService } from './src/core/services/DatabaseConfigService'; // Fix for ReferenceError
import { GOOGLE_FONTS, loadGoogleFont } from './src/core/utils/googleFonts';
import { EntityManager } from './src/core/ecs/EntityManager';
import { ComponentManager } from './src/core/ecs/ComponentManager';
import { SystemManager } from './src/core/ecs/SystemManager';
import { GameLoop } from './src/core/ecs/GameLoop';
import { TestLogger } from './src/core/dev/TestLogger';
import { World } from './src/core/ecs/World';
import ResizablePanels from './src/core/ui/ResizablePanels';
import { testRegistry } from './src/core/dev/tests';
import { PositionComponent } from './src/core/library/PositionComponent';
import { VelocityComponent } from './src/core/library/VelocityComponent';
import { SpriteComponent } from './src/core/library/SpriteComponent';
import { HealthComponent } from './src/core/library/HealthComponent';
import { PlayerInputComponent } from './src/core/library/PlayerInputComponent';
import { initEventBusDevTools } from './src/core/debug/devtools';
import { initViteHMR } from './src/core/dev/ViteHMRIntegration';
import { setupNavigationListener } from './src/core/debug/GhostGroupProbe';
import { PhysicsBodyComponent } from './src/core/library/PhysicsBodyComponent';
import { ColliderComponent } from './src/core/library/ColliderComponent';
import { ScoreComponent } from './src/core/library/ScoreComponent';
import { AIPatrolComponent } from './src/core/library/AIPatrolComponent';
// FIX: Import missing system classes to resolve 'Cannot find name' errors.
import { PlayerInputSystem } from './src/core/library/PlayerInputSystem';
import { MovementSystem } from './src/core/library/MovementSystem';
import { AIPatrolSystem } from './src/core/library/AIPatrolSystem';
import { PhysicsSystem } from './src/core/library/PhysicsSystem';
import { HealthSystem } from './src/core/library/HealthSystem';
import { ScoringSystem } from './src/core/library/ScoringSystem';
import LeftSidebar from './src/core/ui/LeftSidebar';
import RightSidebar from './src/core/ui/RightSidebar';
import CanvasContainer from './src/core/ui/CanvasContainer';
import Toolbar from './src/core/ui/Toolbar';
import { RenderingSystem } from './src/core/library/RenderingSystem';
import { Renderer, GridConfig, FrameConfig } from './src/core/rendering/Renderer';
import { LogicSystem } from './src/core/library/LogicSystem';
import { Graph } from './src/core/graph/Graph';
import { GraphInterpreter } from './src/core/graph/GraphInterpreter';
import { ProjectManager } from './src/core/project/ProjectManager';
import { CommandManager } from './src/core/commands/CommandManager';
import { DestroyEntityCommand } from './src/core/commands/DestroyEntityCommand';
import { useUIEditorHistory } from './src/core/hooks/useUIEditorHistory';
import LogicGraphPanel from './src/core/ui/LogicGraphPanel';
import { DebugProvider } from './src/core/ui/dev/DebugContext';
import SettingsPanel, { devicePresets } from './src/core/ui/SettingsPanel';
import { EventBus } from './src/core/ecs/EventBus';
import { StatManager } from './src/core/ecs/StatManager'; // DEBUG: Import for trigger callback registration
import { InventoryManager } from './src/core/inventory/InventoryManager'; // DEBUG: Import for trigger callback registration
import { ServiceInitializer } from './src/core/services/ServiceInitializer'; // DEBUG: Initialize all services for Dataflow Debug
import { AuthProvider, useAuth } from './src/core/auth/AuthContext';
import { userSessionService } from './src/core/services/UserSessionService';

// Initialize all services for Dataflow Debug callbacks
ServiceInitializer.initializeAll();
import { LogicGraphGroupService } from './src/core/services/logicgraph/LogicGraphGroupService';
import { LogicGraphSelectionService } from './src/core/services/logicgraph/LogicGraphSelectionService';
import { createNode as createNodeFactory } from './src/core/graph/nodeFactory';
import LoginPage from './src/core/ui/LoginPage';
import AdminDashboard from './src/core/ui/admin/AdminDashboard';
import TemplateManager from './src/core/ui/admin/TemplateManager';
import { ProjectDashboard } from './src/core/ui/dialogs/ProjectDashboard';
import ExportDialog from './src/core/ui/admin/ExportDialog';
import UIEditorPanel, { SectionData, WidgetData, ColumnData } from './src/core/ui/UIEditorPanel';
import ViewportControls from './src/core/ui/ViewportControls';
import WindowDefinitionService, { WindowDesignSummary } from './src/core/services/WindowDefinitionService';
import WindowDesignManager from './src/core/ui/WindowDesignManager';
import DatabaseEditor from './src/core/ui/editors/DatabaseEditor';
import DropTableEditor from './src/core/ui/editors/DropTableEditor';
import LayersPanel from './src/core/ui/LayersPanel';
import ToastNotification, { Toast, ToastType } from './src/core/ui/ToastNotification';
import HelpManual from './src/core/ui/HelpManual';
import Modal from './src/core/ui/Modal';
import WindowEditorPanel from './src/core/ui/WindowEditorPanel';
import { ProjectData, WindowDesign, LayoutState } from './src/core/project/IProject';
import ProjectLoadModal from './src/core/ui/ProjectLoadModal';
import { dataService } from './src/core/data/dataService';
import DraggableSettingsWindow from './src/core/ui/DraggableSettingsWindow';
import { AppSettings, SettingsProfile } from './src/core/data/types';
import SystemDebugPanel from './src/core/ui/debug/SystemDebugPanel';
import EndUserView from './src/core/ui/EndUserView'; // Phase 1.5.11 - End-User Template View
import { AssetLoaderDialog } from './src/core/ui/dialogs/AssetLoaderDialog';
import { AssetManagerService } from './src/core/services/AssetManagerService';

import './src/core/ui/widgets/EmptyFunction'; // Self-registers in WidgetRegistry
import './src/core/graph/nodes'; // Self-registers all Nodes
import './src/core/ui/widgets/custom/SnakeBoardWidget'; // Self-registers SnakeBoard

// DEBUG-PFLICHT-BLOCK
declare global {
    interface Window {
        __DEBUG_APP__?: boolean;
        __DEBUG_MAIN_VIEW_TABS__?: boolean;
        __DEBUG_FORCE_RESET?: boolean;
    }
}
const DEBUG_APP = () => window.__DEBUG_APP__ ?? false;
const DEBUG_TABS = () => window.__DEBUG_MAIN_VIEW_TABS__ ?? false;

type MainView = 'scene' | 'ui-editor' | 'logic-graph' | 'layers' | 'windows' | 'database' | 'drop-tables';

// FIX: Defined a single 'styles' object for use by components within this file (MainViewTabs, Toast) to resolve reference errors.
const styles: { [key: string]: React.CSSProperties } = {
    // For MainViewTabs component
    mainViewTabsContainer: {
        display: 'flex',
        borderBottom: '1px solid #444',
        backgroundColor: '#252526',
        padding: '0.25rem 0.5rem 0 0.5rem',
        gap: '4px',
    },
    mainViewTab: {
        padding: '0.6rem 1rem',
        cursor: 'pointer',
        backgroundColor: '#3e3e42',
        border: '1px solid #555',
        borderBottom: 'none',
        color: '#ccc',
        fontSize: '0.9rem',
        borderTopLeftRadius: '4px',
        borderTopRightRadius: '4px',
    },
    activeMainViewTab: {
        backgroundColor: '#1e1e1e',
        color: '#fff',
        border: '1px solid #444',
        borderBottom: '1px solid #1e1e1e',
        position: 'relative',
        top: '1px',
        zIndex: 1,
    },
    // For Toast component
    toast: {
        position: 'fixed',
        bottom: '20px',
        left: '50%',
        transform: 'translateX(-50%)',
        color: 'white',
        padding: '12px 20px',
        borderRadius: '4px',
        zIndex: 1001,
        boxShadow: '0 2px 10px rgba(0,0,0,0.2)',
        fontSize: '0.9rem',
        transition: 'opacity 0.3s ease-in-out',
    },
    loadingScreen: {
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        backgroundColor: '#1e1e1e',
        color: '#ccc',
        fontSize: '1.2rem',
    },
    // Settings modal styles
    settingsOverlay: {
        position: 'fixed' as 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10005,
    },
    settingsModal: {
        backgroundColor: '#252526',
        border: '1px solid #444',
        borderRadius: '8px',
        width: '500px',
        maxHeight: '80vh',
        overflow: 'auto',
    },
    settingsHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '1rem',
        borderBottom: '1px solid #444',
    },
    settingsContent: {
        padding: '1rem',
    },
    settingGroup: {
        marginBottom: '1.5rem',
    },
    settingItem: {
        marginBottom: '0.75rem',
    },
    checkboxLabel: {
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        color: '#ccc',
        cursor: 'pointer',
    },
    numberLabel: {
        display: 'flex',
        flexDirection: 'column' as 'column',
        gap: '0.25rem',
        color: '#ccc',
    },
    numberInput: {
        padding: '0.25rem',
        backgroundColor: '#3e3e42',
        border: '1px solid #555',
        borderRadius: '4px',
        color: '#fff',
        width: '100px',
    },
    closeButton: {
        background: 'none',
        border: 'none',
        color: '#ccc',
        fontSize: '1.5rem',
        cursor: 'pointer',
        padding: '0',
        width: '24px',
        height: '24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
    },
};

const MainViewTabs: React.FC<{ activeTab: MainView, onTabChange: (tabId: MainView) => void }> = ({ activeTab, onTabChange }) => {
    const { user } = useAuth();
    const [visibleEditors, setVisibleEditors] = useState<MainView[]>(['scene', 'ui-editor', 'logic-graph', 'layers', 'windows', 'database', 'drop-tables']);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const loadVisibleEditors = async () => {
            if (!user) {
                setVisibleEditors([]);
                setIsLoading(false);
                return;
            }

            // Determine role - CRITICAL: Must check ALL role types including template-* roles
            let roleName = 'end-user'; // default fallback
            const labels = user.labels || [];

            if (labels.includes('superadmin')) {
                roleName = 'superadmin';
            } else if (labels.includes('admin')) {
                roleName = 'admin';
            } else if (labels.includes('moderator')) {
                roleName = 'moderator';
            } else if (labels.includes('template-admin') || labels.includes('templateadmin')) {
                roleName = 'template-admin';
            } else if (labels.includes('template-mod') || labels.includes('templatemod')) {
                roleName = 'template-mod';
            } else if (labels.includes('template-designer') || labels.includes('templatedesigner')) {
                roleName = 'template-designer';
            }

            try {
                const configs = await dataService.getAll('EDITOR_VISIBILITY_CONFIG');
                const roleConfig = configs.find((c: any) => c.roleName === roleName) as any;

                if (roleConfig?.visibleEditors) {
                    setVisibleEditors(roleConfig.visibleEditors as MainView[]);
                    if (DEBUG_TABS()) console.log('[MainViewTabs] 📊 Loaded visible editors for role', roleName, ':', roleConfig.visibleEditors);
                } else {
                    // Default: all editors if no config found
                    setVisibleEditors(['scene', 'ui-editor', 'logic-graph', 'layers', 'windows', 'database', 'drop-tables']);
                    if (DEBUG_TABS()) console.log('[MainViewTabs] ⚠️ No config found for role', roleName, ', using default');
                }
            } catch (err) {
                console.error('[MainViewTabs] Failed to load editor visibility:', err);
                // Fallback to all editors on error
                setVisibleEditors(['scene', 'ui-editor', 'logic-graph', 'layers', 'windows', 'database', 'drop-tables']);
            } finally {
                setIsLoading(false);
            }
        };

        loadVisibleEditors();
    }, [user]);

    // If current tab is not visible, switch to first available tab
    useEffect(() => {
        if (!isLoading && visibleEditors.length > 0 && !visibleEditors.includes(activeTab)) {
            onTabChange(visibleEditors[0]);
        }
    }, [visibleEditors, activeTab, isLoading, onTabChange]);

    const allTabs: { id: MainView; label: string }[] = [
        { id: 'scene', label: 'Scene' },
        { id: 'ui-editor', label: 'UI-Overlay' },
        { id: 'logic-graph', label: 'Logic Graph' },
        { id: 'layers', label: 'Layers' },
        { id: 'windows', label: 'UI-Element' },
        { id: 'database', label: 'Database' },
        { id: 'drop-tables', label: '🎲 Drop Tables' },
    ];

    const tabs = allTabs.filter(tab => visibleEditors.includes(tab.id));

    if (isLoading) {
        return <div style={styles.mainViewTabsContainer}>Loading...</div>;
    }

    if (tabs.length === 0) {
        return <div style={styles.mainViewTabsContainer}>No editors available</div>;
    }

    return (
        // FIX: Replaced non-existent `mainViewTabsStyles` with the defined `styles` object.
        <div style={styles.mainViewTabsContainer}>
            {tabs.map(tab => (
                <button
                    key={tab.id}
                    onClick={() => onTabChange(tab.id)}
                    // FIX: Replaced non-existent `mainViewTabsStyles` with the defined `styles` object.
                    style={activeTab === tab.id ? { ...styles.mainViewTab, ...styles.activeMainViewTab } : styles.mainViewTab}
                >
                    {tab.label}
                </button>
            ))}
        </div>
    );
};


const getLayoutKeyFromConfig = (config: FrameConfig): string => {
    if (!config.isVisible) {
        return 'default';
    }
    const preset = devicePresets.find(p => p.width === config.width && p.height === config.height)
        || devicePresets.find(p => p.height === config.width && p.width === config.height);

    return preset?.name.toLowerCase() || 'default';
};

const getInitialLayoutState = () => {
    const favoriteKey = localStorage.getItem(userSessionService.getStorageKey('gameforge-favorite-layout')) || 'desktop';
    const preset = devicePresets.find(p => p.name.toLowerCase() === favoriteKey);

    if (preset) {
        return {
            activeLayoutKey: favoriteKey,
            frameConfig: {
                isVisible: true,
                width: preset.width,
                height: preset.height,
                color: 0x00aaff,
                orientation: preset.width > preset.height ? 'landscape' as 'landscape' | 'portrait' : 'portrait' as 'landscape' | 'portrait',
                autoHeight: false,
            }
        };
    }

    // Fallback to desktop if favorite is invalid or not found
    return {
        activeLayoutKey: 'desktop',
        frameConfig: {
            isVisible: true,
            width: 1920,
            height: 1080,
            color: 0x00aaff,
            orientation: 'landscape' as const,
            autoHeight: false,
        }
    };
};

const App: React.FC = () => {
    const { user, loading, error, logout } = useAuth();

    if (loading) {
        return <div style={styles.loadingScreen}>Loading...</div>;
    }

    if (error) {
        return <div style={styles.loadingScreen}>Error: {error}</div>;
    }

    // Not logged in → Show Login Page
    if (!user) {
        return <LoginPage />;
    }

    // Check user role based on labels
    const labels = user.labels || [];
    const isSuperAdmin = labels.includes('superadmin');
    const isTemplateAdmin = labels.includes('template-admin') || labels.includes('templateadmin'); // Support both variants
    const isAdmin = labels.includes('admin');
    const isModerator = labels.includes('moderator');
    const isTemplateMod = labels.includes('template-mod') || labels.includes('templatemod'); // Support both variants
    const isTemplateDesigner = labels.includes('template-designer') || labels.includes('templatedesigner'); // Support both variants

    // End-User: No admin/mod labels → Show only default template (with optional LauncherGuard)
    const hasSystemAccess = isSuperAdmin || isTemplateAdmin || isAdmin || isModerator || isTemplateMod || isTemplateDesigner;

    if (DEBUG_APP()) {
        console.log('[App] 🔐 Role Check:', {
            labels,
            isSuperAdmin,
            isTemplateAdmin,
            isAdmin,
            hasSystemAccess,
            willRender: hasSystemAccess ? 'MainApplication' : 'EndUserView'
        });
    }

    if (!hasSystemAccess) {
        if (DEBUG_APP()) console.log('[App] → Rendering EndUserView (no system access)');
        return <EndUserView onLogout={logout} />;
    }

    // System User (Admin/Mod roles) → Show full editor
    if (DEBUG_APP()) console.log('[App] → Rendering MainApplication (has system access)');
    return <MainApplication onLogout={logout} />;
};

const MainApplication: React.FC<{ onLogout: () => void }> = ({ onLogout }) => {
    // Access auth inside main app for ownerId on save
    const { user, logout } = useAuth();

    // Role Checks
    const labels = user?.labels || [];
    const isSuperAdmin = labels.includes('superadmin');
    const isTemplateAdmin = labels.includes('template-admin') || labels.includes('templateadmin');

    // Asset Loader State
    const [isAssetLoaderDialogOpen, setIsAssetLoaderDialogOpen] = useState(false);

    // Auto-open Asset Loader for Template Admin if no asset is loaded
    useEffect(() => {
        if (!user) return;

        // CHECK FOR DEBUG RESET FLAG (Set by LoginPage)
        if (window.__DEBUG_FORCE_RESET) {
            console.log('[MainApplication] 🐞 DEBUG: Force Reset Flag Detected!');
            window.__DEBUG_FORCE_RESET = false;

            // Give AssetManager some time to process the reset
            setTimeout(() => {
                console.log('[MainApplication] 🐞 DEBUG: Reset processed. Ready for interaction.');
                // User Feedback: Auto-opening AssetLoader was confusing. 
                // if (isTemplateAdmin) {
                //     setIsAssetLoaderDialogOpen(true);
                // }
            }, 200);
            return;
        }

        // DEBUG SKIP TEMPLATE CHECK: Test user starts fresh, no template loading check
        if (window.__DEBUG_SKIP_TEMPLATE_CHECK) {
            console.log('[MainApplication] 🐞 DEBUG: Skip Template Check - Test User Mode');
            window.__DEBUG_SKIP_TEMPLATE_CHECK = false;

            setTimeout(() => {
                if (isTemplateAdmin) {
                    setIsAssetLoaderDialogOpen(true);
                }
            }, 200);
            return;
        }

        // NORMAL FLOW: Check if Template Admin needs to select an asset
        if (isTemplateAdmin || isSuperAdmin) {
            const assetManager = AssetManagerService.getInstance();
            if (assetManager.getLoadedAssets().length === 0) {
                if (isTemplateAdmin) {
                    // TODO: Future - check if user has saved templates and show choice dialog
                    setIsAssetLoaderDialogOpen(true);
                }
            }
        }
    }, [user, isTemplateAdmin, isSuperAdmin]);

    // Auto-switch to Database View when Asset is loaded
    useEffect(() => {
        const handleAssetLoaded = () => {
            console.log('[MainApplication] Asset Loaded -> Switching to Database View');
            setMainView('database');
        };

        const handleProjectLoaded = (data: any) => {
            console.log('[MainApplication] 📢 Project Loaded Event Received:', data);
            setCurrentProjectId(data.projectId);
            setProjectName(data.projectName || 'Unnamed Project');
            setIsProjectLive(!!data.isLive);

            if (data.uiState) setUiEditorLayout(data.uiState);
            if (data.windowDesigns) setWindowDesigns(data.windowDesigns);
            if (data.activeLayoutKey) setActiveLayoutKey(data.activeLayoutKey);

            setIsProjectLoaded(true);
            setSaveStatus('idle');

            // BUGFIX: Publish ui:ready event only after UI is fully rendered
            // This allows AssetLoaderDialog to know when it's safe to close the progress modal
            // Wait for the toolbar to show the project name before firing ui:ready
            const checkUIReady = () => {
                // Check if project name is visible in the toolbar (id="toolbar-project-name-display")
                const toolbarProjectName = document.getElementById('toolbar-project-name-display');
                const hasProjectName = toolbarProjectName && toolbarProjectName.textContent?.trim() === data.projectName?.trim();

                // Also check for main UI container
                const mainUILoaded = document.querySelector('[data-project-loaded="true"], .ui-editor-canvas, .canvas-container');

                console.log('[MainApplication] UI Ready Check:', {
                    hasProjectName,
                    mainUILoaded: !!mainUILoaded,
                    expectedName: data.projectName,
                    toolbarText: toolbarProjectName?.textContent?.trim()
                });

                if (hasProjectName && data.projectId) {
                    console.log('[MainApplication] 📢 Publishing ui:ready event - UI confirmed ready (project name visible in toolbar)');
                    EventBus.getInstance().publish('ui:ready', { projectId: data.projectId });
                    return true;
                }
                return false;
            };

            // First check after 3 seconds, then poll every second up to 30 seconds
            let attempts = 0;
            const maxAttempts = 30;

            setTimeout(() => {
                const pollInterval = setInterval(() => {
                    attempts++;
                    console.log(`[MainApplication] UI Ready Poll attempt ${attempts}/${maxAttempts}`);

                    if (checkUIReady() || attempts >= maxAttempts) {
                        clearInterval(pollInterval);

                        // If we hit max attempts, fire anyway
                        if (attempts >= maxAttempts) {
                            console.log('[MainApplication] ⚠️ Max attempts reached, publishing ui:ready anyway');
                            EventBus.getInstance().publish('ui:ready', { projectId: data.projectId });
                        }
                    }
                }, 1000); // Check every second
            }, 3000); // Start checking after 3 seconds

            // Switch to appropriate view? Maybe keep current or go to UI Editor?
            // setMainView('ui-editor'); 
        };

        EventBus.getInstance().subscribe('asset:loaded', handleAssetLoaded);
        EventBus.getInstance().subscribe('project:loaded', handleProjectLoaded);

        return () => {
            EventBus.getInstance().unsubscribe('asset:loaded', handleAssetLoaded);
            EventBus.getInstance().unsubscribe('project:loaded', handleProjectLoaded);
        };
    }, []);

    // View state - check debug flag for auto-open Logic Graph
    const debugAutoOpenLogicGraph = localStorage.getItem(userSessionService.getStorageKey('debug:autoOpenLogicGraph')) === 'true';
    const [mainView, setMainView] = useState<MainView>(debugAutoOpenLogicGraph ? 'logic-graph' : 'ui-editor');
    const initialLayoutState = getInitialLayoutState();
    const [activeLayoutKey, setActiveLayoutKey] = useState<string>(initialLayoutState.activeLayoutKey);
    const [frameConfig, setFrameConfig] = useState<FrameConfig>(initialLayoutState.frameConfig);
    const [isInspectorHelpVisible, setIsInspectorHelpVisible] = useState<boolean>(false);

    // Window Designs Persistence
    const [windowDesigns, setWindowDesigns] = useState<Record<string, WindowDesign>>(() => {
        try {
            const raw = localStorage.getItem(userSessionService.getStorageKey('window_designs'));
            return raw ? JSON.parse(raw) : {};
        } catch { return {}; }
    });

    // Save Designs Effect
    useEffect(() => {
        const key = userSessionService.getStorageKey('window_designs');
        localStorage.setItem(key, JSON.stringify(windowDesigns));
    }, [windowDesigns]);

    const [activeWindowDesignId, setActiveWindowDesignId] = useState<string | null>(null);
    const [savedWindowDefinitions, setSavedWindowDefinitions] = useState<WindowDesignSummary[]>([]);
    const [selectedSavedDesignId, setSelectedSavedDesignId] = useState<string>('');
    const [isSaveAsDialogOpen, setIsSaveAsDialogOpen] = useState(false);
    const [saveAsName, setSaveAsName] = useState('');
    const [saveAsDisplayMode, setSaveAsDisplayMode] = useState<'function' | 'window' | 'popup'>('window');
    const [saveAsPreviewImageUrl, setSaveAsPreviewImageUrl] = useState('');
    const [isDesignManagerOpen, setIsDesignManagerOpen] = useState(false);

    // Export Metadata State (isExportDialogOpen exists at line 579)
    const [exportMetadata, setExportMetadata] = useState({
        name: '',
        version: '1.0.0',
        author: '',
        description: ''
    });

    // Toast Notifications State
    const [toasts, setToasts] = useState<Toast[]>([]);
    const showToast = (message: string, type: ToastType = 'info', duration = 1500) => {
        const toast: Toast = { id: Date.now().toString(), message, type, duration };
        setToasts(prev => [...prev, toast]);
    };
    const removeToast = (id: string) => {
        setToasts(prev => prev.filter(t => t.id !== id));
    };
    // TEMPORARY DEBUG: Default layout with Percentage Display widget for testing
    // UI Editor Layout Persistence
    const [uiEditorLayout, setUiEditorLayout] = useState<any[]>(() => {
        try {
            const raw = localStorage.getItem(userSessionService.getStorageKey('ui_editor_layout'));
            if (raw) return JSON.parse(raw);
        } catch { }

        // Default layout
        return [{
            id: 'section-1',
            columnLayout: 1,
            columns: [{
                id: 'column-1',
                widgets: [],
                styles: { backgroundColor: 'transparent', padding: '0px', rowGap: 0 }
            }],
            padding: '20px',
            margin: '0',
            height: 'auto',
            minHeight: '100px',
            alignItems: 'stretch'
        }];
    });

    // Save UI Layout Effect
    useEffect(() => {
        const key = userSessionService.getStorageKey('ui_editor_layout');
        localStorage.setItem(key, JSON.stringify(uiEditorLayout));
    }, [uiEditorLayout]);

    // UI Editor History Hook for Undo/Redo tracking
    const { trackChange: trackLayoutChange } = useUIEditorHistory({
        layout: uiEditorLayout,
        setLayoutDirect: setUiEditorLayout,
        enabled: true
    });

    const [isAdminPanelVisible, setIsAdminPanelVisible] = useState<boolean>(false);
    const [isTemplateManagerVisible, setIsTemplateManagerVisible] = useState<boolean>(false);
    const [isProjectDashboardVisible, setIsProjectDashboardVisible] = useState<boolean>(false);
    const [isHelpManualVisible, setIsHelpManualVisible] = useState<boolean>(false);
    const [isScrollbarDebugVisible, setIsScrollbarDebugVisible] = useState<boolean>(false);

    // Project state management
    const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);
    const [projectName, setProjectName] = useState<string>('New Project');
    const [isProjectLive, setIsProjectLive] = useState<boolean>(false);
    const [saveStatus, setSaveStatus] = useState<'idle' | 'dirty' | 'saving' | 'saved'>('idle');
    const [isProjectLoaded, setIsProjectLoaded] = useState<boolean>(false);

    // Settings state
    const [isSettingsVisible, setIsSettingsVisible] = useState<boolean>(false);
    const [currentSettings, setCurrentSettings] = useState<AppSettings>({});
    const [draftSettings, setDraftSettings] = useState<AppSettings>({});
    const [activeSettingsCategory, setActiveSettingsCategory] = useState<'saving' | 'ui-layout'>('saving');

    // Get widget manifest from centralized service
    const widgetManifest = WidgetManifestService.getInstance().getManifest();

    // Core Systems initialization
    const [entityManager] = useState(() => EntityManager.getInstance());
    const [componentManager] = useState(() => new ComponentManager());
    const [systemManager] = useState(() => new SystemManager(entityManager, componentManager));

    // DEBUG: Initialize Services to register trigger callbacks
    // This ensures callbacks are registered before the Dataflow Panel triggers
    const [statManager] = useState(() => StatManager.getInstance());
    const [inventoryManager] = useState(() => InventoryManager.getInstance());
    const [lgGroupService] = useState(() => LogicGraphGroupService.getInstance());

    // World initialization
    const [world] = useState(() => {
        const newWorld = new World(entityManager, componentManager, systemManager);

        // Register core components
        newWorld.registerComponent(PositionComponent);
        newWorld.registerComponent(VelocityComponent);
        newWorld.registerComponent(SpriteComponent);
        newWorld.registerComponent(HealthComponent);
        newWorld.registerComponent(PlayerInputComponent);
        newWorld.registerComponent(PhysicsBodyComponent);
        newWorld.registerComponent(ColliderComponent);
        newWorld.registerComponent(ScoreComponent);
        newWorld.registerComponent(AIPatrolComponent);

        // Expose World to RuntimeContext for nodes/services
        try {
            import('./src/core/runtime/RuntimeContext').then(({ RuntimeContext }) => {
                RuntimeContext.setWorld(newWorld);
            });
        } catch (e) {
            console.warn('[RuntimeContext] Failed to set world in RuntimeContext:', e);
        }
        return newWorld;
    });

    // Rendering System initialization
    const [renderingSystem] = useState(() => {
        const system = new RenderingSystem();
        systemManager.registerSystem(system, 100); // High priority for rendering
        return system;
    });

    // DEBUG_PROBE: Listen for app:navigate events
    useEffect(() => {
        return setupNavigationListener(setMainView, () => mainView);
    }, [mainView]);

    // Logic Graph initialization
    const [graph] = useState(() => new Graph());

    // Logic System & Interpreter Initialization
    const [interpreter] = useState(() => new GraphInterpreter(graph));
    const [logicSystem] = useState(() => {
        const sys = new LogicSystem(graph, interpreter);
        systemManager.registerSystem(sys, 50); // Register logic system
        return sys;
    });

    // Game Loop Initialization
    const [gameLoop] = useState(() => new GameLoop(systemManager));

    // Initialize ProjectManager
    useEffect(() => {
        const projectManager = ProjectManager.getInstance();
        projectManager.init(world, graph);

        // BUGFIX: Listen for asset:reset event to re-init ProjectManager after Debug Login reset
        const handleReset = () => {
            console.log('[MainApp] 🔄 Re-initializing ProjectManager after reset...');
            // ProjectManager.reset() created a new initReady promise, so we must call init() again
            projectManager.init(world, graph);
        };
        EventBus.getInstance().subscribe('asset:reset', handleReset);

        // Initialize EventBus DevTools
        initEventBusDevTools();

        // Initialize Vite HMR for widget hot-reload
        initViteHMR();

        // Expose services to window.GameForge for debugging/testing
        if (!(window as any).GameForge) {
            (window as any).GameForge = {};
        }
        const gf = (window as any).GameForge;
        gf.graph = graph;
        gf.world = world;
        gf.eventBus = EventBus.getInstance();
        gf.createNode = (type: string, x: number, y: number) => {
            const node = createNodeFactory(type, x, y);
            if (node) {
                graph.addNode(node);
                // Trigger Context re-render via EventBus
                gf.eventBus.publish('logicgraph:nodes-updated', {
                    nodeCount: graph.nodes.size
                });
            }
            return node;
        };
        // Also expose on window directly for backward compatibility
        (window as any).createNode = createNodeFactory;

        // Expose Logic Graph services for debugging/testing
        gf.LogicGraphGroupService = LogicGraphGroupService;
        gf.LogicGraphSelectionService = LogicGraphSelectionService;

        // TEMPORARY DEBUG: Auto-select percentage-display widget after 2 seconds
        const autoSelectTimer = setTimeout(() => {
            if (mainView === 'ui-editor' && uiEditorLayout.length > 0) {
                const firstSection = uiEditorLayout[0];
                const firstWidget = firstSection.columns?.[0]?.widgets?.[0];
                if (firstWidget && firstWidget.componentType === 'percentage-display') {
                    console.log('[DEBUG] Auto-selecting percentage-display widget:', firstWidget);
                    EventBus.getInstance().publish('ui-element:selected', {
                        type: 'widget',
                        data: {
                            widgetData: firstWidget,
                            widgetDefinition: widgetManifest.widgets.find((w: any) => w.id === 'percentage-display'),
                            columnId: firstSection.columns[0].id,
                            sectionId: firstSection.id,
                            parentSectionData: firstSection
                        }
                    });
                }
            }
        }, 2000);

        return () => clearTimeout(autoSelectTimer);
    }, [world, graph]); // CRITICAL FIX: Removed currentProjectId from deps to prevent infinite loops

    // Persist & Reload Last Project ID
    useEffect(() => {
        const lastId = localStorage.getItem('gameforge-last-project-id');
        if (lastId && !currentProjectId && !isProjectLoaded) {
            console.log('[MainApp] 🔄 Auto-Reloading last project:', lastId);
            ProjectManager.getInstance().loadProject(lastId)
                .then(data => {
                    console.log('[MainApp] ✅ Auto-Reload success:', data);
                    setCurrentProjectId(lastId);
                    setProjectName(data.projectName);
                    setIsProjectLive(!!data.isLive);
                    if (data.uiState) setUiEditorLayout(data.uiState);
                    if (data.windowDesigns) setWindowDesigns(data.windowDesigns);
                    if (data.activeLayoutKey) setActiveLayoutKey(data.activeLayoutKey);
                    setIsProjectLoaded(true);
                })
                .catch(err => {
                    console.warn('[MainApp] ⚠️ Auto-Reload failed:', err);
                    localStorage.removeItem('gameforge-last-project-id');
                });
        }
    }, []); // Run once on mount

    useEffect(() => {
        if (currentProjectId) {
            localStorage.setItem('gameforge-last-project-id', currentProjectId);
        }
    }, [currentProjectId]);

    // Load saved window definitions when project changes
    useEffect(() => {
        if (currentProjectId) {
            const svc = WindowDefinitionService.getInstance();
            svc.list(currentProjectId).then(list => {
                setSavedWindowDefinitions(list);
                console.log('[WindowEditor] Loaded saved definitions for project:', currentProjectId, list);
            }).catch(err => {
                console.error('[WindowEditor] Failed to load saved definitions:', err);
            });
        } else {
            // Clear saved definitions when no project is loaded
            setSavedWindowDefinitions([]);
        }
    }, [currentProjectId]); // Only run when currentProjectId changes

    // Test runner function
    const handleRunTests = useCallback(async (slug?: string): Promise<string> => {
        const logger = new TestLogger();

        if (slug) {
            // Run single test
            const testFn = testRegistry[slug];
            if (!testFn) {
                logger.logCustom(`Test "${slug}" not found in registry`, "ERROR");
                return logger.getLog();
            }

            try {
                await testFn(logger, { world });
            } catch (error: any) {
                logger.logCustom(`Test "${slug}" threw an error: ${error.message}`, "ERROR");
            }
        } else {
            // Run all tests
            const slugs = Object.keys(testRegistry);
            for (const testSlug of slugs) {
                try {
                    await testRegistry[testSlug](logger, { world });
                } catch (error: any) {
                    logger.logCustom(`Test "${testSlug}" threw an error: ${error.message}`, "ERROR");
                }
            }
        }

        return logger.getLog();
    }, [world]);

    // Save function
    const handleSave = useCallback(async () => {
        try {
            setSaveStatus('saving');
            const projectManager = ProjectManager.getInstance();

            console.log('[SAVE] Current Project ID:', currentProjectId);
            console.log('[SAVE] Project Name:', projectName);

            // Get current UI layout based on active view
            let currentUiLayout: SectionData[] = [];
            if (mainView === 'ui-editor') {
                currentUiLayout = uiEditorLayout;
            } else if (mainView === 'scene') {
                // For scene view, we might need to get layout from somewhere else
                // For now, use empty array
                currentUiLayout = [];
            }

            const savedProjectId = await projectManager.saveProject(
                currentProjectId,
                currentUiLayout,
                projectName,
                isProjectLive,
                windowDesigns,
                activeLayoutKey,
                { ownerId: (user as any)?.$id || (user as any)?.id || '1', assetId: 'default-asset' }
            );

            console.log('[SAVE] Saved Project ID:', savedProjectId);
            setCurrentProjectId(savedProjectId);
            setSaveStatus('saved');
            setIsProjectLoaded(true);

            // Reset to idle after a short delay
            setTimeout(() => setSaveStatus('idle'), 2000);

        } catch (error) {
            console.error('Failed to save project:', error);
            setSaveStatus('idle');
            // TODO: Show error notification to user
        }
    }, [currentProjectId, projectName, isProjectLive, windowDesigns, activeLayoutKey, mainView, uiEditorLayout, user]);

    const [isLoadModalOpen, setIsLoadModalOpen] = useState(false);
    const [isExportDialogOpen, setIsExportDialogOpen] = useState(false);
    const handleLoad = useCallback(async () => {
        // Open modal to select project
        setIsLoadModalOpen(true);
    }, []);

    // Global file events (so Library's Datei menu can trigger these)
    useEffect(() => {
        const bus = EventBus.getInstance();
        const openLoad = () => setIsLoadModalOpen(true);
        const triggerSave = () => handleSave();
        const openTemplateManager = () => setIsTemplateManagerVisible(true);
        const openProjectDashboard = () => setIsProjectDashboardVisible(true);

        // Tab switching handler (for Inspector "Open Graph" button)
        const handleTabSwitch = (payload: { tab: string }) => {
            const tabMap: Record<string, MainView> = {
                'scene': 'scene',
                'ui-editor': 'ui-editor',
                'logic-graph': 'logic-graph',
                'layers': 'layers',
                'windows': 'windows'
            };

            const newTab = tabMap[payload.tab];
            if (newTab) {
                setMainView(newTab);
            }
        };

        bus.subscribe('file:load', openLoad);
        bus.subscribe('file:save', triggerSave);
        bus.subscribe('template:manager:open', openTemplateManager);
        bus.subscribe('project:dashboard:open', openProjectDashboard);
        bus.subscribe('ui:switch-tab', handleTabSwitch);

        return () => {
            bus.unsubscribe('file:load', openLoad);
            bus.unsubscribe('file:save', triggerSave);
            bus.unsubscribe('project:dashboard:open', openProjectDashboard);
            bus.unsubscribe('template:manager:open', openTemplateManager);
            bus.unsubscribe('ui:switch-tab', handleTabSwitch);
        };
    }, [handleSave]);

    // Refresh saved window definitions list when entering Windows view or project changes
    useEffect(() => {
        const refresh = async () => {
            if (mainView === 'windows' && currentProjectId) {
                try {
                    const svc = WindowDefinitionService.getInstance();
                    const list = await svc.list(currentProjectId);
                    setSavedWindowDefinitions(list);
                    if (list.length > 0 && !selectedSavedDesignId) {
                        setSelectedSavedDesignId(list[0].id);
                    }
                } catch (e) {
                    console.error('[Windows] Failed to load saved definitions:', e);
                }
            }
        };
        refresh();
    }, [mainView, currentProjectId]);

    // Autosave effect - Skip for new projects (default profile)
    useEffect(() => {
        if (saveStatus === 'dirty' && currentSettings.autoSave && isProjectLoaded) {
            const autosaveTimer = setTimeout(() => {
                handleSave();
            }, (currentSettings.automationInterval || 30) * 1000); // Use settings interval in milliseconds

            return () => clearTimeout(autosaveTimer);
        }
    }, [saveStatus, handleSave, currentSettings.autoSave, currentSettings.automationInterval, isProjectLoaded]);

    // Mark as dirty when changes occur
    const markDirty = useCallback(() => {
        if (saveStatus === 'idle') {
            setSaveStatus('dirty');
        }
    }, [saveStatus]);

    // Mark dirty when UI layout changes
    useEffect(() => {
        markDirty();
    }, [uiEditorLayout, markDirty]);

    // Mark dirty when window designs change
    useEffect(() => {
        markDirty();
    }, [windowDesigns, markDirty]);

    // Settings handlers
    const handleSettingsClick = useCallback(() => {
        // Open with a draft copy so changes are explicit
        setDraftSettings(currentSettings);
        setIsSettingsVisible(true);
    }, [currentSettings]);

    const handleSettingsClose = useCallback(() => {
        setIsSettingsVisible(false);
    }, []);

    const handleSettingsChange = useCallback((newSettings: AppSettings) => {
        // Update draft only; commit on Save
        setDraftSettings(newSettings);
    }, []);

    // Apply and persist settings
    const handleSettingsSave = useCallback(async () => {
        if (!user?.$id) return;
        setCurrentSettings(draftSettings);
        try {
            await dataService.saveUserSettings(user.$id, draftSettings);
        } catch (err) {
            console.error('Failed to save settings:', err);
        }
        setIsSettingsVisible(false);
    }, [draftSettings, user]);

    // Load settings from Appwrite on mount
    useEffect(() => {
        if (!user?.$id) return;
        const loadSettings = async () => {
            try {
                const settings = await dataService.getUserSettings(user.$id);
                if (settings) {
                    const loadedSettings: AppSettings = {
                        autoSave: settings.autoSave ?? true,
                        showSaveNotifications: settings.showSaveNotifications ?? true,
                        automationInterval: settings.automationInterval ?? 30,
                        backgroundColor: settings.backgroundColor || '#1e1e1e',
                        buttonColor: settings.buttonColor || '#007acc',
                        fontFamily: settings.fontFamily || 'Inter'
                    };
                    setCurrentSettings(loadedSettings);
                } else {
                    // Set defaults if no settings exist
                    const defaultSettings: AppSettings = {
                        autoSave: true,
                        showSaveNotifications: true,
                        automationInterval: 30,
                        backgroundColor: '#1e1e1e',
                        buttonColor: '#007acc',
                        fontFamily: 'Inter'
                    };
                    setCurrentSettings(defaultSettings);
                }
            } catch (err) {
                console.error('Failed to load settings:', err);
                // Set defaults on error
                setCurrentSettings({
                    autoSave: true,
                    showSaveNotifications: true,
                    automationInterval: 30,
                    backgroundColor: '#1e1e1e',
                    buttonColor: '#007acc',
                    fontFamily: 'Inter'
                });
            }
        };
        loadSettings();
    }, [user]);

    // ESC to close Settings
    useEffect(() => {
        if (!isSettingsVisible) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' || e.key === 'Esc') {
                setIsSettingsVisible(false);
            }
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [isSettingsVisible]);

    // Global Undo/Redo Keyboard Shortcuts (Ctrl+Z / Ctrl+Y)
    useEffect(() => {
        const handleUndoRedo = (e: KeyboardEvent) => {
            // Skip if user is typing in an input/textarea
            const target = e.target as HTMLElement;
            if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
                return;
            }

            const cmd = CommandManager.getInstance();

            // Ctrl+Z = Undo
            if (e.ctrlKey && e.key === 'z' && !e.shiftKey) {
                e.preventDefault();
                if (cmd.canUndo()) {
                    cmd.undo();
                    console.log('[UNDO] Keyboard shortcut: Command executed');
                }
            }
            // Ctrl+Y or Ctrl+Shift+Z = Redo
            else if ((e.ctrlKey && e.key === 'y') || (e.ctrlKey && e.shiftKey && e.key === 'z')) {
                e.preventDefault();
                if (cmd.canRedo()) {
                    cmd.redo();
                    console.log('[REDO] Keyboard shortcut: Command executed');
                }
            }
        };

        document.addEventListener('keydown', handleUndoRedo);
        return () => document.removeEventListener('keydown', handleUndoRedo);
    }, []);

    const handleFrameConfigChange = useCallback((newConfig: Partial<FrameConfig>) => {
        setFrameConfig(prevConfig => ({ ...prevConfig, ...newConfig }));
    }, []);

    const handleLayoutSwitch = useCallback((layoutKey: string) => {
        setActiveLayoutKey(layoutKey);
    }, []);

    const handleToggleInspectorHelp = useCallback(() => {
        setIsInspectorHelpVisible(prev => !prev);
    }, []);

    // Apply user settings to app-wide CSS variables
    useEffect(() => {
        const root = document.documentElement;
        if (currentSettings.backgroundColor) {
            root.style.setProperty('--app-bg', currentSettings.backgroundColor);
            document.body.style.backgroundColor = currentSettings.backgroundColor;
        }
        if (currentSettings.buttonColor) {
            root.style.setProperty('--app-accent-color', currentSettings.buttonColor);
        }
        if (currentSettings.fontFamily) {
            loadGoogleFont(currentSettings.fontFamily);
            root.style.setProperty('--app-font-family', currentSettings.fontFamily);
            document.body.style.fontFamily = currentSettings.fontFamily;
        }
        if (currentSettings.fontSize) {
            root.style.setProperty('--app-font-size', `${currentSettings.fontSize}px`);
            document.body.style.fontSize = `${currentSettings.fontSize}px`;
        }
    }, [currentSettings]);

    const handleToggleLivePreview = useCallback(() => {
        if (!isProjectLive) {
            console.log('[MainApp] 🟢 STARTING Live Preview...');
            gameLoop.start();
            EventBus.getInstance().publish('game:start', { entity: 1 });
            showToast('Game Started - Live Preview Active', 'success');
        } else {
            console.log('[MainApp] 🔴 STOPPING Live Preview...');
            gameLoop.stop();
            EventBus.getInstance().publish('game:stop', {});
            showToast('Game Stopped', 'info');
        }
        setIsProjectLive(!isProjectLive);
    }, [isProjectLive, gameLoop]);

    return (
        <div
            style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}
            data-project-loaded={isProjectLoaded ? 'true' : 'false'}
        >
            <Toolbar
                onTabChange={setMainView}
                onOpenAssetLoader={() => setIsAssetLoaderDialogOpen(true)}
                onLogout={onLogout}
                onSave={handleSave}
                onLoad={handleLoad}
                onPreview={handleToggleLivePreview}
                onExportHTML={() => console.log('Export clicked')}
                onUndo={() => {
                    const cmd = CommandManager.getInstance();
                    if (cmd.canUndo()) {
                        cmd.undo();
                        console.log('[UNDO] Command executed');
                    } else {
                        console.log('[UNDO] Nothing to undo');
                    }
                }}
                onRedo={() => {
                    const cmd = CommandManager.getInstance();
                    if (cmd.canRedo()) {
                        cmd.redo();
                        console.log('[REDO] Command executed');
                    } else {
                        console.log('[REDO] Nothing to redo');
                    }
                }}
                onAdminClick={() => setIsAdminPanelVisible(true)}
                onDebugScrollbarClick={() => setIsScrollbarDebugVisible(true)}
                projectName={projectName}
                onProjectNameChange={setProjectName}
                isProjectLive={isProjectLive}
                onIsProjectLiveChange={setIsProjectLive}
                onHelpClick={() => setIsHelpManualVisible(true)}
                saveStatus={saveStatus}
                onSettingsClick={handleSettingsClick}
                onDeleteProject={() => { }}
                isProjectLoaded={isProjectLoaded}
            />
            <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
                <ResizablePanels>
                    <LeftSidebar activeMainView={mainView} projectId={currentProjectId} />
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
                        <div id="main-view-tabs-container">
                            <MainViewTabs activeTab={mainView} onTabChange={setMainView} />
                        </div>
                        <div id="viewport-controls-container" style={{
                            padding: '0.5rem 1rem',
                            backgroundColor: '#2d2d2d',
                            borderBottom: '1px solid #444',
                            display: 'flex',
                            justifyContent: 'center',
                            flexShrink: 0
                        }}>
                            <ViewportControls
                                frameConfig={frameConfig}
                                onFrameConfigChange={handleFrameConfigChange}
                                activeLayoutKey={activeLayoutKey}
                                onLayoutSwitch={handleLayoutSwitch}
                                onSave={handleSave}
                                isWindowsView={mainView === 'windows'}
                                mainView={mainView}
                                savedDesigns={savedWindowDefinitions}
                                selectedSavedDesignId={selectedSavedDesignId}
                                onSelectSavedDesignId={setSelectedSavedDesignId}
                                onWindowSave={async () => {
                                    try {
                                        if (!currentProjectId) {
                                            showToast('Please save the project first (no Project ID).', 'warning', 2000);
                                            return;
                                        }
                                        if (!activeWindowDesignId || !windowDesigns[activeWindowDesignId]) {
                                            showToast('No active window design to save.', 'warning', 2000);
                                            return;
                                        }
                                        const svc = WindowDefinitionService.getInstance();
                                        const design = windowDesigns[activeWindowDesignId];
                                        await svc.save(currentProjectId, design);
                                        const list = await svc.list(currentProjectId);
                                        setSavedWindowDefinitions(list);
                                        showToast(`Window Design "${design.name}" saved successfully!`, 'success', 1500);
                                        console.log('[WindowEditor] Saved to LocalStorage:', design);
                                        console.log('[WindowEditor] Storage Key:', `gfs-window-definitions:${currentProjectId}`);
                                        // Publish event for Library refresh
                                        EventBus.getInstance().publish('window:saved', { projectId: currentProjectId, design });
                                    } catch (e) {
                                        console.error('Failed to save window design:', e);
                                        showToast('Failed to save window design. Check console for details.', 'error', 3000);
                                    }
                                }}
                                onWindowSaveAs={() => {
                                    if (!currentProjectId) {
                                        showToast('Please save the project first (no Project ID).', 'warning', 2000);
                                        return;
                                    }
                                    if (!activeWindowDesignId || !windowDesigns[activeWindowDesignId]) {
                                        showToast('No active window design to save.', 'warning', 2000);
                                        return;
                                    }
                                    const activeDesign = windowDesigns[activeWindowDesignId];
                                    setSaveAsName(activeDesign.name + ' Copy');
                                    setSaveAsDisplayMode(activeDesign.displayMode || 'window'); // Initialize with current displayMode
                                    setSaveAsPreviewImageUrl(activeDesign.previewImageUrl || ''); // Initialize with current preview image
                                    setIsSaveAsDialogOpen(true);
                                }}
                                onWindowLoad={async () => {
                                    try {
                                        if (!currentProjectId) return;
                                        if (!selectedSavedDesignId) return;
                                        const svc = WindowDefinitionService.getInstance();
                                        const loaded = await svc.get(currentProjectId, selectedSavedDesignId);
                                        if (loaded) {
                                            setWindowDesigns(prev => ({ ...prev, [loaded.id]: loaded }));
                                            setActiveWindowDesignId(loaded.id);
                                        }
                                    } catch (e) {
                                        console.error('Failed to load window design:', e);
                                    }
                                }}
                                onWindowDelete={async () => {
                                    try {
                                        if (!currentProjectId) return;
                                        if (!selectedSavedDesignId) return;
                                        const svc = WindowDefinitionService.getInstance();
                                        await svc.delete(currentProjectId, selectedSavedDesignId);
                                        const list = await svc.list(currentProjectId);
                                        setSavedWindowDefinitions(list);
                                        if (activeWindowDesignId === selectedSavedDesignId) {
                                            setWindowDesigns(prev => {
                                                const next = { ...prev };
                                                delete next[selectedSavedDesignId];
                                                return next;
                                            });
                                            setActiveWindowDesignId(null);
                                        }
                                        setSelectedSavedDesignId(list[0]?.id || '');
                                    } catch (e) {
                                        console.error('Failed to delete window design:', e);
                                    }
                                }}
                                onWindowExport={() => {
                                    if (!currentProjectId || !activeWindowDesignId) {
                                        showToast('No active design to export', 'warning', 2000);
                                        return;
                                    }
                                    const activeDesign = windowDesigns[activeWindowDesignId];
                                    if (!activeDesign) {
                                        showToast('Active design not found', 'error', 2000);
                                        return;
                                    }
                                    // Pre-fill export metadata
                                    setExportMetadata({
                                        name: activeDesign.name.replace(/\s+/g, '-').toLowerCase(),
                                        version: '1.0.0',
                                        author: user?.name || 'TemplateAdmin',
                                        description: `Custom ${activeDesign.displayMode} design: ${activeDesign.name}`
                                    });
                                    setIsExportDialogOpen(true);
                                }}
                                onOpenDesignManager={() => setIsDesignManagerOpen(true)}
                            />
                        </div>
                        <div style={{ flex: 1, position: 'relative', overflow: 'hidden', minHeight: 0 }}>
                            {mainView === 'scene' && (
                                <CanvasContainer
                                    world={world}
                                    renderingSystem={renderingSystem}
                                />
                            )}
                            {mainView === 'logic-graph' && (
                                <LogicGraphPanel graph={graph} />
                            )}
                            {mainView === 'ui-editor' && (
                                <UIEditorPanel
                                    layout={uiEditorLayout}
                                    onLayoutChange={(newLayout) => {
                                        // Auto-detect change type for description
                                        let description = 'Layout change';
                                        const oldCount = uiEditorLayout.length;
                                        const newCount = newLayout.length;

                                        if (newCount > oldCount) {
                                            description = 'Add section';
                                        } else if (newCount < oldCount) {
                                            description = 'Delete section';
                                        } else {
                                            // Same section count - could be widget or property change
                                            const oldWidgetCount = uiEditorLayout.reduce((acc: number, s: any) =>
                                                acc + s.columns.reduce((c: number, col: any) => c + (col.widgets?.length || 0), 0), 0);
                                            const newWidgetCount = newLayout.reduce((acc: number, s: any) =>
                                                acc + s.columns.reduce((c: number, col: any) => c + (col.widgets?.length || 0), 0), 0);

                                            if (newWidgetCount > oldWidgetCount) {
                                                description = 'Add widget';
                                            } else if (newWidgetCount < oldWidgetCount) {
                                                description = 'Delete widget';
                                            } else {
                                                description = 'Update layout';
                                            }
                                        }

                                        trackLayoutChange(newLayout, description);
                                    }}
                                    widgetManifest={widgetManifest}
                                    customDesigns={savedWindowDefinitions}
                                    projectId={currentProjectId || undefined}
                                    onDuplicateSection={(sectionId) => {
                                        // Find and duplicate the section
                                        const sectionToDuplicate = uiEditorLayout.find((s: any) => s.id === sectionId);
                                        if (sectionToDuplicate) {
                                            const duplicated = { ...sectionToDuplicate, id: crypto.randomUUID() };
                                            trackLayoutChange([...uiEditorLayout, duplicated], 'Duplicate section');
                                        }
                                    }}
                                    activeMainView={mainView}
                                />
                            )}
                            {mainView === 'windows' && (
                                <WindowEditorPanel
                                    activeMainView={mainView}
                                    windowDesigns={windowDesigns}
                                    activeDesignId={activeWindowDesignId}
                                    onDesignsChange={setWindowDesigns}
                                    onActiveDesignIdChange={setActiveWindowDesignId}
                                />
                            )}
                            {mainView === 'layers' && (
                                <LeftSidebar activeMainView={mainView} projectId={currentProjectId} />
                            )}
                            {mainView === 'database' && (
                                <DatabaseEditor onClose={() => setMainView('scene')} />
                            )}
                            {mainView === 'drop-tables' && (
                                <DropTableEditor onClose={() => setMainView('scene')} />
                            )}
                        </div>
                    </div>
                    <RightSidebar
                        world={world}
                        frameConfig={frameConfig}
                        onFrameConfigChange={handleFrameConfigChange}
                        isInspectorHelpVisible={isInspectorHelpVisible}
                        onToggleInspectorHelp={handleToggleInspectorHelp}
                        activeMainView={mainView}
                    />
                </ResizablePanels>
            </div>
            {isAdminPanelVisible && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 10000, pointerEvents: 'none' }}>
                    <AdminDashboard
                        onClose={() => setIsAdminPanelVisible(false)}
                        isOpen={isAdminPanelVisible}
                        onRunTests={handleRunTests}
                        onOpenSystemDebug={() => setIsScrollbarDebugVisible(true)}
                    />
                </div>
            )}

            {/* Asset Loader Dialog */}
            <AssetLoaderDialog
                isOpen={isAssetLoaderDialogOpen}
                onClose={() => setIsAssetLoaderDialogOpen(false)}
                userRole={isSuperAdmin ? 'superadmin' : (isTemplateAdmin ? 'template-admin' : 'end-user')}
                enforceSelection={isTemplateAdmin && !isSuperAdmin}
                onLogout={logout}
                onProjectLoaded={(data) => {
                    console.log('[MainApp] Project loaded from AssetLoaderDialog:', data);
                    setCurrentProjectId(data.projectId);
                    setProjectName(data.projectName);
                    setIsProjectLive(data.isLive);
                    setUiEditorLayout(data.uiState);
                    setWindowDesigns(data.windowDesigns);
                    setActiveLayoutKey(data.activeLayoutKey);
                    setIsProjectLoaded(true);
                    setSaveStatus('idle');
                }}
            />

            {isHelpManualVisible && (
                <HelpManual
                    isOpen={isHelpManualVisible}
                    onClose={() => setIsHelpManualVisible(false)}
                />
            )}
            {isTemplateManagerVisible && (
                <TemplateManager
                    isOpen={isTemplateManagerVisible}
                    onClose={() => setIsTemplateManagerVisible(false)}
                    currentProjectId={currentProjectId || undefined}
                    onProjectSelected={(projectId, projectName) => {
                        setCurrentProjectId(projectId);
                        setProjectName(projectName);
                        setIsProjectLoaded(true);
                    }}
                />
            )}
            {isProjectDashboardVisible && (
                <ProjectDashboard
                    isOpen={isProjectDashboardVisible}
                    onClose={() => setIsProjectDashboardVisible(false)}
                    onProjectSelected={(projectId, projectName) => {
                        setCurrentProjectId(projectId);
                        setProjectName(projectName);
                        setIsProjectLoaded(true);
                    }}
                />
            )}
            {isScrollbarDebugVisible && (
                <SystemDebugPanel
                    onClose={() => setIsScrollbarDebugVisible(false)}
                />
            )}
            <ExportDialog
                isOpen={isExportDialogOpen}
                onClose={() => setIsExportDialogOpen(false)}
                design={activeWindowDesignId ? windowDesigns[activeWindowDesignId] : null}
                defaultName={activeWindowDesignId ? windowDesigns[activeWindowDesignId].name : 'CustomWidget'}
            />
            {isSettingsVisible && (
                <div id="settings-overlay" style={styles.settingsOverlay}>
                    <div id="settings-modal" style={{ ...styles.settingsModal, width: '720px', maxWidth: '90vw' }}>
                        <div id="settings-header" style={{ ...styles.settingsHeader, padding: '0.75rem 1rem' }}>
                            <h3 id="settings-title" style={{ margin: 0, color: '#eee', fontSize: '1rem' }}>Settings</h3>
                            <button
                                id="settings-close"
                                onClick={handleSettingsClose}
                                style={styles.closeButton}
                            >
                                �
                            </button>
                        </div>
                        <div id="settings-body" style={{ display: 'grid', gridTemplateColumns: '220px 1fr', minHeight: '320px' }}>
                            <div id="settings-categories" style={{ borderRight: '1px solid #444', padding: '0.5rem' }}>
                                <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                                    <li id="settings-cat-saving" style={{ padding: '0.5rem 0.75rem', color: '#eee', cursor: 'pointer', background: activeSettingsCategory === 'saving' ? '#333' : 'transparent' }} onClick={() => setActiveSettingsCategory('saving')}>Saving</li>
                                    <li id="settings-cat-ui-layout" style={{ padding: '0.5rem 0.75rem', color: '#eee', cursor: 'pointer', background: activeSettingsCategory === 'ui-layout' ? '#333' : 'transparent' }} onClick={() => setActiveSettingsCategory('ui-layout')}>UI Layout</li>
                                </ul>
                            </div>
                            <div id="settings-content" style={{ padding: '1rem' }}>
                                {activeSettingsCategory === 'saving' && (
                                    <div id="settings-pane-saving">
                                        <h4 style={{ marginTop: 0, color: '#ddd' }}>Saving & Automation</h4>
                                        <div style={styles.settingItem}>
                                            <label style={styles.checkboxLabel}>
                                                <input
                                                    type="checkbox"
                                                    checked={draftSettings.autoSave ?? true}
                                                    onChange={(e) => handleSettingsChange({
                                                        ...draftSettings,
                                                        autoSave: e.target.checked
                                                    })}
                                                />
                                                Enable Auto-Save
                                            </label>
                                        </div>
                                        <div style={styles.settingItem}>
                                            <label style={styles.checkboxLabel}>
                                                <input
                                                    type="checkbox"
                                                    checked={draftSettings.showSaveNotifications ?? true}
                                                    onChange={(e) => handleSettingsChange({
                                                        ...draftSettings,
                                                        showSaveNotifications: e.target.checked
                                                    })}
                                                />
                                                Show Save Notifications
                                            </label>
                                        </div>
                                        <div style={styles.settingItem}>
                                            <label style={styles.numberLabel}>
                                                Auto-Save Interval (seconds):
                                                <input
                                                    type="number"
                                                    min="10"
                                                    max="300"
                                                    value={draftSettings.automationInterval ?? 30}
                                                    onChange={(e) => handleSettingsChange({
                                                        ...draftSettings,
                                                        automationInterval: parseInt(e.target.value) || 30
                                                    })}
                                                    style={styles.numberInput}
                                                />
                                            </label>
                                        </div>
                                    </div>
                                )}
                                {activeSettingsCategory === 'ui-layout' && (
                                    <div id="settings-pane-ui-layout">
                                        <h4 style={{ marginTop: 0, color: '#ddd' }}>Generell (App-weit)</h4>
                                        <div style={styles.settingItem}>
                                            <label style={styles.numberLabel}>
                                                Background Color:
                                                <input
                                                    type="color"
                                                    value={draftSettings.backgroundColor || '#1e1e1e'}
                                                    onChange={(e) => handleSettingsChange({
                                                        ...draftSettings,
                                                        backgroundColor: e.target.value
                                                    })}
                                                    style={{ width: '48px', height: '28px', border: '1px solid #555', background: '#3e3e42', borderRadius: '4px', padding: 0 }}
                                                />
                                            </label>
                                        </div>
                                        <div style={styles.settingItem}>
                                            <label style={styles.numberLabel}>
                                                Button Color:
                                                <input
                                                    type="color"
                                                    value={draftSettings.buttonColor || '#007acc'}
                                                    onChange={(e) => handleSettingsChange({
                                                        ...draftSettings,
                                                        buttonColor: e.target.value
                                                    })}
                                                    style={{ width: '48px', height: '28px', border: '1px solid #555', background: '#3e3e42', borderRadius: '4px', padding: 0 }}
                                                />
                                            </label>
                                        </div>
                                        <div style={styles.settingItem}>
                                            <label style={styles.numberLabel}>
                                                Font Type:
                                                <select
                                                    value={draftSettings.fontFamily || 'Inter'}
                                                    onChange={(e) => handleSettingsChange({
                                                        ...draftSettings,
                                                        fontFamily: e.target.value
                                                    })}
                                                    style={{ ...styles.numberInput, width: '100%' }}
                                                >
                                                    {GOOGLE_FONTS.map(font => (
                                                        <option key={font.name} value={font.name}>
                                                            {font.name}
                                                        </option>
                                                    ))}
                                                </select>
                                            </label>
                                        </div>
                                        <div style={styles.settingItem}>
                                            <label style={styles.numberLabel}>
                                                Font Size (px):
                                                <input
                                                    type="number"
                                                    min="10"
                                                    max="24"
                                                    value={draftSettings.fontSize ?? 14}
                                                    onChange={(e) => handleSettingsChange({
                                                        ...draftSettings,
                                                        fontSize: parseInt(e.target.value) || 14
                                                    })}
                                                    style={styles.numberInput}
                                                />
                                            </label>
                                        </div>

                                        <h4 style={{ marginTop: '1.5rem', color: '#ddd' }}>Div Container Defaults</h4>
                                        <div style={styles.settingItem}>
                                            <label style={styles.numberLabel}>
                                                Section Padding:
                                                <input
                                                    type="text"
                                                    value={draftSettings.defaultSectionPadding || '2rem'}
                                                    onChange={(e) => handleSettingsChange({
                                                        ...draftSettings,
                                                        defaultSectionPadding: e.target.value
                                                    })}
                                                    style={{ ...styles.numberInput, width: '100%' }}
                                                    placeholder="e.g., 2rem or 16px"
                                                />
                                            </label>
                                        </div>
                                        <div style={styles.settingItem}>
                                            <label style={styles.numberLabel}>
                                                Section Margin:
                                                <input
                                                    type="text"
                                                    value={draftSettings.defaultSectionMargin || '0'}
                                                    onChange={(e) => handleSettingsChange({
                                                        ...draftSettings,
                                                        defaultSectionMargin: e.target.value
                                                    })}
                                                    style={{ ...styles.numberInput, width: '100%' }}
                                                    placeholder="e.g., 1rem or 8px"
                                                />
                                            </label>
                                        </div>
                                        <div style={styles.settingItem}>
                                            <label style={styles.numberLabel}>
                                                Section Background Color:
                                                <input
                                                    type="color"
                                                    value={draftSettings.defaultSectionBackgroundColor || '#ffffff'}
                                                    onChange={(e) => handleSettingsChange({
                                                        ...draftSettings,
                                                        defaultSectionBackgroundColor: e.target.value
                                                    })}
                                                    style={{ width: '48px', height: '28px', border: '1px solid #555', background: '#3e3e42', borderRadius: '4px', padding: 0 }}
                                                />
                                            </label>
                                        </div>
                                        <div style={styles.settingItem}>
                                            <label style={styles.numberLabel}>
                                                Column Padding:
                                                <input
                                                    type="text"
                                                    value={draftSettings.defaultColumnPadding || '1rem'}
                                                    onChange={(e) => handleSettingsChange({
                                                        ...draftSettings,
                                                        defaultColumnPadding: e.target.value
                                                    })}
                                                    style={{ ...styles.numberInput, width: '100%' }}
                                                    placeholder="e.g., 1rem or 8px"
                                                />
                                            </label>
                                        </div>
                                        <div style={styles.settingItem}>
                                            <label style={styles.numberLabel}>
                                                Column Gap (px):
                                                <input
                                                    type="number"
                                                    min="0"
                                                    max="100"
                                                    value={draftSettings.defaultColumnGap ?? 16}
                                                    onChange={(e) => handleSettingsChange({
                                                        ...draftSettings,
                                                        defaultColumnGap: parseInt(e.target.value) || 16
                                                    })}
                                                    style={styles.numberInput}
                                                />
                                            </label>
                                        </div>
                                        <p style={{ color: '#999', fontSize: '13px', marginTop: '1rem' }}>
                                            Diese Einstellungen gelten nur f�r Ihren Account und werden in der Datenbank gespeichert.
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                        <div id="settings-actions" style={{ borderTop: '1px solid #444', padding: '0.75rem 1rem', display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                            <button id="settings-cancel" onClick={handleSettingsClose} style={styles.button}>Cancel</button>
                            <button id="settings-save" onClick={handleSettingsSave} style={{ ...styles.button, backgroundColor: '#007acc', border: '1px solid #005a99' }}>Save</button>
                        </div>
                    </div>
                </div>
            )}
            {/* Transient Save Toast */}
            {saveStatus === 'saved' && currentSettings.showSaveNotifications && (
                <div
                    id="save-success-toast"
                    style={{
                        ...styles.toast,
                        backgroundColor: '#2e7d32',
                        border: '1px solid #1b5e20',
                        zIndex: 2147483647
                    }}
                >
                    ? Template gespeichert
                </div>
            )}
            {/* Load Template Modal */}
            <ProjectLoadModal
                isOpen={isLoadModalOpen}
                onClose={() => setIsLoadModalOpen(false)}
                onSelectProject={async (proj) => {
                    try {
                        const pm = ProjectManager.getInstance();
                        const loaded = await pm.loadProject(proj.id);
                        setCurrentProjectId(proj.id);
                        setProjectName(loaded.projectName);
                        setIsProjectLive(loaded.isLive);
                        setUiEditorLayout(loaded.uiState || []);
                        setWindowDesigns(loaded.windowDesigns || {});
                        setActiveLayoutKey(loaded.activeLayoutKey);
                        setIsProjectLoaded(true);
                        setSaveStatus('idle');
                        setIsLoadModalOpen(false);
                    } catch (err) {
                        console.error('Failed to load selected project:', err);
                        showToast('Failed to load template: ' + (err as Error).message, 'error', 3000);
                    }
                }}
            />

            {/* Save As Dialog */}
            {isSaveAsDialogOpen && (
                <div style={dialogStyles.overlay} onClick={() => setIsSaveAsDialogOpen(false)}>
                    <div style={dialogStyles.modal} onClick={(e) => e.stopPropagation()}>
                        <h3 style={dialogStyles.title}>Save Design As...</h3>

                        <label style={dialogStyles.label}>New Name:</label>
                        <input
                            type="text"
                            value={saveAsName}
                            onChange={(e) => setSaveAsName(e.target.value)}
                            style={dialogStyles.input}
                            autoFocus
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && saveAsName.trim()) {
                                    const performSaveAs = async () => {
                                        try {
                                            const newId = `${windowDesigns[activeWindowDesignId!].id}-copy-${Math.floor(Math.random() * 1000)}`;
                                            const clone = {
                                                ...windowDesigns[activeWindowDesignId!],
                                                id: newId,
                                                name: saveAsName.trim(),
                                                displayMode: saveAsDisplayMode, // NEW: Save selected displayMode
                                                previewImageUrl: saveAsPreviewImageUrl.trim() || undefined // NEW: Save preview image URL
                                            };
                                            setWindowDesigns(prev => ({ ...prev, [newId]: clone }));
                                            setActiveWindowDesignId(newId);
                                            const svc = WindowDefinitionService.getInstance();
                                            await svc.save(currentProjectId!, clone);
                                            const list = await svc.list(currentProjectId!);
                                            setSavedWindowDefinitions(list);
                                            setSelectedSavedDesignId(newId);
                                            showToast(`Design "${saveAsName.trim()}" saved as ${saveAsDisplayMode}!`, 'success', 1500);
                                            console.log('[WindowEditor] Saved As:', clone);
                                            setIsSaveAsDialogOpen(false);
                                        } catch (e) {
                                            console.error('Failed to save-as window design:', e);
                                            showToast('Failed to save-as window design. Check console for details.', 'error', 3000);
                                        }
                                    };
                                    performSaveAs();
                                }
                            }}
                        />

                        <label style={dialogStyles.label}>Display Mode:</label>
                        <select
                            value={saveAsDisplayMode}
                            onChange={(e) => setSaveAsDisplayMode(e.target.value as 'function' | 'window' | 'popup' | 'hover')}
                            style={dialogStyles.input}
                        >
                            <option value="function">Function (Visuale Komponente)</option>
                            <option value="window">Window</option>
                            <option value="popup">Popup</option>
                            <option value="hover">Hover</option>
                        </select>
                        <p style={{ fontSize: '11px', color: 'var(--text-muted)', margin: '4px 0 12px 0' }}>
                            This determines the category in the UI Editor Library.
                        </p>

                        <label style={dialogStyles.label}>Preview Image URL (Optional):</label>
                        <input
                            type="text"
                            value={saveAsPreviewImageUrl}
                            onChange={(e) => setSaveAsPreviewImageUrl(e.target.value)}
                            style={dialogStyles.input}
                            placeholder="https://example.com/preview.png"
                        />
                        <p style={{ fontSize: '11px', color: 'var(--text-muted)', margin: '4px 0 12px 0' }}>
                            Optional: Provide a URL to a preview image shown in the Library.
                        </p>
                        <div style={dialogStyles.actions}>
                            <button
                                style={dialogStyles.cancelButton}
                                onClick={() => setIsSaveAsDialogOpen(false)}
                            >
                                Cancel
                            </button>
                            <button
                                style={dialogStyles.saveButton}
                                onClick={async () => {
                                    if (!saveAsName.trim()) return;
                                    try {
                                        const newId = `${windowDesigns[activeWindowDesignId!].id}-copy-${Math.floor(Math.random() * 1000)}`;
                                        const clone = {
                                            ...windowDesigns[activeWindowDesignId!],
                                            id: newId,
                                            name: saveAsName.trim(),
                                            displayMode: saveAsDisplayMode, // NEW: Save selected displayMode
                                            previewImageUrl: saveAsPreviewImageUrl.trim() || undefined // NEW: Save preview image URL
                                        };
                                        setWindowDesigns(prev => ({ ...prev, [newId]: clone }));
                                        setActiveWindowDesignId(newId);
                                        const svc = WindowDefinitionService.getInstance();
                                        await svc.save(currentProjectId!, clone);
                                        const list = await svc.list(currentProjectId!);
                                        setSavedWindowDefinitions(list);
                                        setSelectedSavedDesignId(newId);
                                        showToast(`Design "${saveAsName.trim()}" saved as ${saveAsDisplayMode}!`, 'success', 1500);
                                        console.log('[WindowEditor] Saved As:', clone);
                                        // Publish event for Library refresh
                                        EventBus.getInstance().publish('window:saved', { projectId: currentProjectId, design: clone });
                                        setIsSaveAsDialogOpen(false);
                                    } catch (e) {
                                        console.error('Failed to save-as window design:', e);
                                        showToast('Failed to save-as window design. Check console for details.', 'error', 3000);
                                    }
                                }}
                            >
                                Save
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Export Design Dialog */}
            {isExportDialogOpen && (
                <div style={dialogStyles.overlay} onClick={() => setIsExportDialogOpen(false)}>
                    <div style={dialogStyles.modal} onClick={(e) => e.stopPropagation()}>
                        <h3 style={dialogStyles.title}>Export Design as .ZIP Package</h3>

                        <label style={dialogStyles.label}>Package Name:</label>
                        <input
                            type="text"
                            value={exportMetadata.name}
                            onChange={(e) => setExportMetadata(prev => ({ ...prev, name: e.target.value }))}
                            style={dialogStyles.input}
                            autoFocus
                            placeholder="my-custom-widget"
                        />
                        <p style={{ fontSize: '11px', color: 'var(--text-muted)', margin: '4px 0 12px 0' }}>
                            Use lowercase, hyphens only (e.g., my-custom-widget)
                        </p>

                        <label style={dialogStyles.label}>Version:</label>
                        <input
                            type="text"
                            value={exportMetadata.version}
                            onChange={(e) => setExportMetadata(prev => ({ ...prev, version: e.target.value }))}
                            style={dialogStyles.input}
                            placeholder="1.0.0"
                        />
                        <p style={{ fontSize: '11px', color: 'var(--text-muted)', margin: '4px 0 12px 0' }}>
                            Semantic versioning (e.g., 1.0.0, 1.2.3)
                        </p>

                        <label style={dialogStyles.label}>Author:</label>
                        <input
                            type="text"
                            value={exportMetadata.author}
                            onChange={(e) => setExportMetadata(prev => ({ ...prev, author: e.target.value }))}
                            style={dialogStyles.input}
                            placeholder="Your Name"
                        />

                        <label style={dialogStyles.label}>Description:</label>
                        <textarea
                            value={exportMetadata.description}
                            onChange={(e) => setExportMetadata(prev => ({ ...prev, description: e.target.value }))}
                            style={{ ...dialogStyles.input, minHeight: '80px', resize: 'vertical' }}
                            placeholder="Describe your custom design..."
                        />
                        <p style={{ fontSize: '11px', color: 'var(--text-muted)', margin: '4px 0 12px 0' }}>
                            Minimum 10 characters
                        </p>

                        <div style={dialogStyles.actions}>
                            <button
                                style={dialogStyles.cancelButton}
                                onClick={() => setIsExportDialogOpen(false)}
                            >
                                Cancel
                            </button>
                            <button
                                style={dialogStyles.saveButton}
                                onClick={async () => {
                                    // Validation
                                    if (!exportMetadata.name.trim() || !/^[a-z0-9-]+$/.test(exportMetadata.name)) {
                                        showToast('Invalid package name. Use lowercase, hyphens only.', 'error', 3000);
                                        return;
                                    }
                                    if (!exportMetadata.version.trim() || !/^\d+\.\d+\.\d+$/.test(exportMetadata.version)) {
                                        showToast('Invalid version. Use semantic versioning (x.y.z).', 'error', 3000);
                                        return;
                                    }
                                    if (!exportMetadata.author.trim()) {
                                        showToast('Author name is required.', 'error', 3000);
                                        return;
                                    }
                                    if (!exportMetadata.description.trim() || exportMetadata.description.trim().length < 10) {
                                        showToast('Description must be at least 10 characters.', 'error', 3000);
                                        return;
                                    }

                                    const activeDesign = windowDesigns[activeWindowDesignId!];
                                    if (!activeDesign) {
                                        showToast('Active design not found', 'error', 2000);
                                        return;
                                    }

                                    try {
                                        // Derive category from displayMode (align with Library categories)
                                        const categoryMap: Record<string, string> = {
                                            'function': 'Funktionen (Visuale Komponenten)',
                                            'window': 'Windows',
                                            'popup': 'Popups',
                                            'hover': 'Hover'
                                        };
                                        const category = categoryMap[activeDesign.displayMode] || 'Custom Widgets';

                                        const { WidgetExportService } = await import('./src/core/services/WidgetExportService');
                                        await WidgetExportService.getInstance().exportDesignZip({
                                            design: activeDesign,
                                            meta: {
                                                type: 'custom-widget',
                                                name: exportMetadata.name.trim(),
                                                version: exportMetadata.version.trim(),
                                                author: exportMetadata.author.trim(),
                                                description: exportMetadata.description.trim(),
                                                category: category,
                                                displayMode: activeDesign.displayMode,
                                                dependencies: [],
                                                createdAt: new Date().toISOString(),
                                                targetDevices: activeDesign.metadata?.targetDevices,
                                                orientation: activeDesign.metadata?.orientation
                                            },
                                            readme: undefined,
                                            previewPngDataUrl: activeDesign.previewImageUrl
                                        });
                                        showToast(`Design "${exportMetadata.name}" exported successfully!`, 'success', 2000);
                                        console.log('[Export] Package created:', exportMetadata.name);
                                        setIsExportDialogOpen(false);
                                    } catch (err) {
                                        showToast('Export failed. Check console for details.', 'error', 3000);
                                        console.error('[Export] Failed:', err);
                                    }
                                }}
                            >
                                Export
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Asset Loader Dialog */}
            <AssetLoaderDialog
                isOpen={isAssetLoaderDialogOpen}
                onClose={() => setIsAssetLoaderDialogOpen(false)}
                userRole={isSuperAdmin ? 'superadmin' : (isTemplateAdmin ? 'template-admin' : 'end-user')}
                onLogout={logout}
                onProjectLoaded={(data) => {
                    console.log('[MainApp] Project loaded from AssetLoaderDialog:', data);
                    setCurrentProjectId(data.projectId);
                    setProjectName(data.projectName);
                    setIsProjectLive(data.isLive);
                    setUiEditorLayout(data.uiState);
                    setWindowDesigns(data.windowDesigns);
                    setActiveLayoutKey(data.activeLayoutKey);
                    setIsProjectLoaded(true);
                    setSaveStatus('idle');
                }}
            />

            {/* Window Design Manager */}
            {isDesignManagerOpen && currentProjectId && (
                <WindowDesignManager
                    designs={savedWindowDefinitions}
                    onClose={() => setIsDesignManagerOpen(false)}
                    onLoad={async (designId) => {
                        const svc = WindowDefinitionService.getInstance();
                        const loaded = await svc.get(currentProjectId, designId);
                        if (loaded) {
                            setWindowDesigns(prev => ({ ...prev, [loaded.id]: loaded }));
                            setActiveWindowDesignId(loaded.id);
                            setSelectedSavedDesignId(loaded.id);
                            showToast(`Window Design "${loaded.name}" loaded!`, 'success', 1500);
                        }
                    }}
                    onDelete={async (designId) => {
                        const svc = WindowDefinitionService.getInstance();
                        await svc.delete(currentProjectId, designId);
                        const list = await svc.list(currentProjectId);
                        setSavedWindowDefinitions(list);
                        if (activeWindowDesignId === designId) {
                            setWindowDesigns(prev => {
                                const next = { ...prev };
                                delete next[designId];
                                return next;
                            });
                            setActiveWindowDesignId(null);
                        }
                        if (selectedSavedDesignId === designId) {
                            setSelectedSavedDesignId(list[0]?.id || '');
                        }
                        showToast('Window Design deleted!', 'success', 1500);
                    }}
                    onRename={async (designId, newName) => {
                        const svc = WindowDefinitionService.getInstance();
                        const design = await svc.get(currentProjectId, designId);
                        if (design) {
                            const updated = { ...design, name: newName };
                            await svc.save(currentProjectId, updated);
                            const list = await svc.list(currentProjectId);
                            setSavedWindowDefinitions(list);
                            if (windowDesigns[designId]) {
                                setWindowDesigns(prev => ({ ...prev, [designId]: updated }));
                            }
                            showToast(`Design renamed to "${newName}"!`, 'success', 1500);
                        }
                    }}
                />
            )}

            <ToastNotification toasts={toasts} onRemove={removeToast} />
        </div>
    );
};


const dialogStyles: { [key: string]: React.CSSProperties } = {
    overlay: {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10000,
    },
    modal: {
        backgroundColor: '#2b2b2b',
        border: '1px solid #444',
        borderRadius: '6px',
        padding: '1.5rem',
        minWidth: '400px',
        maxWidth: '600px',
        color: '#eee',
        boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
    },
    title: {
        margin: '0 0 1rem 0',
        fontSize: '1.1rem',
        color: '#fff',
        fontWeight: 'normal',
    },
    label: {
        display: 'block',
        fontSize: '0.9rem',
        color: '#ccc',
        marginBottom: '0.5rem',
    },
    input: {
        width: '100%',
        backgroundColor: '#333',
        color: '#eee',
        border: '1px solid #555',
        borderRadius: '3px',
        padding: '0.5rem',
        fontSize: '0.9rem',
        boxSizing: 'border-box' as const,
        marginBottom: '1rem',
    },
    actions: {
        display: 'flex',
        justifyContent: 'flex-end',
        gap: '0.75rem',
    },
    cancelButton: {
        backgroundColor: '#4a4a4a',
        color: '#eee',
        border: '1px solid #666',
        padding: '0.5rem 1.25rem',
        borderRadius: '3px',
        cursor: 'pointer',
        fontSize: '0.9rem',
    },
    saveButton: {
        backgroundColor: '#2d5b8a',
        color: '#fff',
        border: '1px solid #336b9f',
        padding: '0.5rem 1.25rem',
        borderRadius: '3px',
        cursor: 'pointer',
        fontSize: '0.9rem',
    },
};

const container = document.getElementById('root');
if (container) {
    const root = createRoot(container);
    root.render(
        <React.StrictMode>
            <AuthProvider>
                <DebugProvider>
                    <App />
                </DebugProvider>
            </AuthProvider>
        </React.StrictMode>
    );
}

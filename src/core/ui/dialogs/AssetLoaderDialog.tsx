/**
 * AssetLoaderDialog
 * DATAFLOW DEBUG: ui-asset-loader
 * 
 * DEBUG-PFLICHT-BLOCK
 * Template Admin & SuperAdmin Dialog zum Laden verfügbarer Assets
 */
declare global {
    interface Window {
        __DEBUG_UI_ASSET_LOADER__?: boolean;
        __TRIGGER_UI_ASSET_LOADER__?: boolean;
        __DEBUG_FORCE_RESET?: boolean;
        __DEBUG_SKIP_TEMPLATE_CHECK?: boolean;
    }
}
const DEBUG = () => window.__DEBUG_UI_ASSET_LOADER__ ?? false;

import React, { useState, useEffect } from 'react';
import { AssetManagerService, AssetSummary, AssetLoadedEvent } from '../../services/AssetManagerService';
import { EventBus } from '../../ecs/EventBus';
import { DataflowServiceRegistry } from '../admin/dataflow-debugging/DataflowServiceRegistry';
import { CategoryManager, AssetCategory as CategoryData, DEFAULT_CATEGORIES } from '../admin/CategoryManager';
import { AdminPermissionsService } from '../../services/AdminPermissionsService';
import { databaseConfigService, DatabaseConfigService, DevDatabasePreset } from '../../services/DatabaseConfigService';
import { assetInstantiationService } from '../../services/AssetInstantiationService';
import { databaseContextManager } from '../../services/DatabaseContextManager';
import { DatabaseWizard } from './DatabaseWizard';
import { userSessionService } from '../../services/UserSessionService';

// ============================================
// SVG ICONS
// ============================================
const LoadIcon: React.FC<{ size?: number; color?: string }> = ({ size = 18, color = 'currentColor' }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 15v4c0 1.1.9 2 2 2h14a2 2 0 0 0 2-2v-4M17 8l-5-5-5 5M12 4.2v10.3" />
    </svg>
);

const UnloadIcon: React.FC<{ size?: number; color?: string }> = ({ size = 18, color = 'currentColor' }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 15v4c0 1.1.9 2 2 2h14a2 2 0 0 0 2-2v-4M17 9l-5 5-5-5M12 12.8V2.5" />
    </svg>
);

const DeleteIcon: React.FC<{ size?: number; color?: string }> = ({ size = 18, color = 'currentColor' }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2M10 11v6M14 11v6" />
    </svg>
);

/**
 * EXECUTION FLOW:
 * 
 *   [Template Admin: Click "Load Asset"]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ AssetLoaderDialog       │ → getAvailableAssets()
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Filter by Category      │ → productivity/game/utility
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Asset List with Badges  │ → ✅ Loaded | 📦 Available | 🔒 Locked
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Click "Load" Button     │ → AssetManagerService.loadAsset()
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ EventBus:               │
 *   │ 'asset:loaded'          │ → UI aktualisieren
 *   └─────────────────────────┘
 */

interface AssetLoaderDialogProps {
    isOpen: boolean;
    onClose: () => void;
    userRole: 'superadmin' | 'template-admin' | 'end-user';
    enforceSelection?: boolean;
    devPresets?: DevDatabasePreset[];
    onLogout?: () => void;
}

type LoadingState = 'idle' | 'loading' | 'success' | 'error';

const CATEGORIES_STORAGE_KEY = 'gameforge_asset_categories';

export const AssetLoaderDialog: React.FC<AssetLoaderDialogProps> = ({ isOpen, onClose, userRole, enforceSelection = false, devPresets = DatabaseConfigService.getDevPresets(), onLogout }) => {
    // ============================================
    // STATE MANAGEMENT
    // ============================================
    const [assets, setAssets] = useState<AssetSummary[]>([]);
    const [filteredAssets, setFilteredAssets] = useState<AssetSummary[]>([]);
    const [categories, setCategories] = useState<CategoryData[]>(() => {
        const key = userSessionService.getStorageKey(CATEGORIES_STORAGE_KEY);
        const stored = localStorage.getItem(key);
        return stored ? JSON.parse(stored) : DEFAULT_CATEGORIES;
    });
    const [selectedCategory, setSelectedCategory] = useState<string>('all');
    const [selectedAsset, setSelectedAsset] = useState<AssetSummary | null>(null);
    const [loadingState, setLoadingState] = useState<LoadingState>('idle');
    const [loadingAssetId, setLoadingAssetId] = useState<string | null>(null);
    const [errorMessage, setErrorMessage] = useState<string>('');
    const [searchQuery, setSearchQuery] = useState<string>('');
    const [isCategoryManagerOpen, setIsCategoryManagerOpen] = useState<boolean>(false);
    const [loadedAssetIds, setLoadedAssetIds] = useState<string[]>([]);
    const [isDatabaseWizardOpen, setIsDatabaseWizardOpen] = useState<boolean>(false);
    const [pendingAssetLoad, setPendingAssetLoad] = useState<string | null>(null);

    // ============================================
    // DATAFLOW DEBUG REGISTRATION
    // ============================================
    useEffect(() => {
        DataflowServiceRegistry.registerTriggerCallback('ui-asset-loader', () => {
            console.log('[AssetLoaderDialog] 🎯 TRIGGERED - State:', {
                isOpen,
                assetsCount: assets.length,
                filteredCount: filteredAssets.length,
                selectedCategory,
                selectedAsset: selectedAsset?.id || null,
                loadingState,
                userRole,
                searchQuery
            });
        });
    }, [isOpen, assets, filteredAssets, selectedCategory, selectedAsset, loadingState, userRole, searchQuery]);

    // ============================================
    // LIFECYCLE: RETRY PENDING LOAD AFTER WIZARD
    // ============================================
    // ============================================
    // LIFECYCLE: RETRY PENDING LOAD AFTER WIZARD
    // ============================================
    // Preset Prompt State (Non-blocking UI)
    const [isPresetPromptOpen, setIsPresetPromptOpen] = useState(false);
    const [presetNameInput, setPresetNameInput] = useState('');
    const [activeConfigForPreset, setActiveConfigForPreset] = useState<any>(null);

    // ============================================
    // EFFECT: HANDLE WIZARD COMPLETION
    // ============================================
    useEffect(() => {
        if (!isDatabaseWizardOpen && pendingAssetLoad) {
            console.log('[AssetLoaderDialog] Wizard closed. Checking config for asset load:', pendingAssetLoad);

            // Give the service a moment to update internal state from the Wizard's save
            setTimeout(() => {
                const activeConfig = databaseConfigService.getActiveConfig();

                if (activeConfig) {
                    console.log('[AssetLoaderDialog] Active config found:', activeConfig.name);

                    // Open UI Modal instead of blocking window.prompt
                    setActiveConfigForPreset(activeConfig);
                    setPresetNameInput(activeConfig.name || "My Custom Preset");
                    setIsPresetPromptOpen(true);

                } else {
                    console.log('[AssetLoaderDialog] Wizard closed but no active config found. Aborting.');
                    alert("Aborted: No active database configuration found.\n\nPlease complete the wizard and ensure 'Set as Active Database' is checked.");
                    setPendingAssetLoad(null);
                }
            }, 200);
        }
    }, [isDatabaseWizardOpen, pendingAssetLoad]);

    const handlePresetSaveConfirm = () => {
        if (!presetNameInput.trim()) {
            alert("Bitte einen Namen eingeben.");
            return;
        }

        if (activeConfigForPreset) {
            databaseConfigService.saveAsDevPreset(activeConfigForPreset, presetNameInput)
                .then(() => {
                    console.log('[AssetLoaderDialog] Preset saved successfully.');

                    // AUTO-INSTANTIATE
                    const timestamp = new Date().toLocaleTimeString().replace(/:/g, '-');
                    const projectName = `${pendingAssetLoad} Project (${timestamp})`;
                    console.log('[AssetLoaderDialog] Auto-instantiating project:', projectName);

                    return assetInstantiationService.createInstanceFromTemplate(pendingAssetLoad, projectName);
                })
                .then((newProjectId) => {
                    setIsPresetPromptOpen(false); // Close Modal
                    if (newProjectId) {
                        console.log('[AssetLoaderDialog] Instantiation successful. Loading project into app...');

                        // FIX: Load the PROJECT, not just the Asset. 
                        // The asset is the template, the project is the instance we just made.
                        const { ProjectManager } = require('../../../project/ProjectManager');
                        const projManager = ProjectManager.getInstance();

                        projManager.loadProject(newProjectId).then(() => {
                            console.log('[AssetLoaderDialog] Project loaded:', newProjectId);
                            // Also load the asset (template) to ensure NodeRegistry has types (Backwards combat)
                            // This is redundant but safe for now.
                            return handleLoadAsset(pendingAssetLoad!);
                        }).catch((err: any) => {
                            console.error("Failed to load project into ProjectManager:", err);
                        });

                    } else {
                        console.error("Failed to instantiate project.");
                        alert("Fehler bei der Projekt-Instanziierung.");
                        setPendingAssetLoad(null);
                    }
                })
                .catch(e => {
                    console.error("Failed to save preset or instantiate:", e);
                    alert("Fehler: " + e.message);
                    setIsPresetPromptOpen(false);
                    setPendingAssetLoad(null);
                });
        }
    };

    const handlePresetSaveCancel = () => {
        if (window.confirm("ACHTUNG: Ohne Speichern wird der Vorgang abgebrochen.\n\nMöchtest du wirklich ABBRECHEN?")) {
            setIsPresetPromptOpen(false);
            setPendingAssetLoad(null);
        }
    };

    // ============================================
    // LIFECYCLE: LOAD ASSETS ON OPEN
    // ============================================
    useEffect(() => {
        if (isOpen) {
            loadAvailableAssets();
        }
    }, [isOpen]);

    // ============================================
    // LIFECYCLE: FILTER ASSETS ON CATEGORY/SEARCH CHANGE
    // ============================================
    useEffect(() => {
        let filtered = assets;

        // Filter by category
        if (selectedCategory !== 'all') {
            filtered = filtered.filter(asset => asset.category === selectedCategory);
        }

        // Filter by search query
        if (searchQuery.trim() !== '') {
            const query = searchQuery.toLowerCase();
            filtered = filtered.filter(asset =>
                asset.name.toLowerCase().includes(query) ||
                asset.description.toLowerCase().includes(query) ||
                asset.author.toLowerCase().includes(query)
            );
        }

        setFilteredAssets(filtered);
    }, [assets, selectedCategory, searchQuery]);

    // ============================================
    // LIFECYCLE: LISTEN TO ASSET:LOADED EVENTS
    // ============================================
    useEffect(() => {
        const handleAssetLoaded = (event: AssetLoadedEvent) => {
            if (DEBUG()) {
                console.log('[AssetLoaderDialog] Asset loaded event:', event);
            }

            // Update loaded status for the asset
            setAssets(prev => prev.map(asset =>
                asset.id === event.assetId
                    ? { ...asset, isLoaded: true }
                    : asset
            ));

            setLoadedAssetIds(prev => Array.from(new Set([...prev, event.assetId])));

            setLoadingState('success');
            setLoadingAssetId(null);

            // Auto-close dialog after successful load
            setTimeout(() => {
                setLoadingState('idle');
                onClose(); // Close dialog automatically
            }, 1500);
        };

        const handleAssetUnloaded = (event: { assetId: string }) => {
            if (DEBUG()) {
                console.log('[AssetLoaderDialog] Asset unloaded event:', event);
            }

            // Update loaded status for the asset
            setAssets(prev => prev.map(asset =>
                asset.id === event.assetId
                    ? { ...asset, isLoaded: false }
                    : asset
            ));

            setLoadedAssetIds(prev => prev.filter(id => id !== event.assetId));
        };

        EventBus.getInstance().subscribe('asset:loaded', handleAssetLoaded);
        EventBus.getInstance().subscribe('asset:unloaded', handleAssetUnloaded);

        // Handle full reset (Debug Mode)
        const handleAssetReset = () => {
            console.log('[AssetLoaderDialog] 🔄 Asset Reset Event Received - Clearing UI State');
            setLoadedAssetIds([]);
            setAssets(prev => prev.map(a => ({ ...a, isLoaded: false })));
        };
        EventBus.getInstance().subscribe('asset:reset', handleAssetReset);

        const updateLoadedAssets = () => {
            const service = AssetManagerService.getInstance();
            setLoadedAssetIds(service.getLoadedAssets().map(a => a.id));
        };

        updateLoadedAssets();

        return () => {
            EventBus.getInstance().unsubscribe('asset:loaded', handleAssetLoaded);
            EventBus.getInstance().unsubscribe('asset:unloaded', handleAssetUnloaded);
            EventBus.getInstance().unsubscribe('asset:reset', handleAssetReset);
        };
    }, []);

    // Enforce selection hint for template admins + Block Escape Key
    useEffect(() => {
        if (!isOpen) return;

        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                if (enforceSelection && userRole === 'template-admin' && loadedAssetIds.length === 0) {
                    console.log('[AssetLoaderDialog] 🛡️ Escape Blocked: Selection Enforced for Template Admin');
                    e.preventDefault();
                    e.stopPropagation();
                    setErrorMessage('BITTE WÄHLE EIN ASSET (Pflichtfeld)');
                    return;
                }
                onClose();
            }
        };

        if (enforceSelection && userRole === 'template-admin' && loadedAssetIds.length === 0) {
            setErrorMessage('Bitte wähle ein Asset, um fortzufahren.');
            window.addEventListener('keydown', handleEscape, { capture: true });
        } else {
            window.addEventListener('keydown', handleEscape);
        }

        return () => window.removeEventListener('keydown', handleEscape, { capture: true });
    }, [enforceSelection, isOpen, userRole, loadedAssetIds.length, onClose]);

    // Enforce selection hint for template admins
    useEffect(() => {
        if (enforceSelection && isOpen && userRole === 'template-admin' && loadedAssetIds.length === 0) {
            setErrorMessage('Bitte wähle ein Asset, um fortzufahren.');
        }
    }, [enforceSelection, isOpen, userRole, loadedAssetIds.length]);

    // Guard closing when selection is enforced for template-admins
    const handleCloseDialog = () => {
        if (enforceSelection && userRole === 'template-admin' && loadedAssetIds.length === 0) {
            console.log('[AssetLoaderDialog] 🛡️ Close Blocked: Selection Enforced (Template Admin)');
            setErrorMessage('BITTE WÄHLE EIN ASSET (Pflichtfeld)');
            return;
        }
        onClose();
    };

    // ============================================
    // API CALLS
    // ============================================

    async function loadAvailableAssets() {
        try {
            setLoadingState('loading');
            setErrorMessage('');

            const assetService = AssetManagerService.getInstance();
            const availableAssets = await assetService.getAvailableAssets();

            setAssets(availableAssets);
            setFilteredAssets(availableAssets);
            setLoadingState('idle');

            if (DEBUG()) {
                console.log('[AssetLoaderDialog] Loaded assets:', availableAssets);
            }
        } catch (error) {
            console.error('[AssetLoaderDialog] Error loading assets:', error);
            setLoadingState('error');
            setErrorMessage('Failed to load available assets');
        }
    };

    async function handleLoadAsset(assetId: string) {
        try {
            if (DEBUG()) {
                console.log('[AssetLoaderDialog] Loading asset:', assetId);
            }

            // AUTO-WIZARD CHECK (Template Admin)
            if (userRole === 'template-admin') {
                const activeConfig = databaseConfigService.getActiveConfig();
                if (!activeConfig) {
                    console.log('[AssetLoaderDialog] No active DB config. Opening Wizard...');
                    setPendingAssetLoad(assetId);
                    setIsDatabaseWizardOpen(true);
                    return;
                }
            }

            setLoadingState('loading');
            setLoadingAssetId(assetId);
            setErrorMessage('');

            const assetService = AssetManagerService.getInstance();
            const loadedAsset = await assetService.loadAsset(assetId);

            if (!loadedAsset) {
                throw new Error('Failed to load asset');
            }

            // Success handled by EventBus listener
        } catch (error) {
            console.error('[AssetLoaderDialog] Error loading asset:', error);
            setLoadingState('error');
            setLoadingAssetId(null);
            setErrorMessage('Failed to load asset. Please try again.');
        }
    };

    async function handleUnloadAsset(assetId: string) {
        try {
            console.log('[AssetLoaderDialog] Unloading asset:', assetId);

            setLoadingState('loading');
            setLoadingAssetId(assetId);
            setErrorMessage('');

            const assetService = AssetManagerService.getInstance();
            const success = await assetService.unloadAsset(assetId);

            if (!success) {
                throw new Error('Failed to unload asset');
            }

            // Refresh asset list to update isLoaded status
            await loadAvailableAssets();

            // Clear selection if unloaded asset was selected
            if (selectedAsset?.id === assetId) {
                setSelectedAsset(null);
            }

            setLoadingState('idle');
            setLoadingAssetId(null);
            console.log('[AssetLoaderDialog] ✅ Asset unloaded:', assetId);
        } catch (error) {
            console.error('[AssetLoaderDialog] Error unloading asset:', error);
            setLoadingState('error');
            setLoadingAssetId(null);
            setErrorMessage('Failed to unload asset. Please try again.');
        }
    };

    async function handleDeleteAsset(assetId: string) {
        try {
            // Confirm deletion
            const confirmed = window.confirm(
                `Are you sure you want to permanently delete this custom asset?\n\nThis action cannot be undone.`
            );

            if (!confirmed) {
                return;
            }

            console.log('[AssetLoaderDialog] Deleting asset:', assetId);

            setLoadingState('loading');
            setLoadingAssetId(assetId);
            setErrorMessage('');

            const assetService = AssetManagerService.getInstance();
            const success = await assetService.deleteAsset(assetId);

            if (!success) {
                throw new Error('Failed to delete asset');
            }

            // Refresh asset list
            await loadAvailableAssets();

            // Clear selection if deleted asset was selected
            if (selectedAsset?.id === assetId) {
                setSelectedAsset(null);
            }

            setLoadingState('idle');
            setLoadingAssetId(null);
            console.log('[AssetLoaderDialog] ✅ Asset deleted:', assetId);
        } catch (error) {
            console.error('[AssetLoaderDialog] Error deleting asset:', error);
            setLoadingState('error');
            setLoadingAssetId(null);
            setErrorMessage('Failed to delete asset. Please try again.');
        }
    };

    // ============================================
    // UI HELPERS
    // ============================================

    const getStatusBadge = (asset: AssetSummary) => {
        if (asset.isLoaded) {
            return <span className="asset-badge loaded">Loaded</span>;
        }
        if (asset.price > 0) {
            return <span className="asset-badge locked">Premium ${asset.price}</span>;
        }
        return <span className="asset-badge available">Freebie</span>;
    };

    const getCategoryIcon = (categoryId: string) => {
        const category = categories.find(cat => cat.id === categoryId);
        return category ? category.icon : '📦';
    };

    // ============================================
    // CATEGORY MANAGEMENT HANDLERS
    // ============================================

    const handleSaveCategories = (updatedCategories: CategoryData[]) => {
        setCategories(updatedCategories);
        const key = userSessionService.getStorageKey(CATEGORIES_STORAGE_KEY);
        localStorage.setItem(key, JSON.stringify(updatedCategories));

        if (DEBUG()) {
            console.log('[AssetLoaderDialog] Categories saved:', updatedCategories);
        }
    };

    // ============================================
    // ROLE CHECK (nur template-admin + superadmin)
    // ============================================
    if (userRole === 'end-user') {
        return null; // End-User darf Assets nicht laden
    }

    if (!isOpen) {
        return null;
    }

    // ============================================
    // RENDER: 3-COLUMN LAYOUT
    // ============================================
    return (
        <div className="dialog-overlay" onClick={(e) => {
            // BLOCK overlay click for Template Admin without loaded asset
            if (enforceSelection && userRole === 'template-admin' && loadedAssetIds.length === 0) {
                e.stopPropagation();
                console.log('[AssetLoaderDialog] 🛡️ Overlay Click Blocked: Selection Enforced');
                setErrorMessage('BITTE WÄHLE EIN ASSET (Pflichtfeld)');
                return;
            }
            handleCloseDialog();
        }}>
            <div className="asset-loader-dialog" onClick={(e) => e.stopPropagation()}>
                {/* ============================================ */}
                {/* HEADER */}
                {/* ============================================ */}
                <div className="dialog-header">
                    <h2>📦 Asset Manager</h2>
                    {!(enforceSelection && userRole === 'template-admin' && loadedAssetIds.length === 0) && (
                        <button className="close-button" onClick={handleCloseDialog}>✕</button>
                    )}
                </div>

                {/* ============================================ */}
                {/* CONTENT: 3-COLUMN LAYOUT */}
                {/* ============================================ */}
                <div className="dialog-content asset-loader-content">
                    {/* LEFT COLUMN: Category Filter + Search */}
                    <div className="asset-sidebar">
                        <div className="search-box">
                            <input
                                type="text"
                                placeholder="🔍 Search assets..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="search-input"
                            />
                        </div>

                        <div className="category-filter">
                            <div className="category-header">
                                <h3>Categories</h3>
                                {userRole === 'superadmin' && (
                                    <button
                                        className="manage-categories-button"
                                        onClick={() => setIsCategoryManagerOpen(true)}
                                        title="Manage Categories"
                                    >
                                        ⚙️
                                    </button>
                                )}
                            </div>

                            <button
                                className={`category-button ${selectedCategory === 'all' ? 'active' : ''}`}
                                onClick={() => setSelectedCategory('all')}
                            >
                                📦 All Assets ({assets.length})
                            </button>

                            {categories
                                .sort((a, b) => a.order - b.order)
                                .map((category) => (
                                    <button
                                        key={category.id}
                                        className={`category-button ${selectedCategory === category.id ? 'active' : ''}`}
                                        onClick={() => setSelectedCategory(category.id)}
                                    >
                                        {category.icon} {category.name} ({assets.filter(a => a.category === category.id).length})
                                    </button>
                                ))
                            }
                        </div>

                        {onLogout && (
                            <div className="sidebar-footer">
                                {/* Removed manual Manage DBs button as per user request (Auto-Wizard flow) */}
                                <button className="logout-button" onClick={onLogout}>
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                                        <polyline points="16 17 21 12 16 7"></polyline>
                                        <line x1="21" y1="12" x2="9" y2="12"></line>
                                    </svg>
                                    Logout
                                </button>
                            </div>
                        )}
                    </div>

                    {/* MIDDLE COLUMN: Asset List */}
                    <div className="asset-list-column">
                        {loadingState === 'loading' && !loadingAssetId && (
                            <div className="loading-state">
                                <div className="spinner"></div>
                                <p>Loading assets...</p>
                            </div>
                        )}

                        {loadingState === 'error' && errorMessage && (
                            <div className="error-state">
                                <p className="error-message">❌ {errorMessage}</p>
                                <button className="retry-button" onClick={loadAvailableAssets}>
                                    🔄 Retry
                                </button>
                            </div>
                        )}

                        {loadingState !== 'loading' && filteredAssets.length === 0 && (
                            <div className="empty-state">
                                <p>📭 No assets found</p>
                                {searchQuery && <p className="hint">Try adjusting your search</p>}
                            </div>
                        )}

                        {filteredAssets.map((asset) => (
                            <div
                                key={asset.id}
                                className={`asset-item ${selectedAsset?.id === asset.id ? 'selected' : ''}`}
                                onClick={() => setSelectedAsset(asset)}
                            >
                                <div className="asset-item-header">
                                    <span className="asset-icon">{getCategoryIcon(asset.category)}</span>
                                    <h4 className="asset-name">{asset.name}</h4>
                                    {getStatusBadge(asset)}
                                </div>
                                <p className="asset-description">{asset.description}</p>
                                <div className="asset-meta">
                                    <span className="asset-author">Author: {asset.author}</span>
                                    <span className="asset-version">v{asset.version}</span>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* RIGHT COLUMN: Preview + Actions */}
                    <div className="asset-preview-column">
                        {!selectedAsset && (
                            <div className="preview-empty">
                                <p>👈 Select an asset to preview</p>
                            </div>
                        )}

                        {selectedAsset && (
                            <>
                                <div className="asset-preview">
                                    <div className="preview-icon">
                                        {getCategoryIcon(selectedAsset.category)}
                                    </div>
                                    <h3>{selectedAsset.name}</h3>
                                    {getStatusBadge(selectedAsset)}

                                    <div className="preview-details">
                                        <div className="detail-row">
                                            <span className="label">Category:</span>
                                            <span className="value">{selectedAsset.category}</span>
                                        </div>
                                        <div className="detail-row">
                                            <span className="label">Purchasers:</span>
                                            <span className="value">{selectedAsset.purchasersCount ?? 0}</span>
                                        </div>
                                        <div className="detail-row">
                                            <span className="label">Author:</span>
                                            <span className="value">{selectedAsset.author}</span>
                                        </div>
                                        <div className="detail-row">
                                            <span className="label">Version:</span>
                                            <span className="value">{selectedAsset.version}</span>
                                        </div>
                                        {selectedAsset.lastUpdated && (
                                            <div className="detail-row">
                                                <span className="label">Last Updated:</span>
                                                <span className="value">{new Date(selectedAsset.lastUpdated).toLocaleString()}</span>
                                            </div>
                                        )}
                                        {selectedAsset.price > 0 && (
                                            <div className="detail-row">
                                                <span className="label">Price:</span>
                                                <span className="value price">${selectedAsset.price}</span>
                                            </div>
                                        )}
                                    </div>

                                    <p className="preview-description">{selectedAsset.description}</p>
                                </div>

                                <div className="preview-actions">
                                    {selectedAsset.isLoaded && userRole !== 'template-admin' && (
                                        <div className="info-box success">
                                            ✅ This asset is currently loaded
                                        </div>
                                    )}
                                    {selectedAsset.isLoaded && userRole === 'template-admin' && (
                                        <div className="info-box success">
                                            ✅ Template basiert auf diesem Asset aktiv
                                        </div>
                                    )}

                                    {loadingState === 'success' && loadingAssetId === selectedAsset.id && (
                                        <div className="info-box success">
                                            ✅ Asset loaded successfully!
                                        </div>
                                    )}

                                    {loadingState === 'error' && loadingAssetId === selectedAsset.id && (
                                        <div className="info-box error">
                                            ❌ {errorMessage}
                                        </div>
                                    )}

                                    {/* SuperAdmin can load ANY asset regardless of price */}
                                    {!selectedAsset.isLoaded && (selectedAsset.price === 0 || userRole === 'superadmin') && (
                                        <button
                                            className="load-button primary"
                                            onClick={() => handleLoadAsset(selectedAsset.id)}
                                            disabled={loadingState === 'loading'}
                                        >
                                            {loadingState === 'loading' && loadingAssetId === selectedAsset.id
                                                ? <><span className="spinner-inline"></span> Loading...</>
                                                : userRole === 'superadmin' && selectedAsset.price > 0
                                                    ? <><LoadIcon size={16} /> Load Premium (Admin)</>
                                                    : userRole === 'template-admin'
                                                        ? <><LoadIcon size={16} /> Template erstellen</>
                                                        : <><LoadIcon size={16} /> Load Asset</>}
                                        </button>
                                    )}

                                    {/* Non-SuperAdmin: Show locked for premium assets */}
                                    {!selectedAsset.isLoaded && selectedAsset.price > 0 && userRole !== 'superadmin' && (
                                        <>
                                            <button
                                                className="load-button locked"
                                                disabled
                                            >
                                                🔒 Premium Asset
                                            </button>
                                            <button
                                                className="purchase-button"
                                                onClick={() => {
                                                    // TODO: Marketplace purchase flow
                                                    alert('Marketplace coming soon!');
                                                }}
                                            >
                                                💳 Purchase for ${selectedAsset.price}
                                            </button>
                                        </>
                                    )}

                                    {selectedAsset.isLoaded && (
                                        <button
                                            className="load-button secondary"
                                            onClick={() => handleUnloadAsset(selectedAsset.id)}
                                            disabled={loadingState === 'loading'}
                                        >
                                            {loadingState === 'loading' && loadingAssetId === selectedAsset.id
                                                ? <><span className="spinner-inline"></span> Unloading...</>
                                                : <><UnloadIcon size={16} /> Unload Asset</>}
                                        </button>
                                    )}

                                    {/* Delete Button: Only for custom assets (category === 'custom')
                                        - SuperAdmin: Immer erlaubt
                                        - Template-Admin: Nur wenn canDeleteAssets Permission gesetzt */}
                                    {selectedAsset.category === 'custom' &&
                                        !selectedAsset.isLoaded &&
                                        (userRole === 'superadmin' ||
                                            (userRole === 'template-admin' && AdminPermissionsService.getInstance().hasPermission('canDeleteAssets'))) && (
                                            <button
                                                className="load-button danger"
                                                onClick={() => handleDeleteAsset(selectedAsset.id)}
                                                disabled={loadingState === 'loading'}
                                            >
                                                {loadingState === 'loading' && loadingAssetId === selectedAsset.id
                                                    ? <><span className="spinner-inline"></span> Deleting...</>
                                                    : <><DeleteIcon size={16} /> Delete Asset</>}
                                            </button>
                                        )}
                                </div>
                            </>
                        )}
                    </div>
                </div>

                {/* ============================================ */}
                {/* FOOTER - REMOVED (only X button in header) */}
                {/* ============================================ */}
            </div>

            {/* ============================================ */}
            {/* CATEGORY MANAGER (SuperAdmin Only) */}
            {/* ============================================ */}
            {userRole === 'superadmin' && (
                <CategoryManager
                    isOpen={isCategoryManagerOpen}
                    onClose={() => setIsCategoryManagerOpen(false)}
                    onSave={handleSaveCategories}
                    initialCategories={categories}
                />
            )}

            <DatabaseWizard
                isOpen={isDatabaseWizardOpen}
                onClose={() => setIsDatabaseWizardOpen(false)}
            />

            {/* PRESET SAVE MODAL (Replaces blocking prompt) */}
            {isPresetPromptOpen && (
                <div
                    className="preset-modal-overlay"
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        backgroundColor: 'rgba(0,0,0,0.7)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 12000
                    }}
                    onClick={(e) => e.stopPropagation()} // Block ALL clicks on overlay
                >
                    <div
                        className="preset-modal-content"
                        style={{
                            backgroundColor: '#2b2b2b',
                            borderRadius: '8px',
                            padding: '24px',
                            width: '420px',
                            maxWidth: '90vw',
                            boxShadow: '0 10px 40px rgba(0,0,0,0.6)',
                            border: '1px solid #444'
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3 style={{ margin: '0 0 16px 0', color: '#4CAF50', fontSize: '1.2rem' }}>✅ Datenbank-Verbindung erfolgreich</h3>
                        <p style={{ marginBottom: '16px', color: '#bbb', fontSize: '0.95rem', lineHeight: 1.5 }}>
                            Dein neues Template wird jetzt erstellt. Die Datenbank-Struktur des Assets wird in deine Zieldatenbank kopiert.
                            <br /><br />
                            <strong>Template Name:</strong>
                        </p>
                        <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', color: '#ddd' }}>Name für dein Template:</label>
                        <input
                            type="text"
                            value={presetNameInput}
                            onChange={(e) => setPresetNameInput(e.target.value)}
                            style={{
                                width: '100%',
                                padding: '10px 12px',
                                backgroundColor: '#1e1e1e',
                                border: '1px solid #555',
                                borderRadius: '4px',
                                color: '#fff',
                                fontSize: '1rem',
                                marginBottom: '20px',
                                boxSizing: 'border-box'
                            }}
                            autoFocus
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') handlePresetSaveConfirm();
                            }}
                        />
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                            <button
                                style={{
                                    padding: '10px 20px',
                                    backgroundColor: '#444',
                                    color: '#ccc',
                                    border: '1px solid #555',
                                    borderRadius: '4px',
                                    cursor: 'pointer',
                                    fontSize: '0.9rem'
                                }}
                                onClick={handlePresetSaveCancel}
                            >
                                Cancel
                            </button>
                            <button
                                style={{
                                    padding: '10px 20px',
                                    backgroundColor: '#0078d4',
                                    color: '#fff',
                                    border: 'none',
                                    borderRadius: '4px',
                                    cursor: 'pointer',
                                    fontSize: '0.9rem',
                                    fontWeight: 500
                                }}
                                onClick={handlePresetSaveConfirm}
                            >
                                Save & Continue
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <style>{`
                /* ===== MODAL OVERLAY (KRITISCH FIX) ===== */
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
                    from {
                        opacity: 0;
                    }
                    to {
                        opacity: 1;
                    }
                }

                .asset-loader-dialog {
                    background: #1e1e1e;
                    border-radius: 12px;
                    width: 95vw;
                    max-width: 1400px;
                    max-height: 90vh;
                    display: flex;
                    flex-direction: column;
                    box-shadow: 0 8px 32px rgba(0,0,0,0.4);
                    color: #e0e0e0;
                    animation: slideUp 0.3s ease-out;
                }

                @keyframes slideUp {
                    from {
                        transform: translateY(20px);
                        opacity: 0;
                    }
                    to {
                        transform: translateY(0);
                        opacity: 1;
                    }
                }

                .asset-loader-content {
                    display: grid;
                    grid-template-columns: 220px 1fr 380px;
                    gap: 20px;
                    padding: 20px;
                    overflow: hidden;
                }

                /* ===== HEADER CLOSE BUTTON ===== */
                .dialog-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 20px 24px;
                    border-bottom: 1px solid #333;
                }

                .dialog-header h2 {
                    margin: 0;
                    font-size: 20px;
                    font-weight: 600;
                }

                .close-button {
                    background: transparent;
                    border: none;
                    color: #aaa;
                    font-size: 24px;
                    cursor: pointer;
                    padding: '0';
                    width: 32px;
                    height: 32px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border-radius: 4px;
                    transition: all 0.2s;
                }

                .close-button:hover {
                    background: #444;
                    color: #fff;
                }

                /* ===== LEFT SIDEBAR ===== */
                .asset-sidebar {
                    display: flex;
                    flex-direction: column;
                    gap: 16px;
                    border-right: 1px solid #333;
                    padding-right: 20px;
                    height: 100%;
                }

                .sidebar-footer {
                    margin-top: auto;
                    padding-top: 16px;
                    border-top: 1px solid #333;
                }

                .logout-button {
                    width: 100%;
                    padding: 10px 12px;
                    background: #3e2a2a;
                    border: 1px solid #5a3a3a;
                    border-radius: 6px;
                    color: #ff8888;
                    cursor: pointer;
                    font-size: 14px;
                    transition: all 0.2s;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 8px;
                }

                .logout-button:hover {
                    background: #5a3a3a;
                    color: #ffaaaa;
                }

                .search-box {
                    margin-bottom: 8px;
                }

                .search-input {
                    width: 100%;
                    padding: 10px 12px;
                    background: #2a2a2a;
                    border: 1px solid #444;
                    border-radius: 6px;
                    color: #e0e0e0;
                    font-size: 14px;
                }

                .search-input:focus {
                    outline: none;
                    border-color: #007acc;
                }

                .category-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 12px;
                }

                .category-filter h3 {
                    font-size: 14px;
                    font-weight: 600;
                    margin: 0;
                    color: #aaa;
                    text-transform: uppercase;
                }

                .manage-categories-button {
                    background: transparent;
                    border: 1px solid #444;
                    border-radius: 4px;
                    color: #aaa;
                    font-size: 16px;
                    cursor: pointer;
                    padding: 4px 8px;
                    transition: all 0.2s;
                }

                .manage-categories-button:hover {
                    background: #2a2a2a;
                    border-color: #007acc;
                    color: #007acc;
                }

                .category-button {
                    width: 100%;
                    padding: 10px 12px;
                    background: transparent;
                    border: none;
                    border-radius: 6px;
                    color: #e0e0e0;
                    text-align: left;
                    cursor: pointer;
                    font-size: 14px;
                    transition: all 0.2s;
                    margin-bottom: 4px;
                }

                .category-button:hover {
                    background: #2a2a2a;
                }

                .category-button.active {
                    background: #007acc;
                    color: white;
                    font-weight: 600;
                }

                /* ===== MIDDLE COLUMN: Asset List ===== */
                .asset-list-column {
                    overflow-y: auto;
                    padding-right: 12px;
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                }

                .asset-item {
                    background: #252525;
                    border: 2px solid transparent;
                    border-radius: 8px;
                    padding: 16px;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .asset-item:hover {
                    background: #2a2a2a;
                    border-color: #444;
                }

                .asset-item.selected {
                    border-color: #007acc;
                    background: #1a3a52;
                }

                .asset-item-header {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    margin-bottom: 8px;
                }

                .asset-icon {
                    font-size: 28px;
                }

                .asset-name {
                    flex: 1;
                    font-size: 16px;
                    font-weight: 600;
                    margin: 0;
                }

                .asset-badge {
                    padding: 4px 10px;
                    border-radius: 12px;
                    font-size: 12px;
                    font-weight: 600;
                    white-space: nowrap;
                }

                .asset-badge.loaded {
                    background: #2d5f2d;
                    color: #90ee90;
                }

                .asset-badge.available {
                    background: #2d4a5f;
                    color: #87ceeb;
                }

                .asset-badge.locked {
                    background: #5f2d2d;
                    color: #ffb3b3;
                }

                .asset-description {
                    font-size: 14px;
                    color: #aaa;
                    margin: 8px 0;
                }

                .asset-meta {
                    display: flex;
                    justify-content: space-between;
                    font-size: 12px;
                    color: #888;
                    margin-top: 8px;
                }

                /* ===== RIGHT COLUMN: Preview ===== */
                .asset-preview-column {
                    display: flex;
                    flex-direction: column;
                    gap: 20px;
                    border-left: 1px solid #333;
                    padding-left: 20px;
                }

                .preview-empty {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    height: 100%;
                    color: #666;
                    font-size: 16px;
                    text-align: center;
                }

                .asset-preview {
                    background: #252525;
                    border-radius: 8px;
                    padding: 24px;
                    text-align: center;
                }

                .preview-icon {
                    font-size: 64px;
                    margin-bottom: 16px;
                }

                .asset-preview h3 {
                    font-size: 20px;
                    margin: 12px 0;
                }

                .preview-details {
                    margin: 20px 0;
                    text-align: left;
                }

                .detail-row {
                    display: flex;
                    justify-content: space-between;
                    padding: 8px 0;
                    border-bottom: 1px solid #333;
                }

                .detail-row .label {
                    color: #888;
                    font-size: 14px;
                }

                .detail-row .value {
                    color: #e0e0e0;
                    font-weight: 600;
                    font-size: 14px;
                }

                .detail-row .value.price {
                    color: #90ee90;
                }

                .preview-description {
                    font-size: 14px;
                    color: #aaa;
                    margin-top: 16px;
                    text-align: left;
                }

                .preview-actions {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                }

                .info-box {
                    padding: 12px;
                    border-radius: 6px;
                    font-size: 14px;
                    font-weight: 600;
                }

                .info-box.success {
                    background: #2d5f2d;
                    color: #90ee90;
                }

                .info-box.error {
                    background: #5f2d2d;
                    color: #ffb3b3;
                }

                .load-button {
                    padding: 14px 20px;
                    border: none;
                    border-radius: 8px;
                    font-size: 16px;
                    font-weight: 600;
                    cursor: pointer;
                    transition: all 0.2s;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 8px;
                }

                .load-button svg {
                    flex-shrink: 0;
                }

                .load-button.primary {
                    background: #007acc;
                    color: white;
                }

                .load-button.primary:hover:not(:disabled) {
                    background: #005a9e;
                }

                .load-button.secondary {
                    background: #444;
                    color: #e0e0e0;
                }

                .load-button.secondary:hover:not(:disabled) {
                    background: #555;
                }

                .load-button.locked {
                    background: #5f2d2d;
                    color: #ffb3b3;
                    cursor: not-allowed;
                }

                .load-button.danger {
                    background: #c62828;
                    color: white;
                }

                .load-button.danger:hover:not(:disabled) {
                    background: #b71c1c;
                }

                .load-button:disabled {
                    opacity: 0.6;
                    cursor: not-allowed;
                }

                .spinner-inline {
                    width: 16px;
                    height: 16px;
                    border: 2px solid rgba(255, 255, 255, 0.3);
                    border-top-color: white;
                    border-radius: 50%;
                    animation: spin 0.8s linear infinite;
                }

                @keyframes spin {
                    to { transform: rotate(360deg); }
                }

                .purchase-button {
                    padding: 14px 20px;
                    border: 2px solid #90ee90;
                    background: transparent;
                    border-radius: 8px;
                    color: #90ee90;
                    font-size: 16px;
                    font-weight: 600;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .purchase-button:hover {
                    background: #2d5f2d;
                }

                /* ===== LOADING/ERROR STATES ===== */
                .loading-state, .error-state, .empty-state {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    height: 300px;
                    color: #888;
                }

                .spinner {
                    border: 4px solid #333;
                    border-top: 4px solid #007acc;
                    border-radius: 50%;
                    width: 40px;
                    height: 40px;
                    animation: spin 1s linear infinite;
                    margin-bottom: 16px;
                }

                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }

                .retry-button {
                    padding: 10px 20px;
                    background: #007acc;
                    border: none;
                    border-radius: 6px;
                    color: white;
                    cursor: pointer;
                    margin-top: 12px;
                }

                .empty-state .hint {
                    font-size: 12px;
                    color: #666;
                    margin-top: 8px;
                }

                /* ===== SCROLLBAR STYLING ===== */
                .asset-list-column::-webkit-scrollbar {
                    width: 8px;
                }

                .asset-list-column::-webkit-scrollbar-track {
                    background: #1e1e1e;
                }

                .asset-list-column::-webkit-scrollbar-thumb {
                    background: #444;
                    border-radius: 4px;
                }

                .asset-list-column::-webkit-scrollbar-thumb:hover {
                    background: #555;
                }
            `}</style>
        </div>
    );
};

/**
 * useLogicGraphState - State Management Hook für LogicGraphPanel
 * 
 * DEBUG-PFLICHT-BLOCK
 */
import React, { useState, useRef, useMemo } from 'react';
import type { Graph } from '../../../graph/Graph';
import { DataflowServiceRegistry } from '../../admin/dataflow-debugging/DataflowServiceRegistry';

declare global {
  interface Window {
    __DEBUG_HOOK_LOGIC_GRAPH_STATE__?: boolean;
    __TRIGGER_HOOK_LOGIC_GRAPH_STATE__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_HOOK_LOGIC_GRAPH_STATE__ ?? false;

// Register trigger callback
if (typeof window !== 'undefined') {
  DataflowServiceRegistry.registerTriggerCallback('hook-logic-graph-state', () => {
    console.log('[useLogicGraphState] 🎯 TRIGGERED - React Hook for state management');
  });
}

/**
 * EXECUTION FLOW:
 * 
 *   [Hook Initialization]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ useState() x30+         │ → Initialize all state variables
 *   │ - Graph state           │ → nodeCount, connectionCount, layoutRevision
 *   │ - Selection state       │ → selectedConnectionId
 *   │ - Layout state          │ → selectedLayout, showConfirmClear
 *   │ - Context Menu          │ → canvasMenu
 *   │ - Box Select            │ → boxSelectState
 *   │ - Toast/Message         │ → overlapMessage, showSuccessToast
 *   │ - Dialogs               │ → showSaveDialog, showLoadDialog, etc.
 *   │ - Form state            │ → saveName, saveDescription, etc.
 *   │ - Settings              │ → hotkeyHintsEnabled
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ useRef() x2             │ → skipNextCanvasClickClearRef, svgRef
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ useMemo()               │ → Return memoized state object
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - Consolidated state management (30+ useState)
 * - Memoized return object (prevents unnecessary re-renders)
 * - localStorage integration (hotkeyHintsEnabled, showClearConfirm)
 * - Phase 2, Step 2.2: Reduces LogicGraphPanel.tsx by ~200 lines
 */

export interface LogicGraphState {
    // Graph state
    nodeCount: number;
    setNodeCount: (count: number) => void;
    connectionCount: number;
    setConnectionCount: (count: number) => void;
    layoutRevision: number;
    setLayoutRevision: React.Dispatch<React.SetStateAction<number>>;
    
    // Selection state
    selectedConnectionId: string | null;
    setSelectedConnectionId: (id: string | null) => void;
    
    // Layout state
    selectedLayout: 'hierarchical' | 'grid' | 'force' | 'circular' | 'ltr';
    setSelectedLayout: (layout: 'hierarchical' | 'grid' | 'force' | 'circular' | 'ltr') => void;
    showConfirmClear: boolean;
    setShowConfirmClear: (show: boolean) => void;
    
    // Context Menu state
    canvasMenu: { open: boolean; x: number; y: number };
    setCanvasMenu: (menu: { open: boolean; x: number; y: number }) => void;
    
    // Box Select state
    boxSelectState: {
        active: boolean;
        startX: number;
        startY: number;
        currentX: number;
        currentY: number;
    };
    setBoxSelectState: React.Dispatch<React.SetStateAction<{
        active: boolean;
        startX: number;
        startY: number;
        currentX: number;
        currentY: number;
    }>>;
    
    // Toast/Message state
    overlapMessage: { show: boolean; text: string };
    setOverlapMessage: (msg: { show: boolean; text: string }) => void;
    showSuccessToast: { show: boolean; message: string };
    setShowSuccessToast: (toast: { show: boolean; message: string }) => void;
    
    // Dialog visibility state
    showSaveDialog: boolean;
    setShowSaveDialog: (show: boolean) => void;
    showLoadDialog: boolean;
    setShowLoadDialog: (show: boolean) => void;
    showCreateGroupDialog: boolean;
    setShowCreateGroupDialog: (show: boolean) => void;
    showRenameGroupDialog: boolean;
    setShowRenameGroupDialog: (show: boolean) => void;
    showDeleteConfirm: { show: boolean; key: string; name: string };
    setShowDeleteConfirm: (confirm: { show: boolean; key: string; name: string }) => void;
    
    // Save/Load dialog form state
    saveName: string;
    setSaveName: (name: string) => void;
    saveDescription: string;
    setSaveDescription: (desc: string) => void;
    isFunction: boolean;
    setIsFunction: (value: boolean) => void;
    isAsset: boolean;
    setIsAsset: (value: boolean) => void;
    selectedGroupId: string | null;
    setSelectedGroupId: (id: string | null) => void;
    
    // Create Group dialog state
    createGroupNodeIds: string[];
    setCreateGroupNodeIds: (ids: string[]) => void;
    newGroupName: string;
    setNewGroupName: (name: string) => void;
    
    // Rename Group dialog state
    renameGroupId: string | null;
    setRenameGroupId: (id: string | null) => void;
    renameGroupName: string;
    setRenameGroupName: (name: string) => void;
    
    // Settings state
    hotkeyHintsEnabled: boolean;
    setHotkeyHintsEnabled: (enabled: boolean) => void;
    
    // Refs
    skipNextCanvasClickClearRef: React.MutableRefObject<boolean>;
    svgRef: React.RefObject<SVGSVGElement | null>;
}

/**
 * Custom hook for managing LogicGraphPanel state
 * Consolidates all useState and useRef declarations
 * 
 * @param graph - Graph instance for initial state
 * @returns Object containing all state variables and setters
 */
export const useLogicGraphState = (graph: Graph): LogicGraphState => {
    // Graph state
    const [nodeCount, setNodeCount] = useState(graph.nodes.size);
    const [connectionCount, setConnectionCount] = useState(graph.connections.size);
    const [layoutRevision, setLayoutRevision] = useState(0);
    
    // Selection state
    const [selectedConnectionId, setSelectedConnectionId] = useState<string | null>(null);
    
    // Layout state
    const [selectedLayout, setSelectedLayout] = useState<'hierarchical' | 'grid' | 'force' | 'circular' | 'ltr'>('hierarchical');
    
    // TODO: Migrate to Database - User Profile Settings with Autosave
    // Currently using localStorage, should be stored in USERS collection as user.settings.ui.showClearConfirm
    // NOTE: This controls whether Clear Button shows CONFIRM DIALOG, NOT whether dialog is visible on startup!
    // Dialog visibility is controlled by setShowConfirmClear(true) in onClear handler
    const [showConfirmClear, setShowConfirmClear] = useState(false); // Dialog always hidden on startup
    
    // Context Menu state
    const [canvasMenu, setCanvasMenu] = useState<{open:boolean; x:number; y:number}>({
        open: false,
        x: 0,
        y: 0,
    });
    
    // Box Select state
    const [boxSelectState, setBoxSelectState] = useState<{
        active: boolean;
        startX: number;
        startY: number;
        currentX: number;
        currentY: number;
    }>({
        active: false,
        startX: 0,
        startY: 0,
        currentX: 0,
        currentY: 0,
    });
    
    // Toast/Message state
    const [overlapMessage, setOverlapMessage] = useState<{show:boolean; text:string}>({
        show: false,
        text: '',
    });
    const [showSuccessToast, setShowSuccessToast] = useState<{show: boolean; message: string}>({
        show: false,
        message: '',
    });
    
    // Dialog visibility state
    const [showSaveDialog, setShowSaveDialog] = useState(false);
    const [showLoadDialog, setShowLoadDialog] = useState(false);
    const [showCreateGroupDialog, setShowCreateGroupDialog] = useState(false);
    const [showRenameGroupDialog, setShowRenameGroupDialog] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState<{show: boolean; key: string; name: string}>({
        show: false,
        key: '',
        name: '',
    });
    
    // Save/Load dialog form state
    const [saveName, setSaveName] = useState('');
    const [saveDescription, setSaveDescription] = useState('');
    const [isFunction, setIsFunction] = useState(false);
    const [isAsset, setIsAsset] = useState(false);
    const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
    
    // Create Group dialog state
    const [createGroupNodeIds, setCreateGroupNodeIds] = useState<string[]>([]);
    const [newGroupName, setNewGroupName] = useState('');
    
    // Rename Group dialog state
    const [renameGroupId, setRenameGroupId] = useState<string | null>(null);
    const [renameGroupName, setRenameGroupName] = useState('');
    
    // Settings state
    const [hotkeyHintsEnabled, setHotkeyHintsEnabled] = useState<boolean>(() => {
        try {
            return localStorage.getItem('settings:hotkey-hints') === 'true';
        } catch {
            return true;
        }
    });
    
    const [showClearConfirm, setShowClearConfirm] = useState<boolean>(() => {
        return localStorage.getItem('settings:show-clear-confirm') !== 'false';
    });
    
    // Refs
    const skipNextCanvasClickClearRef = useRef(false);
    const svgRef = useRef<SVGSVGElement>(null);
    
    // Memoize return object to prevent unnecessary re-renders
    return useMemo(() => ({
        nodeCount,
        setNodeCount,
        connectionCount,
        setConnectionCount,
        layoutRevision,
        setLayoutRevision,
        selectedConnectionId,
        setSelectedConnectionId,
        selectedLayout,
        setSelectedLayout,
        showConfirmClear,
        setShowConfirmClear,
        canvasMenu,
        setCanvasMenu,
        boxSelectState,
        setBoxSelectState,
        overlapMessage,
        setOverlapMessage,
        showSuccessToast,
        setShowSuccessToast,
        showSaveDialog,
        setShowSaveDialog,
        showLoadDialog,
        setShowLoadDialog,
        showCreateGroupDialog,
        setShowCreateGroupDialog,
        showRenameGroupDialog,
        setShowRenameGroupDialog,
        showDeleteConfirm,
        setShowDeleteConfirm,
        saveName,
        setSaveName,
        saveDescription,
        setSaveDescription,
        isFunction,
        setIsFunction,
        isAsset,
        setIsAsset,
        selectedGroupId,
        setSelectedGroupId,
        createGroupNodeIds,
        setCreateGroupNodeIds,
        newGroupName,
        setNewGroupName,
        renameGroupId,
        setRenameGroupId,
        renameGroupName,
        setRenameGroupName,
        hotkeyHintsEnabled,
        setHotkeyHintsEnabled,
        showClearConfirm,
        setShowClearConfirm,
        skipNextCanvasClickClearRef,
        svgRef,
    }), [
        nodeCount,
        connectionCount,
        layoutRevision,
        selectedConnectionId,
        selectedLayout,
        showConfirmClear,
        canvasMenu,
        boxSelectState,
        overlapMessage,
        showSuccessToast,
        showSaveDialog,
        showLoadDialog,
        showCreateGroupDialog,
        showRenameGroupDialog,
        showDeleteConfirm,
        saveName,
        saveDescription,
        isFunction,
        isAsset,
        selectedGroupId,
        createGroupNodeIds,
        newGroupName,
        renameGroupId,
        renameGroupName,
        hotkeyHintsEnabled,
        showClearConfirm,
    ]);
};

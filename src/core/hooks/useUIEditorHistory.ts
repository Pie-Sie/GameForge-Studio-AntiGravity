/**
 * useUIEditorHistory Hook
 * DATAFLOW DEBUG: ui-editor-history
 * 
 * Provides automatic Undo/Redo tracking for UI Editor layout changes.
 * Integrates with CommandManager for global undo/redo stack.
 */

import { useCallback, useRef, useEffect } from 'react';
import { CommandManager } from '../commands/CommandManager';
import { ICommand } from '../commands/ICommand';
import { SectionData } from '../ui/UIEditorPanel';
import { EventBus } from '../ecs/EventBus';

// Debug Flags
declare global {
    interface Window {
        __DEBUG_UI_EDITOR_HISTORY__?: boolean;
    }
}
const DEBUG = () => window.__DEBUG_UI_EDITOR_HISTORY__ ?? false;

/**
 * Generic Layout Change Command
 * Captures before/after state for any layout modification
 */
class LayoutChangeCommand implements ICommand {
    private beforeLayout: SectionData[];
    private afterLayout: SectionData[];
    private setLayout: (layout: SectionData[]) => void;
    private description: string;

    constructor(
        beforeLayout: SectionData[],
        afterLayout: SectionData[],
        setLayout: (layout: SectionData[]) => void,
        description: string
    ) {
        // Deep clone to prevent reference issues
        this.beforeLayout = JSON.parse(JSON.stringify(beforeLayout));
        this.afterLayout = JSON.parse(JSON.stringify(afterLayout));
        this.setLayout = setLayout;
        this.description = description;
    }

    execute(): void {
        if (DEBUG()) {
            console.log(`[UIEditorHistory] Execute: ${this.description}`);
        }
        this.setLayout(this.afterLayout);
        EventBus.getInstance().publish('ui-editor:layout-changed', { 
            action: 'execute',
            description: this.description 
        });
    }

    undo(): void {
        if (DEBUG()) {
            console.log(`[UIEditorHistory] Undo: ${this.description}`);
        }
        this.setLayout(this.beforeLayout);
        EventBus.getInstance().publish('ui-editor:layout-changed', { 
            action: 'undo',
            description: this.description 
        });
    }

    redo(): void {
        if (DEBUG()) {
            console.log(`[UIEditorHistory] Redo: ${this.description}`);
        }
        this.setLayout(this.afterLayout);
        EventBus.getInstance().publish('ui-editor:layout-changed', { 
            action: 'redo',
            description: this.description 
        });
    }
}

interface UseUIEditorHistoryOptions {
    /** Current layout state */
    layout: SectionData[];
    /** Direct setter for layout (bypasses command system - used internally) */
    setLayoutDirect: (layout: SectionData[]) => void;
    /** Enable/disable history tracking */
    enabled?: boolean;
}

interface UseUIEditorHistoryReturn {
    /**
     * Wrap layout changes with this function to enable undo/redo
     * @param newLayout The new layout after the change
     * @param description Human-readable description of the change
     */
    trackChange: (newLayout: SectionData[], description: string) => void;
    
    /** Check if undo is available */
    canUndo: () => boolean;
    
    /** Check if redo is available */
    canRedo: () => boolean;
    
    /** Undo last change */
    undo: () => void;
    
    /** Redo last undone change */
    redo: () => void;
    
    /** Clear history stack */
    clearHistory: () => void;
}

/**
 * Hook to track UI Editor layout changes with undo/redo support
 */
export function useUIEditorHistory({
    layout,
    setLayoutDirect,
    enabled = true
}: UseUIEditorHistoryOptions): UseUIEditorHistoryReturn {
    // Store the last known layout to detect changes
    const lastLayoutRef = useRef<SectionData[]>(layout);
    const commandManager = CommandManager.getInstance();
    
    // Update last layout ref when layout changes externally
    useEffect(() => {
        lastLayoutRef.current = layout;
    }, [layout]);

    const trackChange = useCallback((newLayout: SectionData[], description: string) => {
        if (!enabled) {
            setLayoutDirect(newLayout);
            return;
        }

        const beforeLayout = lastLayoutRef.current;
        
        // Skip if no actual change
        if (JSON.stringify(beforeLayout) === JSON.stringify(newLayout)) {
            if (DEBUG()) {
                console.log('[UIEditorHistory] Skipped: No actual change detected');
            }
            return;
        }

        const command = new LayoutChangeCommand(
            beforeLayout,
            newLayout,
            setLayoutDirect,
            description
        );

        // Execute and register with CommandManager
        commandManager.executeCommand(command);
        
        // Update ref
        lastLayoutRef.current = newLayout;

        if (DEBUG()) {
            console.log(`[UIEditorHistory] Tracked: ${description}`, {
                beforeSections: beforeLayout.length,
                afterSections: newLayout.length
            });
        }
    }, [enabled, setLayoutDirect, commandManager]);

    const canUndo = useCallback(() => commandManager.canUndo(), [commandManager]);
    const canRedo = useCallback(() => commandManager.canRedo(), [commandManager]);
    const undo = useCallback(() => commandManager.undo(), [commandManager]);
    const redo = useCallback(() => commandManager.redo(), [commandManager]);
    const clearHistory = useCallback(() => commandManager.clear(), [commandManager]);

    return {
        trackChange,
        canUndo,
        canRedo,
        undo,
        redo,
        clearHistory
    };
}

export default useUIEditorHistory;

/**
 * UIEditorCommands.ts
 * 
 * DATAFLOW DEBUG: ui-editor-commands
 * 
 * Command Pattern Implementation für UI Editor Undo/Redo.
 * Ermöglicht das Rückgängigmachen und Wiederholen von Layout-Änderungen.
 * 
 * ============================================
 * ASCII EXECUTION FLOW
 * ============================================
 * 
 *   ┌─────────────────────────────────────────────────────────────────┐
 *   │                    UI EDITOR COMMAND FLOW                       │
 *   ├─────────────────────────────────────────────────────────────────┤
 *   │                                                                 │
 *   │  User Action (Add/Delete/Move/Update)                          │
 *   │           │                                                     │
 *   │           ▼                                                     │
 *   │  ┌─────────────────┐                                           │
 *   │  │ Create Command  │  ← Captures before/after state            │
 *   │  └────────┬────────┘                                           │
 *   │           │                                                     │
 *   │           ▼                                                     │
 *   │  ┌─────────────────┐                                           │
 *   │  │ CommandManager  │  ← executeCommand(cmd)                    │
 *   │  │ .executeCommand │                                           │
 *   │  └────────┬────────┘                                           │
 *   │           │                                                     │
 *   │           ├────────► undoStack.push(cmd)                       │
 *   │           │                                                     │
 *   │           ▼                                                     │
 *   │  ┌─────────────────┐                                           │
 *   │  │ onLayoutChange  │  ← Apply new layout state                 │
 *   │  └────────┬────────┘                                           │
 *   │           │                                                     │
 *   │           ▼                                                     │
 *   │  EventBus.publish('command:executed')                          │
 *   │                                                                 │
 *   │  ═══════════════════════════════════════════════════════════   │
 *   │                                                                 │
 *   │  UNDO (Ctrl+Z):                                                │
 *   │  CommandManager.undo() → cmd.undo() → restore previousLayout   │
 *   │                                                                 │
 *   │  REDO (Ctrl+Y):                                                │
 *   │  CommandManager.redo() → cmd.execute() → apply newLayout       │
 *   │                                                                 │
 *   └─────────────────────────────────────────────────────────────────┘
 * 
 * @version 1.0.0
 * @date 2025-12-03
 * @phase 1.5 - Asset Foundation
 */

import { ICommand } from './ICommand';
import { SectionData, WidgetData, ColumnData } from '../ui/UIEditorPanel';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

// ============================================
// DEBUG FLAGS
// ============================================
declare global {
    interface Window {
        __DEBUG_UI_EDITOR_COMMANDS__?: boolean;
        __TRIGGER_UI_EDITOR_COMMANDS__?: boolean;
    }
}

const DEBUG = () => window.__DEBUG_UI_EDITOR_COMMANDS__ ?? false;

// ============================================
// DATAFLOW DEBUG REGISTRATION
// ============================================
DataflowServiceRegistry.registerTriggerCallback('ui-editor-commands', () => {
    console.log('[UIEditorCommands] 🎯 TRIGGERED - Module loaded', {
        timestamp: new Date().toISOString(),
        availableCommands: [
            'AddSectionCommand',
            'RemoveSectionCommand',
            'UpdateSectionCommand',
            'AddWidgetCommand',
            'RemoveWidgetCommand',
            'UpdateWidgetPropsCommand',
            'MoveWidgetCommand',
            'BatchLayoutCommand'
        ]
    });
});

// ============================================
// TYPE DEFINITIONS
// ============================================

/**
 * Callback type for applying layout changes.
 * Used by commands to update the actual layout state.
 */
export type LayoutChangeCallback = (newLayout: SectionData[]) => void;

/**
 * Deep clone utility for layout data
 */
function deepCloneLayout(layout: SectionData[]): SectionData[] {
    return JSON.parse(JSON.stringify(layout));
}

// ============================================
// ADD SECTION COMMAND
// ============================================

/**
 * Command to add a new section to the layout.
 */
export class AddSectionCommand implements ICommand {
    private previousLayout: SectionData[];
    private newLayout: SectionData[];
    private onLayoutChange: LayoutChangeCallback;
    private sectionId: string;

    constructor(
        currentLayout: SectionData[],
        newSection: SectionData,
        position: 'start' | 'end' | number,
        onLayoutChange: LayoutChangeCallback
    ) {
        this.previousLayout = deepCloneLayout(currentLayout);
        this.onLayoutChange = onLayoutChange;
        this.sectionId = newSection.id;

        // Create new layout with section inserted
        const clonedLayout = deepCloneLayout(currentLayout);
        if (position === 'start') {
            clonedLayout.unshift(newSection);
        } else if (position === 'end') {
            clonedLayout.push(newSection);
        } else {
            clonedLayout.splice(position, 0, newSection);
        }
        this.newLayout = clonedLayout;

        if (DEBUG()) {
            console.log('[AddSectionCommand] Created:', {
                sectionId: this.sectionId,
                position,
                previousCount: this.previousLayout.length,
                newCount: this.newLayout.length
            });
        }
    }

    execute(): void {
        if (DEBUG()) console.log('[AddSectionCommand] execute():', this.sectionId);
        this.onLayoutChange(this.newLayout);
    }

    undo(): void {
        if (DEBUG()) console.log('[AddSectionCommand] undo():', this.sectionId);
        this.onLayoutChange(this.previousLayout);
    }
}

// ============================================
// REMOVE SECTION COMMAND
// ============================================

/**
 * Command to remove a section from the layout.
 */
export class RemoveSectionCommand implements ICommand {
    private previousLayout: SectionData[];
    private newLayout: SectionData[];
    private onLayoutChange: LayoutChangeCallback;
    private sectionId: string;

    constructor(
        currentLayout: SectionData[],
        sectionId: string,
        onLayoutChange: LayoutChangeCallback
    ) {
        this.previousLayout = deepCloneLayout(currentLayout);
        this.onLayoutChange = onLayoutChange;
        this.sectionId = sectionId;
        this.newLayout = deepCloneLayout(currentLayout).filter(s => s.id !== sectionId);

        if (DEBUG()) {
            console.log('[RemoveSectionCommand] Created:', {
                sectionId,
                previousCount: this.previousLayout.length,
                newCount: this.newLayout.length
            });
        }
    }

    execute(): void {
        if (DEBUG()) console.log('[RemoveSectionCommand] execute():', this.sectionId);
        this.onLayoutChange(this.newLayout);
    }

    undo(): void {
        if (DEBUG()) console.log('[RemoveSectionCommand] undo():', this.sectionId);
        this.onLayoutChange(this.previousLayout);
    }
}

// ============================================
// UPDATE SECTION COMMAND
// ============================================

/**
 * Command to update section properties.
 */
export class UpdateSectionCommand implements ICommand {
    private previousLayout: SectionData[];
    private newLayout: SectionData[];
    private onLayoutChange: LayoutChangeCallback;
    private sectionId: string;
    private propName: string;

    constructor(
        currentLayout: SectionData[],
        sectionId: string,
        propName: string,
        newValue: any,
        onLayoutChange: LayoutChangeCallback
    ) {
        this.previousLayout = deepCloneLayout(currentLayout);
        this.onLayoutChange = onLayoutChange;
        this.sectionId = sectionId;
        this.propName = propName;

        // Apply update recursively
        this.newLayout = this.updateSectionRecursively(
            deepCloneLayout(currentLayout),
            sectionId,
            propName,
            newValue
        );

        if (DEBUG()) {
            console.log('[UpdateSectionCommand] Created:', {
                sectionId,
                propName,
                newValue
            });
        }
    }

    private updateSectionRecursively(
        items: SectionData[],
        targetId: string,
        propName: string,
        value: any
    ): SectionData[] {
        return items.map(section => {
            if (section.id === targetId) {
                return { ...section, [propName]: value };
            }
            // Check nested sections in columns
            const updatedColumns = section.columns.map(col => ({
                ...col,
                widgets: col.widgets.map(item => {
                    if (!('componentType' in item) && (item as SectionData).id === targetId) {
                        return { ...item, [propName]: value };
                    }
                    return item;
                })
            }));
            return { ...section, columns: updatedColumns };
        });
    }

    execute(): void {
        if (DEBUG()) console.log('[UpdateSectionCommand] execute():', this.sectionId, this.propName);
        this.onLayoutChange(this.newLayout);
    }

    undo(): void {
        if (DEBUG()) console.log('[UpdateSectionCommand] undo():', this.sectionId, this.propName);
        this.onLayoutChange(this.previousLayout);
    }
}

// ============================================
// ADD WIDGET COMMAND
// ============================================

/**
 * Command to add a widget to a section column.
 */
export class AddWidgetCommand implements ICommand {
    private previousLayout: SectionData[];
    private newLayout: SectionData[];
    private onLayoutChange: LayoutChangeCallback;
    private widgetId: string;

    constructor(
        currentLayout: SectionData[],
        sectionId: string,
        columnIndex: number,
        widget: WidgetData,
        insertIndex: number,
        onLayoutChange: LayoutChangeCallback
    ) {
        this.previousLayout = deepCloneLayout(currentLayout);
        this.onLayoutChange = onLayoutChange;
        this.widgetId = widget.id;

        const clonedLayout = deepCloneLayout(currentLayout);
        const section = clonedLayout.find(s => s.id === sectionId);
        if (section && section.columns[columnIndex]) {
            section.columns[columnIndex].widgets.splice(insertIndex, 0, widget);
        }
        this.newLayout = clonedLayout;

        if (DEBUG()) {
            console.log('[AddWidgetCommand] Created:', {
                widgetId: this.widgetId,
                sectionId,
                columnIndex,
                insertIndex
            });
        }
    }

    execute(): void {
        if (DEBUG()) console.log('[AddWidgetCommand] execute():', this.widgetId);
        this.onLayoutChange(this.newLayout);
    }

    undo(): void {
        if (DEBUG()) console.log('[AddWidgetCommand] undo():', this.widgetId);
        this.onLayoutChange(this.previousLayout);
    }
}

// ============================================
// REMOVE WIDGET COMMAND
// ============================================

/**
 * Command to remove a widget from the layout.
 */
export class RemoveWidgetCommand implements ICommand {
    private previousLayout: SectionData[];
    private newLayout: SectionData[];
    private onLayoutChange: LayoutChangeCallback;
    private widgetId: string;

    constructor(
        currentLayout: SectionData[],
        widgetId: string,
        onLayoutChange: LayoutChangeCallback
    ) {
        this.previousLayout = deepCloneLayout(currentLayout);
        this.onLayoutChange = onLayoutChange;
        this.widgetId = widgetId;

        this.newLayout = this.removeWidgetRecursively(deepCloneLayout(currentLayout), widgetId);

        if (DEBUG()) {
            console.log('[RemoveWidgetCommand] Created:', { widgetId });
        }
    }

    private removeWidgetRecursively(sections: SectionData[], widgetId: string): SectionData[] {
        return sections.map(section => ({
            ...section,
            columns: section.columns.map(col => ({
                ...col,
                widgets: col.widgets.filter(w => {
                    if ('componentType' in w) {
                        return (w as WidgetData).id !== widgetId;
                    }
                    return true;
                })
            }))
        }));
    }

    execute(): void {
        if (DEBUG()) console.log('[RemoveWidgetCommand] execute():', this.widgetId);
        this.onLayoutChange(this.newLayout);
    }

    undo(): void {
        if (DEBUG()) console.log('[RemoveWidgetCommand] undo():', this.widgetId);
        this.onLayoutChange(this.previousLayout);
    }
}

// ============================================
// UPDATE WIDGET PROPS COMMAND
// ============================================

/**
 * Command to update widget properties.
 */
export class UpdateWidgetPropsCommand implements ICommand {
    private previousLayout: SectionData[];
    private newLayout: SectionData[];
    private onLayoutChange: LayoutChangeCallback;
    private widgetId: string;
    private propName: string;

    constructor(
        currentLayout: SectionData[],
        widgetId: string,
        propName: string,
        newValue: any,
        onLayoutChange: LayoutChangeCallback
    ) {
        this.previousLayout = deepCloneLayout(currentLayout);
        this.onLayoutChange = onLayoutChange;
        this.widgetId = widgetId;
        this.propName = propName;

        this.newLayout = this.updateWidgetRecursively(
            deepCloneLayout(currentLayout),
            widgetId,
            propName,
            newValue
        );

        if (DEBUG()) {
            console.log('[UpdateWidgetPropsCommand] Created:', {
                widgetId,
                propName,
                newValue
            });
        }
    }

    private updateWidgetRecursively(
        sections: SectionData[],
        widgetId: string,
        propName: string,
        value: any
    ): SectionData[] {
        return sections.map(section => ({
            ...section,
            columns: section.columns.map(col => ({
                ...col,
                widgets: col.widgets.map(item => {
                    if ('componentType' in item && (item as WidgetData).id === widgetId) {
                        const widget = item as WidgetData;
                        // Handle nested props (e.g., 'props.label' or 'styles.color')
                        if (propName.startsWith('props.')) {
                            const key = propName.replace('props.', '');
                            return {
                                ...widget,
                                props: { ...widget.props, [key]: value }
                            };
                        } else if (propName.startsWith('styles.')) {
                            const key = propName.replace('styles.', '');
                            return {
                                ...widget,
                                styles: { ...widget.styles, [key]: value }
                            };
                        }
                        return { ...widget, [propName]: value };
                    }
                    return item;
                })
            }))
        }));
    }

    execute(): void {
        if (DEBUG()) console.log('[UpdateWidgetPropsCommand] execute():', this.widgetId, this.propName);
        this.onLayoutChange(this.newLayout);
    }

    undo(): void {
        if (DEBUG()) console.log('[UpdateWidgetPropsCommand] undo():', this.widgetId, this.propName);
        this.onLayoutChange(this.previousLayout);
    }
}

// ============================================
// MOVE WIDGET COMMAND
// ============================================

/**
 * Command to move a widget between sections/columns.
 */
export class MoveWidgetCommand implements ICommand {
    private previousLayout: SectionData[];
    private newLayout: SectionData[];
    private onLayoutChange: LayoutChangeCallback;
    private widgetId: string;

    constructor(
        currentLayout: SectionData[],
        widgetId: string,
        targetSectionId: string,
        targetColumnIndex: number,
        targetInsertIndex: number,
        onLayoutChange: LayoutChangeCallback
    ) {
        this.previousLayout = deepCloneLayout(currentLayout);
        this.onLayoutChange = onLayoutChange;
        this.widgetId = widgetId;

        // First find and remove widget, then insert at target
        let widget: WidgetData | null = null;
        let clonedLayout = deepCloneLayout(currentLayout);

        // Find and remove widget
        for (const section of clonedLayout) {
            for (const col of section.columns) {
                const idx = col.widgets.findIndex(w => 
                    'componentType' in w && (w as WidgetData).id === widgetId
                );
                if (idx !== -1) {
                    widget = col.widgets[idx] as WidgetData;
                    col.widgets.splice(idx, 1);
                    break;
                }
            }
            if (widget) break;
        }

        // Insert at target position
        if (widget) {
            const targetSection = clonedLayout.find(s => s.id === targetSectionId);
            if (targetSection && targetSection.columns[targetColumnIndex]) {
                targetSection.columns[targetColumnIndex].widgets.splice(
                    targetInsertIndex,
                    0,
                    widget
                );
            }
        }

        this.newLayout = clonedLayout;

        if (DEBUG()) {
            console.log('[MoveWidgetCommand] Created:', {
                widgetId,
                targetSectionId,
                targetColumnIndex,
                targetInsertIndex
            });
        }
    }

    execute(): void {
        if (DEBUG()) console.log('[MoveWidgetCommand] execute():', this.widgetId);
        this.onLayoutChange(this.newLayout);
    }

    undo(): void {
        if (DEBUG()) console.log('[MoveWidgetCommand] undo():', this.widgetId);
        this.onLayoutChange(this.previousLayout);
    }
}

// ============================================
// BATCH LAYOUT COMMAND
// ============================================

/**
 * Command to apply a complete layout change (for complex operations).
 * Useful when multiple changes need to be treated as a single undo step.
 */
export class BatchLayoutCommand implements ICommand {
    private previousLayout: SectionData[];
    private newLayout: SectionData[];
    private onLayoutChange: LayoutChangeCallback;
    private description: string;

    constructor(
        previousLayout: SectionData[],
        newLayout: SectionData[],
        onLayoutChange: LayoutChangeCallback,
        description: string = 'Batch layout change'
    ) {
        this.previousLayout = deepCloneLayout(previousLayout);
        this.newLayout = deepCloneLayout(newLayout);
        this.onLayoutChange = onLayoutChange;
        this.description = description;

        if (DEBUG()) {
            console.log('[BatchLayoutCommand] Created:', {
                description,
                previousSections: this.previousLayout.length,
                newSections: this.newLayout.length
            });
        }
    }

    execute(): void {
        if (DEBUG()) console.log('[BatchLayoutCommand] execute():', this.description);
        this.onLayoutChange(this.newLayout);
    }

    undo(): void {
        if (DEBUG()) console.log('[BatchLayoutCommand] undo():', this.description);
        this.onLayoutChange(this.previousLayout);
    }
}

// ============================================
// HELPER: Create command for common operations
// ============================================

/**
 * Factory functions to create commands with proper typing.
 */
export const UIEditorCommandFactory = {
    addSection: (
        layout: SectionData[],
        section: SectionData,
        position: 'start' | 'end' | number,
        onChange: LayoutChangeCallback
    ) => new AddSectionCommand(layout, section, position, onChange),

    removeSection: (
        layout: SectionData[],
        sectionId: string,
        onChange: LayoutChangeCallback
    ) => new RemoveSectionCommand(layout, sectionId, onChange),

    updateSection: (
        layout: SectionData[],
        sectionId: string,
        propName: string,
        value: any,
        onChange: LayoutChangeCallback
    ) => new UpdateSectionCommand(layout, sectionId, propName, value, onChange),

    addWidget: (
        layout: SectionData[],
        sectionId: string,
        columnIndex: number,
        widget: WidgetData,
        insertIndex: number,
        onChange: LayoutChangeCallback
    ) => new AddWidgetCommand(layout, sectionId, columnIndex, widget, insertIndex, onChange),

    removeWidget: (
        layout: SectionData[],
        widgetId: string,
        onChange: LayoutChangeCallback
    ) => new RemoveWidgetCommand(layout, widgetId, onChange),

    updateWidgetProps: (
        layout: SectionData[],
        widgetId: string,
        propName: string,
        value: any,
        onChange: LayoutChangeCallback
    ) => new UpdateWidgetPropsCommand(layout, widgetId, propName, value, onChange),

    moveWidget: (
        layout: SectionData[],
        widgetId: string,
        targetSectionId: string,
        targetColumnIndex: number,
        targetInsertIndex: number,
        onChange: LayoutChangeCallback
    ) => new MoveWidgetCommand(layout, widgetId, targetSectionId, targetColumnIndex, targetInsertIndex, onChange),

    batchChange: (
        previousLayout: SectionData[],
        newLayout: SectionData[],
        onChange: LayoutChangeCallback,
        description?: string
    ) => new BatchLayoutCommand(previousLayout, newLayout, onChange, description)
};

/**
 * useTaskListStyles - CSS Custom Property Mapper for TaskListWidget
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_HOOK_TASK_LIST_STYLES__?: boolean;
    __TRIGGER_HOOK_TASK_LIST_STYLES__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_HOOK_TASK_LIST_STYLES__ ?? false;

import React, { useMemo } from 'react';

// Register trigger callback
import { DataflowServiceRegistry } from '../admin/dataflow-debugging/DataflowServiceRegistry';
if (typeof window !== 'undefined') {
  DataflowServiceRegistry.registerTriggerCallback('hook-task-list-styles', () => {
    console.log('[useTaskListStyles] 🎯 TRIGGERED - React Hook for CSS property mapping');
  });
}

/**
 * EXECUTION FLOW:
 * 
 *   [Component Render]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ useMemo()               │ → Check props dependencies
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Props → CSS Vars        │ → Map each prop to --tasklist-* variable
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Return CSSProperties    │ → Ready for style injection
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - Memoized CSS variable generation
 * - ButtonWidget pattern (direct CSS variable injection)
 * - Supports container, title, table, header, row, action button styles
 */

export interface TaskListStyleProps {
    // Container
    containerPadding?: string;
    containerBg?: string;
    borderRadius?: string;
    borderWidth?: string;
    borderColor?: string;

    // Title Typography
    titleColor?: string;
    titleFontSize?: number;
    titleFontWeight?: string | number;
    titleMarginBottom?: string;

    // Table Appearance
    tableBg?: string;
    cellPadding?: string;

    // Header Styles
    headerBg?: string;
    headerTextColor?: string;
    headerFontSize?: number;
    headerFontWeight?: string | number;
    headerBorderWidth?: string;
    headerBorderColor?: string;

    // Row/Cell Styles
    cellTextColor?: string;
    cellFontSize?: number;
    rowBorderWidth?: string;
    rowBorderColor?: string;
    rowHoverBg?: string;

    // Action Buttons
    actionButtonBg?: string;
    actionButtonText?: string;
    actionButtonBorder?: string;
    actionButtonPadding?: string;
    actionButtonRadius?: string;
    actionButtonFontSize?: number;
    actionButtonHoverBg?: string;

    // Delete Button
    deleteButtonBg?: string;
    deleteButtonBorder?: string;
    deleteButtonHoverBg?: string;

    // Status Colors
    errorColor?: string;
    loadingColor?: string;
}

export const useTaskListStyles = (props: TaskListStyleProps): React.CSSProperties => {
    if (DEBUG()) console.log('[useTaskListStyles] Hook called with props:', Object.keys(props));
    
    return useMemo(() => {
        if (DEBUG()) console.log('[useTaskListStyles] useMemo recalculating styles');
        const cssVars: Record<string, string | number> = {};

        // Container
        if (props.containerPadding !== undefined) cssVars['--tasklist-container-padding'] = props.containerPadding;
        if (props.containerBg !== undefined) cssVars['--tasklist-container-bg'] = props.containerBg;
        if (props.borderRadius !== undefined) cssVars['--tasklist-border-radius'] = props.borderRadius;
        if (props.borderWidth !== undefined) cssVars['--tasklist-border-width'] = props.borderWidth;
        if (props.borderColor !== undefined) cssVars['--tasklist-border-color'] = props.borderColor;

        // Title
        if (props.titleColor !== undefined) cssVars['--tasklist-title-color'] = props.titleColor;
        if (props.titleFontSize !== undefined) cssVars['--tasklist-title-font-size'] = `${props.titleFontSize}px`;
        if (props.titleFontWeight !== undefined) cssVars['--tasklist-title-font-weight'] = String(props.titleFontWeight);
        if (props.titleMarginBottom !== undefined) cssVars['--tasklist-title-margin-bottom'] = props.titleMarginBottom;

        // Table
        if (props.tableBg !== undefined) cssVars['--tasklist-table-bg'] = props.tableBg;
        if (props.cellPadding !== undefined) cssVars['--tasklist-cell-padding'] = props.cellPadding;

        // Header
        if (props.headerBg !== undefined) cssVars['--tasklist-header-bg'] = props.headerBg;
        if (props.headerTextColor !== undefined) cssVars['--tasklist-header-text-color'] = props.headerTextColor;
        if (props.headerFontSize !== undefined) cssVars['--tasklist-header-font-size'] = `${props.headerFontSize}px`;
        if (props.headerFontWeight !== undefined) cssVars['--tasklist-header-font-weight'] = String(props.headerFontWeight);
        if (props.headerBorderWidth !== undefined) cssVars['--tasklist-header-border-width'] = props.headerBorderWidth;
        if (props.headerBorderColor !== undefined) cssVars['--tasklist-header-border-color'] = props.headerBorderColor;

        // Rows/Cells
        if (props.cellTextColor !== undefined) cssVars['--tasklist-cell-text-color'] = props.cellTextColor;
        if (props.cellFontSize !== undefined) cssVars['--tasklist-cell-font-size'] = `${props.cellFontSize}px`;
        if (props.rowBorderWidth !== undefined) cssVars['--tasklist-row-border-width'] = props.rowBorderWidth;
        if (props.rowBorderColor !== undefined) cssVars['--tasklist-row-border-color'] = props.rowBorderColor;
        if (props.rowHoverBg !== undefined) cssVars['--tasklist-row-hover-bg'] = props.rowHoverBg;

        // Action Buttons
        if (props.actionButtonBg !== undefined) cssVars['--tasklist-action-button-bg'] = props.actionButtonBg;
        if (props.actionButtonText !== undefined) cssVars['--tasklist-action-button-text'] = props.actionButtonText;
        if (props.actionButtonBorder !== undefined) cssVars['--tasklist-action-button-border'] = props.actionButtonBorder;
        if (props.actionButtonPadding !== undefined) cssVars['--tasklist-action-button-padding'] = props.actionButtonPadding;
        if (props.actionButtonRadius !== undefined) cssVars['--tasklist-action-button-radius'] = props.actionButtonRadius;
        if (props.actionButtonFontSize !== undefined) cssVars['--tasklist-action-button-font-size'] = `${props.actionButtonFontSize}px`;
        if (props.actionButtonHoverBg !== undefined) cssVars['--tasklist-action-button-hover-bg'] = props.actionButtonHoverBg;

        // Delete Button
        if (props.deleteButtonBg !== undefined) cssVars['--tasklist-delete-button-bg'] = props.deleteButtonBg;
        if (props.deleteButtonBorder !== undefined) cssVars['--tasklist-delete-button-border'] = props.deleteButtonBorder;
        if (props.deleteButtonHoverBg !== undefined) cssVars['--tasklist-delete-button-hover-bg'] = props.deleteButtonHoverBg;

        // Status Colors
        if (props.errorColor !== undefined) cssVars['--tasklist-error-color'] = props.errorColor;
        if (props.loadingColor !== undefined) cssVars['--tasklist-loading-color'] = props.loadingColor;

        return cssVars as React.CSSProperties;
    }, [props]);
};

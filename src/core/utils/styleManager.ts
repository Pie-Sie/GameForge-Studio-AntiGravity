/**
 * styleManager.ts - Container Style Management für UI Customization
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_STYLE_MANAGER__?: boolean;
    __TRIGGER_STYLE_MANAGER__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_STYLE_MANAGER__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [Settings Load / Style Update]
 *          │
 *          ▼
 *   ┌──────────────────────────────┐
 *   │ applyAllContainerStyles()   │ → Record<id, ContainerStyle> → iteriert
 *   └──────────┬───────────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ applyContainerStyle()   │ → containerId, styles → DOM element.style
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - STYLEABLE_CONTAINERS: 9 vordefinierte Container-IDs
 * - Dynamische Style-Anwendung (fontSize, color, backgroundColor, fontFamily, padding)
 * - Idempotent (kann beliebig oft aufgerufen werden)
 */

import { ContainerStyle } from '../data/types';

/**
 * Apply inline styles to a container element by ID
 */
export function applyContainerStyle(containerId: string, styles: ContainerStyle) {
    const element = document.getElementById(containerId);
    if (!element) {
        console.warn(`[StyleManager] Container not found: ${containerId}`);
        return;
    }

    if (styles.fontSize) element.style.fontSize = styles.fontSize;
    if (styles.color) element.style.color = styles.color;
    if (styles.backgroundColor) element.style.backgroundColor = styles.backgroundColor;
    if (styles.fontFamily) element.style.fontFamily = styles.fontFamily;
    if (styles.padding) element.style.padding = styles.padding;
}

/**
 * Apply all container styles from settings
 */
export function applyAllContainerStyles(containerStyles: Record<string, ContainerStyle>) {
    Object.entries(containerStyles).forEach(([id, styles]) => {
        applyContainerStyle(id, styles);
    });
}

/**
 * List of styleable containers in the app
 */
export const STYLEABLE_CONTAINERS = [
    { id: 'toolbar', name: 'Toolbar (Kopfzeile)' },
    { id: 'left-sidebar', name: 'Linke Sidebar (Library)' },
    { id: 'right-sidebar', name: 'Rechte Sidebar (Inspector)' },
    { id: 'library-panel', name: 'Library Panel' },
    { id: 'settings-modal', name: 'Settings Dialog' },
    { id: 'load-template-modal', name: 'Load Template Modal' },
    { id: 'ui-editor-container', name: 'UI Editor Bereich' },
    { id: 'logic-graph-container', name: 'Logic Graph Bereich' },
    { id: 'window-editor-container', name: 'Window Editor Bereich' },
] as const;

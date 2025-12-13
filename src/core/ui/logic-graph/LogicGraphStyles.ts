import type { CSSProperties } from 'react';

/**
 * Centralized styles for LogicGraphPanel
 * 
 * Extracted from LogicGraphPanel.tsx to reduce file size
 * and improve maintainability
 * 
 * @module LogicGraphStyles
 */

export const LogicGraphStyles: { [key: string]: CSSProperties } = {
    graphEditor: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: '#1c1c1c',
        color: '#ccc',
    },
    toolbar: {
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        padding: '10px 20px',
        backgroundColor: '#2d2d30',
        borderBottom: '1px solid #3e3e42',
        flexShrink: 0,
    },
    toolbarLabel: {
        color: '#ccc',
        fontSize: '13px',
        fontWeight: 'bold',
        marginRight: '10px',
    },
    layoutButton: {
        padding: '6px 12px',
        backgroundColor: '#0e639c',
        color: '#fff',
        border: 'none',
        borderRadius: '3px',
        cursor: 'pointer',
        fontSize: '12px',
        fontWeight: '500',
        transition: 'background-color 0.2s',
    },
    layoutSelect: {
        backgroundColor: '#1e1e1e',
        color: '#fff',
        border: '1px solid #3e3e42',
        borderRadius: '3px',
        padding: '6px 8px',
        fontSize: '12px'
    },
    layoutApplyButton: {
        padding: '6px 12px',
        backgroundColor: '#0e639c',
        color: '#fff',
        border: 'none',
        borderRadius: '3px',
        cursor: 'pointer',
        fontSize: '12px',
        fontWeight: '500'
    },
    clearButton: {
        padding: '6px 12px',
        backgroundColor: '#a10000',
        color: '#fff',
        border: 'none',
        borderRadius: '3px',
        cursor: 'pointer',
        fontSize: '12px',
        fontWeight: '500',
        marginLeft: 'auto'
    },
    canvasContainer: {
        flex: 1,
        position: 'relative',
        overflow: 'hidden',
    },
    svgCanvas: {
        backgroundColor: '#252526',
        cursor: 'default',
        width: '100%',
        height: '100%',
    },
    confirmOverlay: {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.55)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 12000
    },
    confirmModal: {
        backgroundColor: '#2d2d30',
        border: '1px solid #444',
        borderRadius: '6px',
        width: '420px',
        maxWidth: '90%',
        padding: '24px',
        boxShadow: '0 8px 24px rgba(0,0,0,0.6)',
        color: '#ddd',
        fontSize: '14px'
    },
    confirmTitle: {
        margin: '0 0 12px',
        fontSize: '16px',
        fontWeight: 600,
        color: '#fff'
    },
    confirmText: {
        lineHeight: 1.5,
        margin: '0 0 20px'
    },
    confirmActions: {
        display: 'flex',
        gap: '12px',
        justifyContent: 'flex-end'
    },
    cancelButton: {
        padding: '6px 14px',
        backgroundColor: '#3e3e42',
        color: '#fff',
        border: 'none',
        borderRadius: '4px',
        cursor: 'pointer'
    },
    dangerButton: {
        padding: '6px 14px',
        backgroundColor: '#c62828',
        color: '#fff',
        border: 'none',
        borderRadius: '4px',
        cursor: 'pointer',
        fontWeight: 600
    },
    toggleLabel: {
        color: '#ccc',
        fontSize: '12px',
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
    },
    contextMenu: {
        position: 'relative',
        backgroundColor: '#2d2d30',
        border: '1px solid #3e3e42',
        borderRadius: 6,
        padding: 8,
        color: '#ddd',
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        boxShadow: '0 8px 16px rgba(0,0,0,0.6)'
    },
    contextItem: {
        background: '#3a3a3d',
        color: '#fff',
        border: '1px solid #4a4a4e',
        borderRadius: 4,
        padding: '6px 8px',
        cursor: 'pointer',
        textAlign: 'left',
        fontSize: 12
    },
    textInput: {
        width: '100%',
        backgroundColor: '#1e1e1e',
        color: '#fff',
        border: '1px solid #3e3e42',
        borderRadius: '3px',
        padding: '6px 8px',
        fontSize: '12px'
    },
    layoutDropdown: {
        position: 'absolute',
        top: '100%',
        left: 0,
        marginTop: 4,
        backgroundColor: '#2d2d30',
        border: '1px solid #3e3e42',
        borderRadius: 4,
        minWidth: 180,
        boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
        zIndex: 10000
    },
    layoutDropdownItem: {
        padding: '8px 12px',
        color: '#ddd',
        cursor: 'pointer',
        fontSize: 12,
        transition: 'background-color 0.15s'
    },
    overlapOverlay: {
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        zIndex: 20000,
        pointerEvents: 'none' // Non-blocking
    },
    overlapMessage: {
        backgroundColor: 'rgba(220, 38, 38, 0.95)', // Red background
        color: '#fff',
        padding: '16px 24px',
        borderRadius: 8,
        fontSize: 16,
        fontWeight: 600,
        boxShadow: '0 8px 24px rgba(0,0,0,0.6)',
        textAlign: 'center'
    }
};

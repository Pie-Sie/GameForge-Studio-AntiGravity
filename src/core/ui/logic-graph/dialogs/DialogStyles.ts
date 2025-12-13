import React from 'react';

/**
 * Shared styles for Logic Graph dialogs
 * Consistent with existing LogicGraphPanel styles
 */

export const DialogStyles = {
    // Overlay (fullscreen backdrop)
    overlay: {
        position: 'fixed' as const,
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10000,
    },
    
    // Modal container
    modal: {
        backgroundColor: '#1e1e1e',
        border: '1px solid #3e3e42',
        borderRadius: '6px',
        padding: '24px',
        minWidth: '400px',
        maxWidth: '600px',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)',
    },
    
    // Modal with custom width
    modalCustomWidth: (width: string) => ({
        backgroundColor: '#1e1e1e',
        border: '1px solid #3e3e42',
        borderRadius: '6px',
        padding: '24px',
        width,
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)',
    }),
    
    // Title
    title: {
        fontSize: '18px',
        fontWeight: 600,
        color: '#fff',
        marginBottom: '16px',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
    },
    
    // Form field container
    fieldContainer: {
        display: 'flex',
        flexDirection: 'column' as const,
        gap: '12px',
        marginBottom: '20px',
    },
    
    // Label
    label: {
        display: 'block',
        color: '#ccc',
        fontSize: '12px',
        marginBottom: '4px',
        fontWeight: 500,
    },
    
    // Input
    input: {
        width: '100%',
        padding: '8px',
        backgroundColor: '#1e1e1e',
        color: '#fff',
        border: '1px solid #3e3e42',
        borderRadius: '3px',
        fontSize: '14px',
        fontFamily: 'inherit',
    },
    
    // Textarea
    textarea: {
        width: '100%',
        padding: '8px',
        backgroundColor: '#1e1e1e',
        color: '#fff',
        border: '1px solid #3e3e42',
        borderRadius: '3px',
        fontSize: '14px',
        fontFamily: 'inherit',
        resize: 'vertical' as const,
        minHeight: '80px',
    },
    
    // Checkbox container
    checkboxContainer: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        color: '#ccc',
        fontSize: '13px',
    },
    
    // Info text
    infoText: {
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        color: '#aaa',
        fontSize: '11px',
        marginTop: '8px',
    },
    
    // Warning text
    warningText: {
        color: '#ffaa00',
        fontSize: '12px',
        marginTop: '12px',
        padding: '8px',
        backgroundColor: 'rgba(255, 170, 0, 0.1)',
        borderRadius: '3px',
        border: '1px solid rgba(255, 170, 0, 0.3)',
    },
    
    // Actions (button container)
    actions: {
        display: 'flex',
        gap: '12px',
        justifyContent: 'flex-end',
        marginTop: '20px',
    },
    
    // Cancel button
    cancelButton: {
        backgroundColor: '#3a3a3d',
        color: '#fff',
        border: '1px solid #4a4a4e',
        borderRadius: '4px',
        padding: '8px 16px',
        cursor: 'pointer',
        fontSize: '14px',
        fontWeight: 500,
    },
    
    // Primary button (blue)
    primaryButton: {
        backgroundColor: '#0e639c',
        color: '#fff',
        border: '1px solid #1177bb',
        borderRadius: '4px',
        padding: '8px 16px',
        cursor: 'pointer',
        fontSize: '14px',
        fontWeight: 500,
    },
    
    // Danger button (red)
    dangerButton: {
        backgroundColor: '#a10000',
        color: '#fff',
        border: '1px solid #d10000',
        borderRadius: '4px',
        padding: '8px 16px',
        cursor: 'pointer',
        fontSize: '14px',
        fontWeight: 500,
    },
    
    // Disabled button
    disabledButton: {
        backgroundColor: '#2a2a2d',
        color: '#666',
        border: '1px solid #3a3a3d',
        borderRadius: '4px',
        padding: '8px 16px',
        cursor: 'not-allowed',
        fontSize: '14px',
        fontWeight: 500,
    },
};

/**
 * Helper function to handle keyboard shortcuts in inputs
 * Prevents canvas shortcuts (CTRL+A, Delete) from triggering
 */
export const handleDialogInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    e.stopPropagation();
    
    // Prevent canvas shortcuts
    if ((e.ctrlKey && e.key === 'a') || e.key === 'Delete') {
        e.preventDefault();
        
        // Re-enable text selection for CTRL+A
        if (e.ctrlKey && e.key === 'a') {
            e.currentTarget.select();
        }
    }
};

/**
 * Helper function to trigger submit on Enter key
 */
export const handleDialogInputEnter = (e: React.KeyboardEvent, submitCallback: () => void) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        submitCallback();
    }
};

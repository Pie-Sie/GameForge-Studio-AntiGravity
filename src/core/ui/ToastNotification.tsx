import React, { useState, useEffect } from 'react';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

interface Toast {
    id: string;
    message: string;
    type: ToastType;
    duration: number;
}

interface ToastNotificationProps {
    toasts: Toast[];
    onRemove: (id: string) => void;
}

/**
 * ToastNotification Component
 * 
 * Displays temporary notification messages that auto-dismiss.
 * Replaces intrusive alert() dialogs with non-blocking toasts.
 * 
 * Usage:
 * ```tsx
 * const [toasts, setToasts] = useState<Toast[]>([]);
 * const showToast = (message: string, type: ToastType = 'info', duration = 1500) => {
 *     const toast: Toast = { id: Date.now().toString(), message, type, duration };
 *     setToasts(prev => [...prev, toast]);
 * };
 * ```
 */
const ToastNotification: React.FC<ToastNotificationProps> = ({ toasts, onRemove }) => {
    useEffect(() => {
        toasts.forEach(toast => {
            const timer = setTimeout(() => {
                onRemove(toast.id);
            }, toast.duration);

            return () => clearTimeout(timer);
        });
    }, [toasts, onRemove]);

    if (toasts.length === 0) return null;

    return (
        <div style={styles.container}>
            {toasts.map(toast => (
                <div
                    key={toast.id}
                    style={{
                        ...styles.toast,
                        ...styles[`toast${toast.type.charAt(0).toUpperCase() + toast.type.slice(1)}` as keyof typeof styles]
                    }}
                >
                    <span style={styles.message}>{toast.message}</span>
                    <button
                        style={styles.closeButton}
                        onClick={() => onRemove(toast.id)}
                        aria-label="Close notification"
                    >
                        ×
                    </button>
                </div>
            ))}
        </div>
    );
};

const styles: Record<string, React.CSSProperties> = {
    container: {
        position: 'fixed',
        top: '80px',
        right: '20px',
        zIndex: 10000,
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        pointerEvents: 'none',
    },
    toast: {
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        padding: '12px 16px',
        borderRadius: '8px',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
        minWidth: '300px',
        maxWidth: '500px',
        animation: 'slideIn 0.3s ease-out',
        pointerEvents: 'auto',
        fontSize: '0.95rem',
    },
    toastSuccess: {
        backgroundColor: '#2d5016',
        border: '1px solid #4a8028',
        color: '#b8f0a0',
    },
    toastError: {
        backgroundColor: '#5c1616',
        border: '1px solid #8f2828',
        color: '#f0a0a0',
    },
    toastInfo: {
        backgroundColor: '#1a4d6d',
        border: '1px solid #2871a3',
        color: '#a0d4f0',
    },
    toastWarning: {
        backgroundColor: '#6d5a1a',
        border: '1px solid #a38628',
        color: '#f0d4a0',
    },
    icon: {
        fontSize: '1.2rem',
        flexShrink: 0,
    },
    message: {
        flex: 1,
        wordBreak: 'break-word',
    },
    closeButton: {
        background: 'none',
        border: 'none',
        color: 'inherit',
        fontSize: '1.5rem',
        cursor: 'pointer',
        padding: '0 4px',
        opacity: 0.7,
        flexShrink: 0,
        lineHeight: 1,
    },
};

export default ToastNotification;
export type { Toast };

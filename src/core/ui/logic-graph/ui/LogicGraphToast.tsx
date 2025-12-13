import React, { useEffect } from 'react';

/**
 * Toast notification type
 * - success: Green background (✅)
 * - error: Red background (❌)
 */
export type ToastType = 'success' | 'error';

/**
 * Props for LogicGraphToast component
 * @property show - Controls toast visibility
 * @property message - Toast message text (with emoji prefix ✅/❌)
 * @property type - Toast type (success=green, error=red) - auto-detected from message if not provided
 * @property onDismiss - Callback when toast should be dismissed
 * @property autoHideDuration - Duration in ms before auto-dismiss (default: 3000)
 */
export interface LogicGraphToastProps {
    /** Controls toast visibility */
    show: boolean;
    /** Toast message text (with emoji prefix ✅/❌) */
    message: string;
    /** Toast type (success=green, error=red) - auto-detected from message if not provided */
    type?: ToastType;
    /** Callback when toast should be dismissed */
    onDismiss: () => void;
    /** Duration in ms before auto-dismiss (default: 3000) */
    autoHideDuration?: number;
}

/**
 * LogicGraphToast - Success/Error Toast notification
 * 
 * Features:
 * - Auto-dismiss timer (configurable, default 3s)
 * - Click-to-close functionality
 * - Type auto-detection from message (✅ = success, ❌ = error)
 * - Slide-in animation
 * - Fixed position top-right corner
 * 
 * Usage:
 * ```tsx
 * <LogicGraphToast
 *     show={toast.show}
 *     message={toast.message}
 *     onDismiss={() => setToast({show: false, message: ''})}
 * />
 * ```
 * 
 * @component
 */
const LogicGraphToast: React.FC<LogicGraphToastProps> = ({ 
    show, 
    message, 
    type,
    onDismiss,
    autoHideDuration = 3000 
}) => {
    // Auto-dismiss timer
    useEffect(() => {
        if (show) {
            const timer = setTimeout(() => {
                onDismiss();
            }, autoHideDuration);

            return () => clearTimeout(timer);
        }
    }, [show, onDismiss, autoHideDuration]);

    // Don't render if not visible
    if (!show) return null;

    // Auto-detect type from message if not provided
    const detectedType = type || (message.startsWith('✅') ? 'success' : 'error');
    const backgroundColor = detectedType === 'success' ? '#16a34a' : '#dc2626';

    return (
        <div 
            onClick={onDismiss}
            style={{
                position: 'fixed',
                top: '20px',
                right: '20px',
                padding: '12px 20px',
                backgroundColor,
                color: '#fff',
                borderRadius: '6px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
                zIndex: 10001,
                fontSize: '14px',
                fontWeight: '500',
                cursor: 'pointer',
                animation: 'slideIn 0.3s ease-out',
            }}
        >
            {message}
        </div>
    );
};

export default LogicGraphToast;

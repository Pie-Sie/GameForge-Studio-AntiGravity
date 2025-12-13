import React, { useRef, useEffect } from 'react';

interface MenuItem {
    label: string;
    onClick: () => void;
}

interface ContextMenuProps {
    x: number;
    y: number;
    items: MenuItem[];
    onClose: () => void;
}

const ContextMenu: React.FC<ContextMenuProps> = ({ x, y, items, onClose }) => {
    const menuRef = useRef<HTMLDivElement>(null);
    const [isPositioned, setIsPositioned] = React.useState(false);
    const [adjustedPos, setAdjustedPos] = React.useState({ x: -9999, y: -9999 }); // Start offscreen

    // FIX (2025-11-28): Context Menu innerhalb des Bildschirms halten
    // BUGFIX: useLayoutEffect statt useEffect für sofortige Positionierung VOR dem Paint
    React.useLayoutEffect(() => {
        if (menuRef.current) {
            const menuRect = menuRef.current.getBoundingClientRect();
            const viewportWidth = window.innerWidth;
            const viewportHeight = window.innerHeight;
            
            let newX = x;
            let newY = y;
            
            // Rechter Rand
            if (x + menuRect.width > viewportWidth - 10) {
                newX = viewportWidth - menuRect.width - 10;
            }
            // Unterer Rand
            if (y + menuRect.height > viewportHeight - 10) {
                newY = viewportHeight - menuRect.height - 10;
            }
            // Linker Rand
            if (newX < 10) newX = 10;
            // Oberer Rand
            if (newY < 10) newY = 10;
            
            setAdjustedPos({ x: newX, y: newY });
            setIsPositioned(true);
            console.log(`[ContextMenu] Position adjusted: (${x},${y}) -> (${newX},${newY}), viewport: ${viewportWidth}x${viewportHeight}, menu: ${menuRect.width}x${menuRect.height}`);
        }
    }, [x, y]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                onClose();
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [onClose]);

    const handleItemClick = (onClick: () => void) => {
        onClick();
        onClose();
    };

    return (
        <div 
            ref={menuRef} 
            style={{ 
                ...styles.menu, 
                top: adjustedPos.y, 
                left: adjustedPos.x,
                opacity: isPositioned ? 1 : 0, // Verstecken bis positioniert
                transition: 'none' // Keine Animation beim Erscheinen
            }}
        >
            {items.map((item, index) => (
                <button
                    key={index}
                    style={styles.item}
                    onClick={() => handleItemClick(item.onClick)}
                >
                    {item.label}
                </button>
            ))}
        </div>
    );
};

const styles: { [key: string]: React.CSSProperties } = {
    menu: {
        position: 'fixed',
        backgroundColor: '#3a3a3a',
        border: '1px solid #555',
        borderRadius: '4px',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
        zIndex: 10000,
        padding: '0.5rem 0',
        minWidth: '180px',
        display: 'flex',
        flexDirection: 'column',
    },
    item: {
        backgroundColor: 'transparent',
        border: 'none',
        color: '#eee',
        padding: '0.75rem 1rem',
        width: '100%',
        textAlign: 'left',
        cursor: 'pointer',
        fontSize: '0.9rem',
    },
};

export default ContextMenu;

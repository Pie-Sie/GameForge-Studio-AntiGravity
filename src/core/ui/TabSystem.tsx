import React, { useState, ReactNode } from 'react';
import DebugIdTooltip from './dev/DebugIdTooltip';

// FIX: Exported Tab interface so it can be used by parent components.
// FIX: Updated `label` to be `ReactNode` to support complex components in tab headers. Added `id` for stable keys.
export interface Tab {
    label: ReactNode;
    content: ReactNode;
    id?: string;
    onClose?: () => void;
}

interface TabSystemProps {
    tabs: Tab[];
    // FIX: Added an onTabChange callback prop to notify parent components of tab selection.
    onTabChange?: (tab: Tab, index: number) => void;
    // FIX (2025-11-18): Konfigurierbare IDs und Scrollbar-Behavior
    contentId?: string; // Custom ID für tab-content (default: 'tab-system-content')
    enableScrollbar?: boolean; // Soll Content-Container scrollen? (default: true)
    scrollContainerRef?: React.RefObject<HTMLDivElement>; // Ref für Scroll-Container (für useDynamicSpacer)
}

const TabSystem: React.FC<TabSystemProps> = ({ tabs, onTabChange, contentId = 'tab-system-content', enableScrollbar = true, scrollContainerRef }) => {
    const [activeTab, setActiveTab] = useState(0);

    if (!tabs || tabs.length === 0) {
        return null;
    }

    // FIX: Created a handler to manage tab state and call the onTabChange callback.
    const handleTabClick = (index: number) => {
        setActiveTab(index);
        if (onTabChange) {
            onTabChange(tabs[index], index);
        }
    };

    return (
        <DebugIdTooltip debugId="tab-system-container">
            <div id="tab-system-root" style={styles.tabContainer}>
                <div id="tab-system-header" style={styles.tabHeader} role="tablist">
                    {tabs.map((tab, index) => {
                        // FIX: Use the optional `id` or fallback to a string representation for generating a stable debug ID.
                        const tabIdentifier = tab.id || (typeof tab.label === 'string' ? tab.label : index.toString());
                        const tabId = `tab-${tabIdentifier.toLowerCase().replace(/\s+/g, '-')}`;
                        const isActive = index === activeTab;
                        
                        const buttonStyle = {
                            ...styles.tabButton,
                            ...(isActive ? styles.activeTabButton : {}),
                            ...(tab.onClose ? { paddingRight: '2rem' } : {})
                        };

                        return (
                            <DebugIdTooltip key={tabIdentifier} debugId={tabId}>
                                <button
                                    id={tabId}
                                    onClick={() => handleTabClick(index)}
                                    style={buttonStyle}
                                    role="tab"
                                    aria-selected={isActive}
                                >
                                    {tab.label}
                                    {tab.onClose && (
                                        <span
                                            id={`${tabId}-close-btn`}
                                            style={styles.closeButton}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                tab.onClose?.();
                                            }}
                                            title="Close tab"
                                        >
                                            &times;
                                        </span>
                                    )}
                                </button>
                            </DebugIdTooltip>
                        );
                    })}
                </div>
                <div 
                    id={contentId}
                    ref={scrollContainerRef}
                    className={enableScrollbar ? 'tab-system-scrollable' : ''}
                    style={{
                        ...styles.tabContent,
                        // CRITICAL FIX (2025-11-18): Wenn enableScrollbar=false, MUSS overflow: visible sein!
                        // Sonst limitiert flex: 1 + minHeight: 0 den Container und erzwingt Scrollbar
                        overflow: enableScrollbar ? undefined : 'visible',
                    }}
                    role="tabpanel"
                >
                    <div id="tab-system-content-inner" style={styles.tabContentInner}>
                        {tabs[activeTab]?.content}
                    </div>
                </div>
            </div>
        </DebugIdTooltip>
    );
};

const styles: { [key: string]: React.CSSProperties } = {
    tabContainer: {
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        flex: 1,
        minHeight: 0,
        overflow: 'hidden',
    },
    tabHeader: {
        display: 'flex',
        flexShrink: 0,
        borderBottom: '1px solid #444',
        backgroundColor: '#333',
        padding: '0.25rem 0.5rem 0 0.5rem',
        gap: '4px',
        overflowX: 'auto',
        overflowY: 'hidden',
        flexWrap: 'nowrap' as 'nowrap',
        maxHeight: '50px',
        minHeight: '50px',
        scrollbarWidth: 'thin' as any,
        scrollbarColor: '#555 #333' as any,
        WebkitOverflowScrolling: 'touch' as any,
        zIndex: 10,
        position: 'relative' as const,
    },
    tabButton: {
        padding: '0.6rem 1rem',
        cursor: 'pointer',
        backgroundColor: '#3e3e42',
        border: '1px solid #555',
        borderBottom: 'none',
        color: '#ccc',
        fontSize: '0.9rem',
        borderTopLeftRadius: '4px',
        borderTopRightRadius: '4px',
        position: 'relative',
        maxWidth: '200px',
        minWidth: '80px',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
        flexShrink: 0,
    },
    activeTabButton: {
        backgroundColor: '#252526',
        color: '#fff',
        border: '1px solid #444',
        borderBottom: '1px solid #252526',
        position: 'relative',
        top: '1px',
        zIndex: 1,
    },
    tabContent: {
        flex: 1,
        // overflowY wird via CSS-Klasse gesetzt (siehe scrollbars.css: .tab-system-scrollable)
        overflowX: 'hidden',
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        // CRITICAL: Dies ist der EINZIGE Scroll-Owner für Inspector-Content!
    },
    tabContentInner: {
        flex: 1,
        // BUGFIX (2025-11-18): Entferne maxHeight 100vh → verhindert Inspector-Scrollbar!
        // Tab system: Scroll ownership = tabContent (parent), nicht tabContentInner
        // Inspector scrollt über tabContent, nicht über inneres Child
        minHeight: 0, // Flex-Child collapse fix
        minWidth: 0,  // Prevent overflow
        padding: 0,
        fontSize: '0.9rem',
        color: '#ccc',
        // NO overflowY here! Parent (tabContent) owns scrollbar
    },
    closeButton: {
        position: 'absolute',
        top: '50%',
        right: '8px',
        transform: 'translateY(-50%)',
        background: 'none',
        border: 'none',
        color: '#aaa',
        cursor: 'pointer',
        fontSize: '1.2rem',
        lineHeight: 1,
        padding: '2px 4px',
        borderRadius: '50%',
    }
};

export default TabSystem;

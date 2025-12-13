/**
 * Scrollbar Debug Panel
 * 
 * Temporäres Debug-Tool zum manuellen Testen von Scrollbar-Problemen.
 * Zeigt alle scroll-relevanten Container mit Toggle-Buttons.
 */

import React, { useState, useEffect } from 'react';

interface ScrollContainer {
    id: string;
    element?: HTMLElement;
    depth: number;
    originalOverflow: string;
    currentOverflow: string;
    clientHeight: number;
    scrollHeight: number;
    offsetHeight: number;
    styleHeight: string;
    styleMaxHeight: string;
}

const ScrollbarDebugPanel: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const [containers, setContainers] = useState<ScrollContainer[]>([]);
    const [position, setPosition] = useState({ x: 100, y: 100 });
    const [size, setSize] = useState({ width: 600, height: 500 });
    const [isDragging, setIsDragging] = useState(false);
    const [isResizing, setIsResizing] = useState(false);
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

    // Initial scan (captures original overflow) or metric refresh
    const scanContainers = (preserveOriginal = true) => {
    const ids = ['library-content', 'DEBUG_CANVAS_CONTAINER', 'tab-system-content', 'tab-system-content-inner'];
        const updated: ScrollContainer[] = [];

        ids.forEach(id => {
            const el = document.getElementById(id);
            if (!el) return;
            const computed = window.getComputedStyle(el);
            // If we already have this container, keep originalOverflow
            const existing = containers.find(c => c.id === id);
            const originalOverflow = preserveOriginal && existing ? existing.originalOverflow : computed.overflow;
            updated.push({
                id,
                element: el,
                depth: getDepth(el),
                originalOverflow,
                currentOverflow: computed.overflow,
                clientHeight: el.clientHeight,
                scrollHeight: el.scrollHeight,
                offsetHeight: el.offsetHeight,
                styleHeight: (el.style.height || 'unset'),
                styleMaxHeight: (el.style.maxHeight || 'unset')
            });
        });
        updated.sort((a,b)=>a.depth-b.depth);
        setContainers(updated);
    };

    const getDepth = (element: HTMLElement): number => {
        let depth = 0;
        let current = element.parentElement;
        while (current) {
            depth++;
            current = current.parentElement;
        }
        return depth;
    };

    const setOverflow = (containerId: string, value: 'scroll' | 'hidden' | 'auto') => {
        const container = containers.find(c => c.id === containerId);
        if (!container || !container.element) return;

        container.element.style.overflow = value;

        // Re-scan to update state
        setTimeout(() => scanContainers(true), 50);
    };

    const enableAll = () => {
        containers.forEach(container => {
            if (container.element) {
                container.element.style.overflow = 'scroll';
            }
        });
        scanContainers(true);
    };

    const disableAll = () => {
        containers.forEach(container => {
            if (container.element) {
                container.element.style.overflow = 'hidden';
            }
        });
        scanContainers(true);
    };

    const resetAll = () => {
        containers.forEach(container => {
            if (container.element) {
                container.element.style.overflow = container.originalOverflow;
            }
        });
        scanContainers(true);
    };

    useEffect(() => {
        scanContainers();
        // Auto refresh metrics every 1000ms
        const interval = setInterval(() => scanContainers(true), 1000);
        return () => clearInterval(interval);
    }, []);

    // Drag handlers
    const handleMouseDown = (e: React.MouseEvent) => {
        if ((e.target as HTMLElement).closest('.resize-handle')) return;
        setIsDragging(true);
        setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
    };

    const handleMouseMove = (e: MouseEvent) => {
        if (isDragging) {
            setPosition({
                x: e.clientX - dragStart.x,
                y: e.clientY - dragStart.y
            });
        }
        if (isResizing) {
            setSize({
                width: Math.max(400, e.clientX - position.x),
                height: Math.max(300, e.clientY - position.y)
            });
        }
    };

    const handleMouseUp = () => {
        setIsDragging(false);
        setIsResizing(false);
    };

    useEffect(() => {
        if (isDragging || isResizing) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
            return () => {
                window.removeEventListener('mousemove', handleMouseMove);
                window.removeEventListener('mouseup', handleMouseUp);
            };
        }
    }, [isDragging, isResizing, dragStart, position]);

    const getIndent = (depth: number) => depth * 20;

    return (
        <div
            style={{
                position: 'fixed',
                left: position.x,
                top: position.y,
                width: size.width,
                height: size.height,
                backgroundColor: '#1e1e1e',
                border: '2px solid #007acc',
                borderRadius: '8px',
                zIndex: 10000,
                display: 'flex',
                flexDirection: 'column',
                boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
                cursor: isDragging ? 'move' : 'default'
            }}
            onMouseDown={handleMouseDown}
        >
            {/* Header */}
            <div style={{
                padding: '0.75rem 1rem',
                backgroundColor: '#007acc',
                borderTopLeftRadius: '6px',
                borderTopRightRadius: '6px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                cursor: 'move',
                userSelect: 'none'
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontSize: '1.2rem' }}>🐛</span>
                    <h3 style={{ margin: 0, color: '#fff', fontSize: '1rem' }}>Scrollbar Debug Panel</h3>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                        onClick={(e) => { e.stopPropagation(); scanContainers(); }}
                        style={{
                            backgroundColor: '#2d2d2d',
                            color: '#fff',
                            border: '1px solid #555',
                            padding: '0.25rem 0.75rem',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '0.85rem'
                        }}
                    >
                        🔄 Refresh
                    </button>
                    <button
                        onClick={(e) => { e.stopPropagation(); enableAll(); }}
                        style={{
                            backgroundColor: '#28a745',
                            color: '#fff',
                            border: '1px solid #218838',
                            padding: '0.25rem 0.75rem',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '0.85rem'
                        }}
                    >
                        ✓ Enable All
                    </button>
                    <button
                        onClick={(e) => { e.stopPropagation(); disableAll(); }}
                        style={{
                            backgroundColor: '#6c757d',
                            color: '#fff',
                            border: '1px solid #5a6268',
                            padding: '0.25rem 0.75rem',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '0.85rem'
                        }}
                    >
                        ✕ Disable All
                    </button>
                    <button
                        onClick={(e) => { e.stopPropagation(); resetAll(); }}
                        style={{
                            backgroundColor: '#856404',
                            color: '#fff',
                            border: '1px solid #a77f0a',
                            padding: '0.25rem 0.75rem',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '0.85rem'
                        }}
                    >
                        ↺ Reset All
                    </button>
                    <button
                        onClick={(e) => { e.stopPropagation(); onClose(); }}
                        style={{
                            backgroundColor: '#c82333',
                            color: '#fff',
                            border: '1px solid #bd2130',
                            padding: '0.25rem 0.75rem',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '0.85rem'
                        }}
                    >
                        ✕
                    </button>
                </div>
            </div>

            {/* Content */}
            <div style={{
                flex: 1,
                padding: '1rem',
                overflowY: 'auto',
                backgroundColor: '#252526'
            }}>
                <div style={{ 
                    display: 'grid', 
                    gridTemplateColumns: '1fr 350px',
                    gap: '1rem',
                    marginBottom: '1rem'
                }}>
                    <div style={{ 
                        color: '#ccc', 
                        fontSize: '0.9rem',
                        borderBottom: '1px solid #444',
                        paddingBottom: '0.5rem'
                    }}>
                        <strong>Container</strong>
                    </div>
                    <div style={{ 
                        color: '#ccc', 
                        fontSize: '0.9rem',
                        borderBottom: '1px solid #444',
                        paddingBottom: '0.5rem',
                        textAlign: 'center'
                    }}>
                        <strong>Controls + Metrics</strong>
                    </div>
                </div>

                {containers.length === 0 && (
                    <div style={{ color: '#888', textAlign: 'center', padding: '2rem' }}>
                        No scroll containers found. Click Refresh.
                    </div>
                )}

                {containers.map(container => {
                    const overflow = container.currentOverflow;
                    const isScroll = overflow === 'scroll' || overflow.includes('scroll');
                    const isHidden = overflow === 'hidden' || overflow.includes('hidden');
                    const isAuto = overflow === 'auto' || overflow.includes('auto');
                    
                    let bgColor = '#2d2d2d';
                    let borderColor = '#444';
                    if (isScroll) {
                        bgColor = '#1a3a1a';
                        borderColor = '#28a745';
                    } else if (isHidden) {
                        bgColor = '#3a1a1a';
                        borderColor = '#dc3545';
                    } else if (isAuto) {
                        bgColor = '#1a2a3a';
                        borderColor = '#007bff';
                    }
                    
                    return (
                        <div
                            key={container.id}
                            style={{
                                display: 'grid',
                                gridTemplateColumns: '1fr 350px',
                                gap: '1rem',
                                padding: '0.75rem',
                                marginBottom: '0.5rem',
                                backgroundColor: bgColor,
                                border: `1px solid ${borderColor}`,
                                borderRadius: '4px',
                                alignItems: 'center'
                            }}
                        >
                            <div style={{ paddingLeft: getIndent(container.depth), display:'flex', flexDirection:'column', gap:'4px' }}>
                                <div style={{ color: '#ccc', fontSize: '0.85rem', fontFamily: 'monospace' }}>{container.id}</div>
                                <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:'4px', fontSize:'0.65rem', color:'#aaa', fontFamily:'monospace' }}>
                                    <div>client: {container.clientHeight}</div>
                                    <div>scroll: {container.scrollHeight}</div>
                                    <div>offset: {container.offsetHeight}</div>
                                    <div style={{ gridColumn:'span 3' }}>style.h: {container.styleHeight} | style.maxH: {container.styleMaxHeight}</div>
                                </div>
                                <div style={{ color:'#888', fontSize:'0.7rem', fontFamily:'monospace' }}>overflow: {container.currentOverflow}</div>
                            </div>

                            <div style={{ display: 'flex', flexDirection:'column', gap: '6px' }}>
                                <div style={{ display:'flex', gap:'0.5rem' }}>
                                <button
                                    onClick={() => setOverflow(container.id, 'scroll')}
                                    style={{
                                        backgroundColor: isScroll ? '#28a745' : '#3e3e42',
                                        color: '#fff',
                                        border: isScroll ? '2px solid #fff' : '1px solid #555',
                                        padding: '0.5rem',
                                        borderRadius: '4px',
                                        cursor: 'pointer',
                                        fontSize: '0.75rem',
                                        flex: 1,
                                        fontWeight: isScroll ? 'bold' : 'normal'
                                    }}
                                >
                                    ✓ Enable
                                </button>
                                <button
                                    onClick={() => setOverflow(container.id, 'hidden')}
                                    style={{
                                        backgroundColor: isHidden ? '#dc3545' : '#3e3e42',
                                        color: '#fff',
                                        border: isHidden ? '2px solid #fff' : '1px solid #555',
                                        padding: '0.5rem',
                                        borderRadius: '4px',
                                        cursor: 'pointer',
                                        fontSize: '0.75rem',
                                        flex: 1,
                                        fontWeight: isHidden ? 'bold' : 'normal'
                                    }}
                                >
                                    ✕ Hidden
                                </button>
                                <button
                                    onClick={() => setOverflow(container.id, 'auto')}
                                    style={{
                                        backgroundColor: isAuto ? '#007bff' : '#3e3e42',
                                        color: '#fff',
                                        border: isAuto ? '2px solid #fff' : '1px solid #555',
                                        padding: '0.5rem',
                                        borderRadius: '4px',
                                        cursor: 'pointer',
                                        fontSize: '0.75rem',
                                        flex: 1,
                                        fontWeight: isAuto ? 'bold' : 'normal'
                                    }}
                                >
                                    ⚙ Auto
                                </button>
                                </div>
                                <HeightEditor container={container} onRefresh={() => scanContainers(true)} />
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Resize Handle */}
            <div
                className="resize-handle"
                onMouseDown={(e) => {
                    e.stopPropagation();
                    setIsResizing(true);
                }}
                style={{
                    position: 'absolute',
                    bottom: 0,
                    right: 0,
                    width: '20px',
                    height: '20px',
                    cursor: 'nwse-resize',
                    background: 'linear-gradient(135deg, transparent 50%, #007acc 50%)',
                    borderBottomRightRadius: '6px'
                }}
            />
        </div>
    );
};

// Inline helper component for height editing
const HeightEditor: React.FC<{ container: ScrollContainer; onRefresh: () => void }> = ({ container, onRefresh }) => {
    const [inputValue, setInputValue] = useState<string>('');
    const [mode, setMode] = useState<'height' | 'maxHeight'>('height');

    useEffect(() => {
        // Prefill with current value (strip px)
        const current = mode === 'height' ? container.styleHeight : container.styleMaxHeight;
        if (current.endsWith('px')) {
            setInputValue(current.replace('px',''));
        } else if (current === 'unset') {
            setInputValue('');
        }
    }, [container.styleHeight, container.styleMaxHeight, mode]);

    const apply = () => {
        if (!container.element) return;
        if (inputValue.trim() === '') return;
        const valueNum = parseInt(inputValue, 10);
        if (isNaN(valueNum) || valueNum < 0) return;
        if (mode === 'height') {
            container.element.style.height = valueNum + 'px';
        } else {
            container.element.style.maxHeight = valueNum + 'px';
        }
        onRefresh();
    };

    const clear = () => {
        if (!container.element) return;
        if (mode === 'height') {
            container.element.style.height = '';
        } else {
            container.element.style.maxHeight = '';
        }
        onRefresh();
    };

    return (
        <div style={{ display:'flex', flexDirection:'column', gap:'4px', background:'#1e1e1e', padding:'6px', border:'1px solid #333', borderRadius:'4px' }}>
            <div style={{ display:'flex', gap:'4px', alignItems:'center' }}>
                <select value={mode} onChange={e=>setMode(e.target.value as any)} style={{ background:'#2d2d2d', color:'#fff', border:'1px solid #444', borderRadius:'4px', padding:'4px', fontSize:'0.7rem' }}>
                    <option value="height">height</option>
                    <option value="maxHeight">maxHeight</option>
                </select>
                <input
                    type="number"
                    value={inputValue}
                    onChange={e=>setInputValue(e.target.value)}
                    placeholder="px"
                    style={{ flex:1, background:'#2d2d2d', color:'#fff', border:'1px solid #444', borderRadius:'4px', padding:'4px', fontSize:'0.7rem', fontFamily:'monospace' }}
                />
                <button onClick={apply} style={{ background:'#007acc', color:'#fff', border:'1px solid #005a9e', borderRadius:'4px', padding:'4px 8px', fontSize:'0.7rem', cursor:'pointer' }}>Apply</button>
                <button onClick={clear} style={{ background:'#555', color:'#fff', border:'1px solid #444', borderRadius:'4px', padding:'4px 8px', fontSize:'0.7rem', cursor:'pointer' }}>Clear</button>
            </div>
        </div>
    );
};

export default ScrollbarDebugPanel;

import React from 'react';
import { LogicGraphStyles } from '../LogicGraphStyles';
import { LogicGraphSelectionService } from '../../../services/logicgraph/LogicGraphSelectionService';
import { LogicGraphGroupService } from '../../../services/logicgraph/LogicGraphGroupService';

/**
 * Context Menu Item Definition
 */
export interface ContextMenuItem {
    /** Unique key for React rendering */
    key: string;
    /** Display label (with emoji icon) */
    label: string;
    /** Click handler callback */
    onClick: () => void;
    /** Show condition (if false, item not rendered) */
    show?: boolean;
}

/**
 * Props for LogicGraphContextMenu component
 */
interface LogicGraphContextMenuProps {
    /** Menu visibility flag */
    open: boolean;
    /** SVG x-coordinate (world space) */
    x: number;
    /** SVG y-coordinate (world space) */
    y: number;
    /** Menu items to display */
    items: ContextMenuItem[];
    /** Callback when menu should close (click outside) */
    onClose: () => void;
    /** Callback when context menu triggered again (right-click on menu) */
    onReposition?: (x: number, y: number) => void;
    /** SVG reference for coordinate transformation */
    svgRef: React.RefObject<SVGSVGElement>;
}

/**
 * LogicGraphContextMenu - Right-click context menu for Logic Graph
 * 
 * Features:
 * - Renders in SVG foreignObject (follows zoom/pan)
 * - Dynamic menu items based on selection
 * - Hover-effect on menu items (FIX for Phase 4.1 bug)
 * - Click-outside-to-close
 * - Right-click repositioning
 * 
 * Extracted from LogicGraphPanel.tsx (Phase 4.3)
 * 
 * @example
 * ```tsx
 * <LogicGraphContextMenu
 *   open={canvasMenu.open}
 *   x={canvasMenu.x}
 *   y={canvasMenu.y}
 *   items={[
 *     { key: 'rename', label: '✏️ Rename Group', onClick: handleRename, show: hasSelection },
 *     { key: 'delete', label: '🗑️ Delete', onClick: handleDelete, show: true }
 *   ]}
 *   onClose={() => setCanvasMenu({open: false, x: 0, y: 0})}
 *   onReposition={(x, y) => setCanvasMenu({open: true, x, y})}
 *   svgRef={svgRef}
 * />
 * ```
 */
const LogicGraphContextMenu: React.FC<LogicGraphContextMenuProps> = ({
    open,
    x,
    y,
    items,
    onClose,
    onReposition,
    svgRef
}) => {
    if (!open) return null;

    // Filter items based on show condition
    const visibleItems = items.filter(item => item.show !== false);

    return (
        <svg 
            style={{
                position: 'absolute', 
                left: 0, 
                top: 0, 
                width: '100%', 
                height: '100%',
                pointerEvents: open ? 'auto' : 'none'
            }} 
            onClick={onClose}
            onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
                
                // Reopen context menu at new position (right-click repositioning)
                if (onReposition && svgRef.current) {
                    const p = svgRef.current.createSVGPoint();
                    p.x = e.clientX;
                    p.y = e.clientY;
                    const tp = p.matrixTransform(svgRef.current.getScreenCTM()?.inverse());
                    onReposition(tp.x, tp.y);
                }
            }}
        >
            <foreignObject 
                x={x} 
                y={y} 
                width={220} 
                height={Math.max(180, visibleItems.length * 40)} 
                style={{overflow: 'visible'}}
            >
                <div 
                    style={LogicGraphStyles.contextMenu} 
                    onClick={(e) => e.stopPropagation()}
                >
                    {visibleItems.map(item => (
                        <button
                            key={item.key}
                            style={LogicGraphStyles.contextItem as any}
                            onClick={() => {
                                item.onClick();
                                onClose();
                            }}
                            onMouseEnter={(e) => {
                                // FIX: Phase 4.1 hover-effect bug
                                (e.currentTarget as HTMLElement).style.backgroundColor = '#4a4a4e';
                            }}
                            onMouseLeave={(e) => {
                                (e.currentTarget as HTMLElement).style.backgroundColor = '#3a3a3d';
                            }}
                        >
                            {item.label}
                        </button>
                    ))}
                </div>
            </foreignObject>
        </svg>
    );
};

export default React.memo(LogicGraphContextMenu);

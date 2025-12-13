import React, { useState, useEffect } from 'react';
import { StatManager } from '../../core/ecs/StatManager';
import { EventBus } from '../../core/ecs/EventBus';
import './Stats.css';

export interface StatBarProps {
    entityId: string;
    statKey: string;
    maxStatKey?: string;
    showLabel?: boolean;
    showValue?: boolean;
    color?: string;
    height?: number;
    animate?: boolean;
    className?: string;
}

/**
 * StatBar Component - Horizontal bar displaying stat value
 * 
 * Features:
 * - Visual bar (current / max)
 * - Color-coding (green → yellow → red)
 * - Animated transitions
 * - EventBus integration for live updates
 * - Optional label and value display
 * 
 * @example
 * ```tsx
 * <StatBar 
 *   entityId="player-1" 
 *   statKey="health" 
 *   maxStatKey="maxHealth"
 *   showLabel 
 *   showValue 
 * />
 * ```
 */
export const StatBar: React.FC<StatBarProps> = ({
    entityId,
    statKey,
    maxStatKey,
    showLabel = true,
    showValue = true,
    color,
    height = 20,
    animate = true,
    className = ''
}) => {
    const statManager = StatManager.getInstance();
    const [currentValue, setCurrentValue] = useState(0);
    const [maxValue, setMaxValue] = useState(100);
    const [definition, setDefinition] = useState<any>(null);

    useEffect(() => {
        const updateValues = () => {
            const current = statManager.getStat(entityId, statKey);
            setCurrentValue(current);

            if (maxStatKey) {
                const max = statManager.getStat(entityId, maxStatKey);
                setMaxValue(max);
            } else {
                // If no maxStatKey, check if stat has min/max defined
                const def = statManager.getStatDefinition(statKey);
                if (def && def.max !== undefined) {
                    setMaxValue(def.max);
                }
                setDefinition(def);
            }
        };

        updateValues();

        // EventBus Listener for live updates
        EventBus.getInstance().subscribe('stat:changed', (event: any) => {
            if (event.entityId === entityId && 
                (event.statKey === statKey || event.statKey === maxStatKey)) {
                updateValues();
            }
        });

        // Cleanup not needed for this simple subscription
        return () => {};
    }, [entityId, statKey, maxStatKey]);

    const percentage = maxValue > 0 ? Math.min((currentValue / maxValue) * 100, 100) : 0;
    const barColor = color ?? getColorByPercentage(percentage);
    const displayName = definition?.displayName ?? statKey;

    return (
        <div className={`stat-bar ${className}`}>
            {showLabel && (
                <label className="stat-bar-label" aria-label={`${displayName} stat`}>
                    {displayName}
                </label>
            )}
            
            <div 
                className="stat-bar-container" 
                style={{ height }}
                role="progressbar"
                aria-valuenow={currentValue}
                aria-valuemin={0}
                aria-valuemax={maxValue}
                aria-label={`${displayName}: ${currentValue} of ${maxValue}`}
            >
                <div 
                    className={`stat-bar-fill ${animate ? 'animated' : ''}`}
                    style={{ 
                        width: `${percentage}%`, 
                        backgroundColor: barColor 
                    }}
                />
            </div>
            
            {showValue && (
                <span className="stat-bar-value">
                    {Math.round(currentValue)} / {Math.round(maxValue)}
                </span>
            )}
        </div>
    );
};

/**
 * Get color based on percentage
 * Green (>66%) → Orange (33-66%) → Red (<33%)
 */
function getColorByPercentage(percentage: number): string {
    if (percentage > 66) return '#4caf50'; // Green
    if (percentage > 33) return '#ff9800'; // Orange
    return '#f44336'; // Red
}

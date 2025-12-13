import React, { useState, useEffect } from 'react';
import { StatManager } from '../../core/ecs/StatManager';
import { EventBus } from '../../core/ecs/EventBus';
import './Stats.css';

export interface StatLabelProps {
    entityId: string;
    statKey: string;
    showIcon?: boolean;
    format?: (value: number) => string;
    onClick?: () => void;
    className?: string;
}

/**
 * StatLabel Component - Simple text display of stat value
 * 
 * Features:
 * - Display name + value
 * - Optional icon
 * - Custom format function
 * - Click handler
 * - EventBus integration for live updates
 * 
 * @example
 * ```tsx
 * <StatLabel 
 *   entityId="player-1" 
 *   statKey="strength"
 *   showIcon
 *   format={(v) => `${v} STR`}
 *   onClick={() => console.log('clicked')}
 * />
 * ```
 */
export const StatLabel: React.FC<StatLabelProps> = ({
    entityId,
    statKey,
    showIcon = false,
    format = (v) => String(Math.round(v)),
    onClick,
    className = ''
}) => {
    const statManager = StatManager.getInstance();
    const [value, setValue] = useState(0);
    const [definition, setDefinition] = useState<any>(null);

    useEffect(() => {
        const updateValue = () => {
            const stat = statManager.getStat(entityId, statKey);
            setValue(stat);

            const def = statManager.getStatDefinition(statKey);
            setDefinition(def);
        };

        updateValue();

        // EventBus Listener for live updates
        EventBus.getInstance().subscribe('stat:changed', (event: any) => {
            if (event.entityId === entityId && event.statKey === statKey) {
                updateValue();
            }
        });

        // Cleanup not needed for this simple subscription
        return () => {};
    }, [entityId, statKey]);

    const displayName = definition?.displayName ?? statKey;
    const iconUrl = definition?.icon;

    return (
        <div 
            className={`stat-label ${onClick ? 'clickable' : ''} ${className}`}
            onClick={onClick}
            role={onClick ? 'button' : undefined}
            tabIndex={onClick ? 0 : undefined}
            onKeyDown={onClick ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onClick();
                }
            } : undefined}
        >
            {showIcon && iconUrl && (
                <img 
                    src={iconUrl} 
                    alt={`${displayName} icon`} 
                    className="stat-icon"
                />
            )}
            <span className="stat-name">{displayName}</span>
            <span className="stat-value">{format(value)}</span>
        </div>
    );
};

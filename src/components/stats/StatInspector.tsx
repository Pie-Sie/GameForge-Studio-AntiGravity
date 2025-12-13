import React, { useState, useEffect } from 'react';
import { StatManager } from '../../core/ecs/StatManager';
import { EventBus } from '../../core/ecs/EventBus';
import { Stat } from '../../core/ecs/types/Stat.types';
import { StatBar } from './StatBar';
import { StatLabel } from './StatLabel';
import { StatTooltip } from './StatTooltip';
import './Stats.css';

export interface StatInspectorProps {
    entityId: string;
    editable?: boolean;
    filter?: (statKey: string, stat: Stat) => boolean;
    className?: string;
}

/**
 * StatInspector Component - Complete stat panel for an entity
 * 
 * Features:
 * - List all stats
 * - Editable mode (admin)
 * - Filter function
 * - Live updates via EventBus
 * - StatBar + StatLabel + StatTooltip integration
 * 
 * @example
 * ```tsx
 * <StatInspector 
 *   entityId="player-1"
 *   editable
 *   filter={(key, stat) => stat.category === 'combat'}
 * />
 * ```
 */
export const StatInspector: React.FC<StatInspectorProps> = ({
    entityId,
    editable = false,
    filter,
    className = ''
}) => {
    const statManager = StatManager.getInstance();
    const [stats, setStats] = useState<Map<string, Stat>>(new Map());

    useEffect(() => {
        const updateStats = () => {
            const allStats = statManager.getAllStats(entityId);
            
            if (filter) {
                const filtered = new Map<string, Stat>();
                allStats.forEach((stat, key) => {
                    if (filter(key, stat)) {
                        filtered.set(key, stat);
                    }
                });
                setStats(filtered);
            } else {
                setStats(allStats);
            }
        };

        updateStats();

        // EventBus Listener for live updates
        EventBus.getInstance().subscribe('stat:changed', (event: any) => {
            if (event.entityId === entityId) {
                updateStats();
            }
        });

        // Cleanup not needed for this simple subscription
        return () => {};
    }, [entityId, filter]);

    const handleStatChange = (statKey: string, newValue: number) => {
        if (editable) {
            statManager.setStat(entityId, statKey, newValue);
        }
    };

    const sortedStats = Array.from(stats.entries()).sort(([keyA], [keyB]) => {
        return keyA.localeCompare(keyB);
    });

    return (
        <div className={`stat-inspector ${className}`}>
            <div className="stat-inspector-header">
                <h3>Stats</h3>
                <span className="stat-count">{stats.size} total</span>
            </div>
            
            <div className="stat-list">
                {sortedStats.map(([key, stat]) => (
                    <div key={key} className="stat-item">
                        <StatTooltip entityId={entityId} statKey={key}>
                            <div className="stat-item-header">
                                <StatLabel 
                                    entityId={entityId} 
                                    statKey={key} 
                                    showIcon={false}
                                />
                                
                                {stat.isDerived && (
                                    <span className="stat-badge derived">Derived</span>
                                )}
                            </div>
                        </StatTooltip>

                        {editable && !stat.isDerived && (
                            <input 
                                type="number"
                                className="stat-input"
                                value={Math.round(stat.baseValue)}
                                onChange={(e) => handleStatChange(key, Number(e.target.value))}
                                aria-label={`Edit ${key} value`}
                            />
                        )}

                        <StatBar 
                            entityId={entityId} 
                            statKey={key}
                            showLabel={false}
                            showValue={false}
                            height={8}
                        />
                    </div>
                ))}

                {stats.size === 0 && (
                    <div className="stat-empty">
                        No stats found for this entity
                    </div>
                )}
            </div>
        </div>
    );
};

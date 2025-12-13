import React, { useState } from 'react';
import { StatManager } from '../../core/ecs/StatManager';
import './Stats.css';

export interface StatTooltipProps {
    entityId: string;
    statKey: string;
    children: React.ReactNode;
    className?: string;
}

/**
 * StatTooltip Component - Hover tooltip showing stat details
 * 
 * Features:
 * - Shows on hover
 * - Base value, final value
 * - List of modifiers
 * - Calculation steps
 * - Auto-positioning
 * 
 * @example
 * ```tsx
 * <StatTooltip entityId="player-1" statKey="attack">
 *   <StatLabel entityId="player-1" statKey="attack" />
 * </StatTooltip>
 * ```
 */
export const StatTooltip: React.FC<StatTooltipProps> = ({
    entityId,
    statKey,
    children,
    className = ''
}) => {
    const [showTooltip, setShowTooltip] = useState(false);
    const statManager = StatManager.getInstance();

    const details = showTooltip ? statManager.getStatCalculationDetails(entityId, statKey) : null;
    const definition = statManager.getStatDefinition(statKey);

    return (
        <div 
            className={`stat-tooltip-container ${className}`}
            onMouseEnter={() => setShowTooltip(true)}
            onMouseLeave={() => setShowTooltip(false)}
        >
            {children}
            
            {showTooltip && details && (
                <div 
                    className="stat-tooltip"
                    role="tooltip"
                    aria-label={`Details for ${statKey}`}
                >
                    <div className="stat-tooltip-header">
                        <h4>{definition?.displayName ?? statKey}</h4>
                        {definition?.description && (
                            <p className="stat-description">{definition.description}</p>
                        )}
                    </div>

                    <div className="stat-tooltip-body">
                        <div className="stat-tooltip-row">
                            <span className="label">Base:</span>
                            <span className="value">{Math.round(details.baseValue)}</span>
                        </div>
                        
                        <div className="stat-tooltip-row highlight">
                            <span className="label">Final:</span>
                            <span className="value">{Math.round(details.finalValue)}</span>
                        </div>
                    </div>

                    {details.modifiers && details.modifiers.length > 0 && (
                        <div className="stat-tooltip-modifiers">
                            <h5>Modifiers:</h5>
                            <ul>
                                {details.modifiers.map((m: any) => (
                                    <li key={m.id} className={`modifier-${m.type}`}>
                                        <span className="modifier-type">{m.type}</span>
                                        <span className="modifier-value">
                                            {m.type === 'percentage' || m.type === 'multiplicative' 
                                                ? `×${m.value}` 
                                                : m.value > 0 ? `+${m.value}` : m.value}
                                        </span>
                                        <span className="modifier-source">({m.source})</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {details.calculationSteps && details.calculationSteps.length > 0 && (
                        <div className="stat-tooltip-calculation">
                            <h5>Calculation:</h5>
                            <pre>{details.calculationSteps.join('\n')}</pre>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

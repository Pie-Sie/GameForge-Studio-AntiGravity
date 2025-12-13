import React, { useEffect, useState } from 'react';
import { StatManager } from '../../core/ecs/StatManager';
import { StatBar } from './StatBar';
import { StatLabel } from './StatLabel';
import { StatTooltip } from './StatTooltip';
import { StatInspector } from './StatInspector';
import './Stats.css';

/**
 * StatComponentsTest - Manual browser test page for Stat UI Components
 * 
 * Tests:
 * 1. StatBar - Visual bar with color coding
 * 2. StatLabel - Simple text display
 * 3. StatTooltip - Hover details
 * 4. StatInspector - Complete stat panel
 * 5. Live Updates - EventBus integration
 * 6. Modifiers - Flat, percentage, multiplicative
 * 7. Derived Stats - Auto-calculated stats
 * 
 * Usage:
 * - Add button to SystemTestPanel
 * - Run npm run dev
 * - Click "Test Stat Components" button
 */
export const StatComponentsTest: React.FC = () => {
    const [testEntityId] = useState('test-player-' + Date.now());
    const [initialized, setInitialized] = useState(false);

    useEffect(() => {
        const statManager = StatManager.getInstance();

        // Register stat definitions first
        statManager.registerStatDefinition({
            key: 'health',
            displayName: 'Health',
            description: 'Hit points',
            defaultValue: 100,
            min: 0,
            max: 100,
            category: 'resource',
            isDerived: false
        });

        statManager.registerStatDefinition({
            key: 'mana',
            displayName: 'Mana',
            description: 'Magic points',
            defaultValue: 100,
            min: 0,
            max: 100,
            category: 'resource',
            isDerived: false
        });

        statManager.registerStatDefinition({
            key: 'stamina',
            displayName: 'Stamina',
            description: 'Endurance',
            defaultValue: 100,
            min: 0,
            max: 100,
            category: 'resource',
            isDerived: false
        });

        statManager.registerStatDefinition({
            key: 'strength',
            displayName: 'Strength',
            description: 'Physical power',
            defaultValue: 10,
            min: 1,
            category: 'attribute',
            isDerived: false
        });

        statManager.registerStatDefinition({
            key: 'intelligence',
            displayName: 'Intelligence',
            description: 'Mental power',
            defaultValue: 10,
            min: 1,
            category: 'attribute',
            isDerived: false
        });

        statManager.registerStatDefinition({
            key: 'dexterity',
            displayName: 'Dexterity',
            description: 'Agility',
            defaultValue: 10,
            min: 1,
            category: 'attribute',
            isDerived: false
        });

        // Set initial stat values for test entity
        statManager.setStat(testEntityId, 'health', 80, 'init');
        statManager.setStat(testEntityId, 'mana', 50, 'init');
        statManager.setStat(testEntityId, 'stamina', 70, 'init');
        statManager.setStat(testEntityId, 'strength', 15, 'init');
        statManager.setStat(testEntityId, 'intelligence', 20, 'init');
        statManager.setStat(testEntityId, 'dexterity', 18, 'init');

        // Add some modifiers
        statManager.addModifier(testEntityId, 'health', {
            id: 'armor-bonus',
            source: 'equipment:plate-armor',
            type: 'flat',
            value: 20,
            priority: 10
        });

        statManager.addModifier(testEntityId, 'strength', {
            id: 'warrior-buff',
            source: 'buff:rage',
            type: 'percentage',
            value: 1.5, // +50%
            priority: 20
        });

        statManager.addModifier(testEntityId, 'intelligence', {
            id: 'wizard-talent',
            source: 'talent:arcane-mastery',
            type: 'flat',
            value: 10,
            priority: 10
        });

        // Register derived stats
        statManager.registerDerivedStat({
            key: 'attack_power',
            displayName: 'Attack Power',
            description: 'Physical damage',
            isDerived: true,
            formula: 'floor(${strength} * 2.5)',
            dependencies: ['strength'],
            category: 'combat',
            defaultValue: 0
        });

        statManager.registerDerivedStat({
            key: 'spell_power',
            displayName: 'Spell Power',
            description: 'Magical damage',
            isDerived: true,
            formula: 'floor(${intelligence} * 3)',
            dependencies: ['intelligence'],
            category: 'combat',
            defaultValue: 0
        });

        statManager.registerDerivedStat({
            key: 'crit_chance',
            displayName: 'Crit Chance',
            description: 'Critical hit chance',
            isDerived: true,
            formula: 'min(${dexterity} / 100, 0.5)',
            dependencies: ['dexterity'],
            category: 'combat',
            defaultValue: 0
        });

        setInitialized(true);

        return () => {
            // Cleanup - remove stats
        };
    }, [testEntityId]);

    const handleDamage = () => {
        const statManager = StatManager.getInstance();
        const current = statManager.getStat(testEntityId, 'health');
        statManager.setStat(testEntityId, 'health', Math.max(0, current - 20), 'damage');
    };

    const handleHeal = () => {
        const statManager = StatManager.getInstance();
        const current = statManager.getStat(testEntityId, 'health');
        statManager.setStat(testEntityId, 'health', Math.min(100, current + 30), 'heal');
    };

    const handleBoost = () => {
        const statManager = StatManager.getInstance();
        const current = statManager.getStat(testEntityId, 'strength');
        statManager.setStat(testEntityId, 'strength', current + 5, 'boost');
    };

    if (!initialized) {
        return <div style={{ padding: '20px', color: '#fff' }}>Initializing test entity...</div>;
    }

    return (
        <div style={{ 
            padding: '20px', 
            backgroundColor: '#1a1a1a', 
            minHeight: '100vh',
            color: '#fff'
        }}>
            <h1 style={{ marginBottom: '30px' }}>Stat Components Test</h1>

            {/* Test 1: StatBar Component */}
            <section style={{ marginBottom: '40px' }}>
                <h2 style={{ marginBottom: '15px' }}>1. StatBar Component</h2>
                <div style={{ backgroundColor: '#252525', padding: '20px', borderRadius: '8px' }}>
                    <h3 style={{ fontSize: '14px', color: '#888', marginBottom: '10px' }}>Vital Stats</h3>
                    <StatBar entityId={testEntityId} statKey="health" showLabel showValue />
                    <StatBar entityId={testEntityId} statKey="mana" showLabel showValue />
                    <StatBar entityId={testEntityId} statKey="stamina" showLabel showValue />

                    <div style={{ marginTop: '15px', display: 'flex', gap: '10px' }}>
                        <button 
                            onClick={handleDamage}
                            style={{
                                padding: '8px 16px',
                                backgroundColor: '#f44336',
                                color: '#fff',
                                border: 'none',
                                borderRadius: '4px',
                                cursor: 'pointer'
                            }}
                        >
                            Take Damage (-20 HP)
                        </button>
                        <button 
                            onClick={handleHeal}
                            style={{
                                padding: '8px 16px',
                                backgroundColor: '#4caf50',
                                color: '#fff',
                                border: 'none',
                                borderRadius: '4px',
                                cursor: 'pointer'
                            }}
                        >
                            Heal (+30 HP)
                        </button>
                    </div>
                </div>
            </section>

            {/* Test 2: StatLabel Component */}
            <section style={{ marginBottom: '40px' }}>
                <h2 style={{ marginBottom: '15px' }}>2. StatLabel Component</h2>
                <div style={{ backgroundColor: '#252525', padding: '20px', borderRadius: '8px' }}>
                    <h3 style={{ fontSize: '14px', color: '#888', marginBottom: '10px' }}>Attributes</h3>
                    <StatLabel entityId={testEntityId} statKey="strength" />
                    <StatLabel entityId={testEntityId} statKey="intelligence" />
                    <StatLabel entityId={testEntityId} statKey="dexterity" />

                    <div style={{ marginTop: '15px' }}>
                        <button 
                            onClick={handleBoost}
                            style={{
                                padding: '8px 16px',
                                backgroundColor: '#2196f3',
                                color: '#fff',
                                border: 'none',
                                borderRadius: '4px',
                                cursor: 'pointer'
                            }}
                        >
                            Boost Strength (+5)
                        </button>
                    </div>
                </div>
            </section>

            {/* Test 3: StatTooltip Component */}
            <section style={{ marginBottom: '40px' }}>
                <h2 style={{ marginBottom: '15px' }}>3. StatTooltip Component (Hover for Details)</h2>
                <div style={{ backgroundColor: '#252525', padding: '20px', borderRadius: '8px' }}>
                    <p style={{ fontSize: '13px', color: '#aaa', marginBottom: '15px' }}>
                        Hover over stats to see detailed information including base value, modifiers, and calculation steps.
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <StatTooltip entityId={testEntityId} statKey="health">
                            <StatLabel entityId={testEntityId} statKey="health" />
                        </StatTooltip>
                        <StatTooltip entityId={testEntityId} statKey="strength">
                            <StatLabel entityId={testEntityId} statKey="strength" />
                        </StatTooltip>
                        <StatTooltip entityId={testEntityId} statKey="intelligence">
                            <StatLabel entityId={testEntityId} statKey="intelligence" />
                        </StatTooltip>
                    </div>
                </div>
            </section>

            {/* Test 4: Derived Stats */}
            <section style={{ marginBottom: '40px' }}>
                <h2 style={{ marginBottom: '15px' }}>4. Derived Stats (Auto-Calculated)</h2>
                <div style={{ backgroundColor: '#252525', padding: '20px', borderRadius: '8px' }}>
                    <p style={{ fontSize: '13px', color: '#aaa', marginBottom: '15px' }}>
                        Derived stats update automatically when their dependencies change.
                    </p>
                    <StatTooltip entityId={testEntityId} statKey="attack_power">
                        <StatLabel 
                            entityId={testEntityId} 
                            statKey="attack_power"
                            format={(v) => `${Math.round(v)} DMG`}
                        />
                    </StatTooltip>
                    <StatTooltip entityId={testEntityId} statKey="spell_power">
                        <StatLabel 
                            entityId={testEntityId} 
                            statKey="spell_power"
                            format={(v) => `${Math.round(v)} SP`}
                        />
                    </StatTooltip>
                    <StatTooltip entityId={testEntityId} statKey="crit_chance">
                        <StatLabel 
                            entityId={testEntityId} 
                            statKey="crit_chance"
                            format={(v) => `${(v * 100).toFixed(1)}%`}
                        />
                    </StatTooltip>
                </div>
            </section>

            {/* Test 5: StatInspector Component */}
            <section style={{ marginBottom: '40px' }}>
                <h2 style={{ marginBottom: '15px' }}>5. StatInspector Component (Complete Panel)</h2>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                    <div>
                        <h3 style={{ fontSize: '14px', color: '#888', marginBottom: '10px' }}>Read-Only Mode</h3>
                        <StatInspector entityId={testEntityId} editable={false} />
                    </div>
                    <div>
                        <h3 style={{ fontSize: '14px', color: '#888', marginBottom: '10px' }}>Editable Mode (Admin)</h3>
                        <StatInspector entityId={testEntityId} editable={true} />
                    </div>
                </div>
            </section>

            {/* Test 6: Filtered Inspector */}
            <section style={{ marginBottom: '40px' }}>
                <h2 style={{ marginBottom: '15px' }}>6. Filtered StatInspector (Resource Stats Only)</h2>
                <StatInspector 
                    entityId={testEntityId} 
                    editable={false}
                    filter={(key, stat) => stat.category === 'resource'}
                />
            </section>

            {/* Instructions */}
            <section style={{ 
                marginTop: '40px', 
                padding: '20px', 
                backgroundColor: '#2a2a2a', 
                borderRadius: '8px',
                border: '1px solid #444'
            }}>
                <h3 style={{ marginBottom: '10px' }}>Test Instructions</h3>
                <ul style={{ fontSize: '13px', color: '#aaa', lineHeight: '1.8' }}>
                    <li>✅ StatBar: Click "Take Damage" and "Heal" - bars should animate and change color</li>
                    <li>✅ StatLabel: Click "Boost Strength" - values should update instantly</li>
                    <li>✅ StatTooltip: Hover over stats - tooltip should show base, modifiers, calculation</li>
                    <li>✅ Derived Stats: Boost Strength → Attack Power should auto-update</li>
                    <li>✅ StatInspector: Edit values in right panel - left panel should update</li>
                    <li>✅ Filters: "Resource Stats Only" should show only health/mana/stamina</li>
                    <li>✅ Responsive: Resize window - components should adapt</li>
                </ul>
            </section>
        </div>
    );
};

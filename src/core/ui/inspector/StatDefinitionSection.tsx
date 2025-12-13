import React, { useState, useEffect } from 'react';
import { StatManager } from '../../ecs/StatManager';
import { EventBus } from '../../ecs/EventBus';

/**
 * Stat Definition Section für Logic Graph Inspector
 * 
 * Template Admin kann Stat Definitions registrieren wenn eine Node ausgewählt ist.
 * 
 * Features:
 * - Form: Neue Stat Definition erstellen (key, displayName, description, defaultValue, min, max, category)
 * - Liste: Alle registrierten Stat Definitions für aktuellen Mod anzeigen
 * - Integration: StatManager.registerStatDefinition() aufrufen
 * - Validation: Pflichtfelder, min < max, unique key
 * 
 * @component
 */

interface StatDefinitionSectionProps {
    /** Mod ID für welchen Stats registriert werden */
    modId: string;
    /** Optional: Node ID der ausgewählten Node */
    selectedNodeId?: string;
}

interface StatDefinition {
    key: string;
    displayName: string;
    description: string;
    defaultValue: number;
    isDerived: boolean;
    min?: number;
    max?: number;
    category: 'character' | 'resource' | 'derived' | 'meta';
}

const StatDefinitionSection: React.FC<StatDefinitionSectionProps> = ({ modId, selectedNodeId }) => {
    const [statManager] = useState(() => StatManager.forMod(modId));
    const [registeredStats, setRegisteredStats] = useState<StatDefinition[]>([]);
    const [isFormVisible, setIsFormVisible] = useState(false);
    const [formData, setFormData] = useState<StatDefinition>({
        key: '',
        displayName: '',
        description: '',
        defaultValue: 0,
        isDerived: false,
        min: undefined,
        max: undefined,
        category: 'character'
    });
    const [errors, setErrors] = useState<{ [key: string]: string }>({});

    // Load registered stats from StatManager
    useEffect(() => {
        const loadStats = () => {
            // Get all registered stat definitions from StatManager
            const definitions = statManager.getAllStatDefinitions();
            setRegisteredStats(definitions);
        };

        loadStats();

        // Subscribe to stat definition changes
        const eventBus = EventBus.getInstance();
        const unsubscribe = eventBus.subscribe('stat:definition:registered', loadStats);

        return () => {
            unsubscribe();
        };
    }, [statManager]);

    const validateForm = (): boolean => {
        const newErrors: { [key: string]: string } = {};

        // Key validation
        if (!formData.key) {
            newErrors.key = 'Key ist erforderlich';
        } else if (!/^[a-z_][a-z0-9_]*$/.test(formData.key)) {
            newErrors.key = 'Key muss mit Kleinbuchstaben oder _ beginnen und darf nur a-z, 0-9, _ enthalten';
        } else if (registeredStats.some(s => s.key === formData.key)) {
            newErrors.key = 'Key existiert bereits';
        }

        // Display name validation
        if (!formData.displayName) {
            newErrors.displayName = 'Display Name ist erforderlich';
        }

        // Min/Max validation
        if (formData.min !== undefined && formData.max !== undefined && formData.min >= formData.max) {
            newErrors.min = 'Min muss kleiner als Max sein';
        }

        // Default value validation
        if (formData.min !== undefined && formData.defaultValue < formData.min) {
            newErrors.defaultValue = 'Default Value muss >= Min sein';
        }
        if (formData.max !== undefined && formData.defaultValue > formData.max) {
            newErrors.defaultValue = 'Default Value muss <= Max sein';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!validateForm()) {
            return;
        }

        try {
            // Register stat definition via StatManager
            await statManager.registerStatDefinition({
                key: formData.key,
                displayName: formData.displayName,
                description: formData.description,
                defaultValue: formData.defaultValue,
                isDerived: formData.isDerived,
                min: formData.min,
                max: formData.max,
                category: formData.category
            });

            console.log('[StatDefinitionSection] Registered stat:', formData.key);

            // Reset form
            setFormData({
                key: '',
                displayName: '',
                description: '',
                defaultValue: 0,
                isDerived: false,
                min: undefined,
                max: undefined,
                category: 'character'
            });
            setIsFormVisible(false);
            setErrors({});

            // Publish event
            const eventBus = EventBus.getInstance();
            eventBus.publish('stat:definition:registered', { key: formData.key, modId });

        } catch (error) {
            console.error('[StatDefinitionSection] Failed to register stat:', error);
            setErrors({ submit: 'Fehler beim Registrieren der Stat Definition' });
        }
    };

    const handleInputChange = (field: keyof StatDefinition, value: any) => {
        setFormData(prev => ({ ...prev, [field]: value }));
        // Clear error for this field
        if (errors[field]) {
            setErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors[field];
                return newErrors;
            });
        }
    };

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <h3 style={styles.title}>Stat Definitions</h3>
                {selectedNodeId && (
                    <span style={styles.nodeInfo}>Node: {selectedNodeId}</span>
                )}
            </div>

            {!isFormVisible && (
                <button
                    onClick={() => setIsFormVisible(true)}
                    style={styles.addButton}
                >
                    + Register Stat Definition
                </button>
            )}

            {isFormVisible && (
                <form onSubmit={handleSubmit} style={styles.form}>
                    <div style={styles.formGroup}>
                        <label style={styles.label}>Key*</label>
                        <input
                            type="text"
                            value={formData.key}
                            onChange={(e) => handleInputChange('key', e.target.value)}
                            placeholder="health"
                            style={{ ...styles.input, ...(errors.key ? styles.inputError : {}) }}
                        />
                        {errors.key && <span style={styles.error}>{errors.key}</span>}
                    </div>

                    <div style={styles.formGroup}>
                        <label style={styles.label}>Display Name*</label>
                        <input
                            type="text"
                            value={formData.displayName}
                            onChange={(e) => handleInputChange('displayName', e.target.value)}
                            placeholder="Hit Points"
                            style={{ ...styles.input, ...(errors.displayName ? styles.inputError : {}) }}
                        />
                        {errors.displayName && <span style={styles.error}>{errors.displayName}</span>}
                    </div>

                    <div style={styles.formGroup}>
                        <label style={styles.label}>Description</label>
                        <textarea
                            value={formData.description}
                            onChange={(e) => handleInputChange('description', e.target.value)}
                            placeholder="Player's health points"
                            rows={2}
                            style={styles.textarea}
                        />
                    </div>

                    <div style={styles.formRow}>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Default Value*</label>
                            <input
                                type="number"
                                value={formData.defaultValue}
                                onChange={(e) => handleInputChange('defaultValue', parseFloat(e.target.value))}
                                style={{ ...styles.input, ...(errors.defaultValue ? styles.inputError : {}) }}
                            />
                            {errors.defaultValue && <span style={styles.error}>{errors.defaultValue}</span>}
                        </div>

                        <div style={styles.formGroup}>
                            <label style={styles.label}>Category*</label>
                            <select
                                value={formData.category}
                                onChange={(e) => handleInputChange('category', e.target.value)}
                                style={styles.select}
                            >
                                <option value="character">Character</option>
                                <option value="resource">Resource</option>
                                <option value="derived">Derived</option>
                                <option value="meta">Meta</option>
                            </select>
                        </div>
                    </div>

                    <div style={styles.formRow}>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Min</label>
                            <input
                                type="number"
                                value={formData.min ?? ''}
                                onChange={(e) => handleInputChange('min', e.target.value ? parseFloat(e.target.value) : undefined)}
                                placeholder="0"
                                style={{ ...styles.input, ...(errors.min ? styles.inputError : {}) }}
                            />
                            {errors.min && <span style={styles.error}>{errors.min}</span>}
                        </div>

                        <div style={styles.formGroup}>
                            <label style={styles.label}>Max</label>
                            <input
                                type="number"
                                value={formData.max ?? ''}
                                onChange={(e) => handleInputChange('max', e.target.value ? parseFloat(e.target.value) : undefined)}
                                placeholder="100"
                                style={styles.input}
                            />
                        </div>
                    </div>

                    <div style={styles.formGroup}>
                        <label style={styles.checkboxLabel}>
                            <input
                                type="checkbox"
                                checked={formData.isDerived}
                                onChange={(e) => handleInputChange('isDerived', e.target.checked)}
                                style={styles.checkbox}
                            />
                            Is Derived (calculated from other stats)
                        </label>
                    </div>

                    {errors.submit && (
                        <div style={styles.submitError}>{errors.submit}</div>
                    )}

                    <div style={styles.formActions}>
                        <button type="submit" style={styles.submitButton}>
                            Register
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setIsFormVisible(false);
                                setErrors({});
                            }}
                            style={styles.cancelButton}
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            )}

            {/* List of registered stats */}
            <div style={styles.statsList}>
                <h4 style={styles.statsListTitle}>Registered Stats ({registeredStats.length})</h4>
                {registeredStats.length === 0 ? (
                    <div style={styles.emptyState}>
                        No stats registered yet. Click "+ Register Stat Definition" to add one.
                    </div>
                ) : (
                    <div style={styles.statsGrid}>
                        {registeredStats.map((stat) => (
                            <div key={stat.key} style={styles.statCard}>
                                <div style={styles.statHeader}>
                                    <span style={styles.statKey}>{stat.key}</span>
                                    <span style={styles.statCategory}>{stat.category}</span>
                                </div>
                                <div style={styles.statName}>{stat.displayName}</div>
                                {stat.description && (
                                    <div style={styles.statDescription}>{stat.description}</div>
                                )}
                                <div style={styles.statMeta}>
                                    <span>Default: {stat.defaultValue}</span>
                                    {stat.min !== undefined && <span>Min: {stat.min}</span>}
                                    {stat.max !== undefined && <span>Max: {stat.max}</span>}
                                    {stat.isDerived && <span style={styles.derivedBadge}>Derived</span>}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

const styles: { [key: string]: React.CSSProperties } = {
    container: {
        padding: '16px',
        backgroundColor: '#1e1e1e',
        borderRadius: '4px',
        marginTop: '16px',
    },
    header: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '12px',
    },
    title: {
        fontSize: '16px',
        fontWeight: 600,
        color: '#cccccc',
        margin: 0,
    },
    nodeInfo: {
        fontSize: '12px',
        color: '#858585',
    },
    addButton: {
        width: '100%',
        padding: '8px',
        backgroundColor: '#0e639c',
        color: '#ffffff',
        border: 'none',
        borderRadius: '4px',
        cursor: 'pointer',
        fontSize: '14px',
        fontWeight: 500,
    },
    form: {
        marginTop: '12px',
        padding: '12px',
        backgroundColor: '#252526',
        borderRadius: '4px',
    },
    formGroup: {
        marginBottom: '12px',
    },
    formRow: {
        display: 'flex',
        gap: '12px',
    },
    label: {
        display: 'block',
        fontSize: '12px',
        color: '#cccccc',
        marginBottom: '4px',
    },
    input: {
        width: '100%',
        padding: '6px 8px',
        backgroundColor: '#3c3c3c',
        color: '#cccccc',
        border: '1px solid #3c3c3c',
        borderRadius: '4px',
        fontSize: '13px',
    },
    inputError: {
        borderColor: '#f48771',
    },
    textarea: {
        width: '100%',
        padding: '6px 8px',
        backgroundColor: '#3c3c3c',
        color: '#cccccc',
        border: '1px solid #3c3c3c',
        borderRadius: '4px',
        fontSize: '13px',
        fontFamily: 'inherit',
        resize: 'vertical',
    },
    select: {
        width: '100%',
        padding: '6px 8px',
        backgroundColor: '#3c3c3c',
        color: '#cccccc',
        border: '1px solid #3c3c3c',
        borderRadius: '4px',
        fontSize: '13px',
    },
    checkboxLabel: {
        display: 'flex',
        alignItems: 'center',
        fontSize: '13px',
        color: '#cccccc',
        cursor: 'pointer',
    },
    checkbox: {
        marginRight: '8px',
    },
    error: {
        display: 'block',
        fontSize: '11px',
        color: '#f48771',
        marginTop: '4px',
    },
    submitError: {
        padding: '8px',
        backgroundColor: '#5a1d1d',
        color: '#f48771',
        borderRadius: '4px',
        fontSize: '12px',
        marginBottom: '12px',
    },
    formActions: {
        display: 'flex',
        gap: '8px',
        marginTop: '12px',
    },
    submitButton: {
        flex: 1,
        padding: '8px',
        backgroundColor: '#0e639c',
        color: '#ffffff',
        border: 'none',
        borderRadius: '4px',
        cursor: 'pointer',
        fontSize: '13px',
        fontWeight: 500,
    },
    cancelButton: {
        flex: 1,
        padding: '8px',
        backgroundColor: '#3c3c3c',
        color: '#cccccc',
        border: 'none',
        borderRadius: '4px',
        cursor: 'pointer',
        fontSize: '13px',
    },
    statsList: {
        marginTop: '24px',
    },
    statsListTitle: {
        fontSize: '14px',
        fontWeight: 600,
        color: '#cccccc',
        marginBottom: '12px',
    },
    emptyState: {
        padding: '16px',
        textAlign: 'center',
        color: '#858585',
        fontSize: '13px',
        backgroundColor: '#252526',
        borderRadius: '4px',
    },
    statsGrid: {
        display: 'grid',
        gap: '8px',
    },
    statCard: {
        padding: '12px',
        backgroundColor: '#252526',
        borderRadius: '4px',
        borderLeft: '3px solid #0e639c',
    },
    statHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '4px',
    },
    statKey: {
        fontSize: '13px',
        fontWeight: 600,
        color: '#4ec9b0',
        fontFamily: 'monospace',
    },
    statCategory: {
        fontSize: '11px',
        color: '#858585',
        textTransform: 'uppercase',
    },
    statName: {
        fontSize: '14px',
        color: '#cccccc',
        marginBottom: '4px',
    },
    statDescription: {
        fontSize: '12px',
        color: '#858585',
        marginBottom: '8px',
    },
    statMeta: {
        display: 'flex',
        gap: '12px',
        fontSize: '11px',
        color: '#858585',
    },
    derivedBadge: {
        color: '#ce9178',
        fontWeight: 500,
    },
};

export default StatDefinitionSection;

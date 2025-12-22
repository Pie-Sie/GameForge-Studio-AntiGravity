/**
 * EXECUTION FLOW:
 * 
 *   [exec_in triggered OR EventBus Update]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Receive Inputs              │ → base_value (75)
 *   └──────────┬──────────────────┘   max_value (100)
 *          │                         modifier (+10)
 *          │                         DEBUG: "[CalculateStatNode] Base:75, Max:100, Mod:+10"
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Calculate current_value     │ → current = base + modifier
 *   └──────────┬──────────────────┘   Example: 75 + 10 = 85
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Check allowNegative flag    │ → if (!allowNegative && current < 0)
 *   └──────────┬──────────────────┘       current = 0
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Calculate percentage        │ → percentage = (current / max) * 100
 *   └──────────┬──────────────────┘   Example: (85 / 100) * 100 = 85%
 *          │                         DEBUG: "[CalculateStatNode] Percentage: 85%"
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Format display_text         │ → Formats based on displayFormat setting
 *   └──────────┬──────────────────┘   Options: "current/max" → "85/100"
 *          │                                "percentage" → "85%"
 *          │                                "bar" → "[████████  ] 85%"
 *          ▼                         DEBUG: "[CalculateStatNode] Display: 85/100"
 *   ┌─────────────────────────────┐
 *   │ Emit Outputs                │ → exec_out (flow)
 *   └─────────────────────────────┘   current_value (85)
 *                                     max_value_out (100)
 *                                     percentage (85)
 *                                     display_text ("85/100")
 * 
 * Key Features:
 * - Auto-calculation on value updates (autoCalculate flag)
 * - EventBus integration for widget updates
 * - Flexible display formats (current/max, %, bar)
 * - Used by: StatDisplayWidget, HealthBar, StaminaBar
 */

import { NodeBase } from '../NodeBase';
import { EventBus } from '../../ecs/EventBus';
import { NodeManifest } from '../../types/SelfManifest';
import { NodeRegistry } from '../../services/NodeRegistry';

declare global {
    interface Window {
        __DEBUG_NODE_CALCULATE_STAT__?: boolean;
    }
}
const DEBUG = () => window.__DEBUG_NODE_CALCULATE_STAT__ ?? false;

/**
 * CalculateStatNode - Berechnet Stat-Werte für StatDisplayWidget
 * 
 * Input Ports:
 * - exec_in (flow): Execution trigger für Neuberechnung
 * - base_value (number): Basis-Stat-Wert (z.B. 75)
 * - max_value (number): Maximum-Wert (z.B. 100) 
 * - modifier (number): Zusätzlicher Modifier (z.B. +10)
 * 
 * Output Ports:
 * - exec_out (flow): Ausgeführt nach Berechnung
 * - current_value (number): Aktueller berechneter Wert
 * - max_value_out (number): Maximum-Wert (durchgereicht)
 * - percentage (number): Prozentwert (0-100)
 * - display_text (string): Formatierter Text für UI (z.B. "85/100")
 * 
 * @category Game Logic
 * @subcategory Stats
 */
export class CalculateStatNode extends NodeBase {

    public nodeId: string; // For EventBus targeting

    // Internal state
    private baseValue: number = 75;
    private maxValue: number = 100;
    private modifier: number = 0;
    private statName: string = 'Health';
    private autoCalculate: boolean = true;
    private allowNegative: boolean = false;
    private displayFormat: string = 'current/max';

    constructor(x: number = 0, y: number = 0) {
        super(x, y);
        this.nodeId = this.id; // Use NodeBase.id as nodeId

        // Input Ports
        this.addInput({ id: 'exec_in', name: 'Execute', dataType: 'flow' });
        this.addInput({ id: 'base_value', name: 'Base Value', dataType: 'number' });
        this.addInput({ id: 'max_value', name: 'Max Value', dataType: 'number' });
        this.addInput({ id: 'modifier', name: 'Modifier', dataType: 'number' });

        // Output Ports
        this.addOutput({ id: 'exec_out', name: 'Then', dataType: 'flow' });
        this.addOutput({ id: 'current_value', name: 'Current Value', dataType: 'number' });
        this.addOutput({ id: 'max_value_out', name: 'Max Value', dataType: 'number' });
        this.addOutput({ id: 'percentage', name: 'Percentage', dataType: 'number' });
        this.addOutput({ id: 'display_text', name: 'Display Text', dataType: 'string' });

        this.setupEventListeners();
    }

    /**
     * Setup EventBus Listeners
     * Pattern: node:<action>:<nodeId>
     */
    private setupEventListeners(): void {
        const eventBus = EventBus.getInstance();

        // Trigger: Calculate stats
        eventBus.subscribe(`node:calculate:${this.nodeId}`, () => {
            this.calculateStats({ action: 'calculate' });
        });

        // Update: Base value
        eventBus.subscribe(`node:update-base:${this.nodeId}`, (data: { value: number }) => {
            this.baseValue = data.value;
            if (this.autoCalculate) {
                this.calculateStats({ action: 'calculate' });
            }
        });

        // Update: Max value
        eventBus.subscribe(`node:update-max:${this.nodeId}`, (data: { value: number }) => {
            this.maxValue = data.value;
            if (this.autoCalculate) {
                this.calculateStats({ action: 'calculate' });
            }
        });

        // Update: Modifier
        eventBus.subscribe(`node:update-modifier:${this.nodeId}`, (data: { value: number }) => {
            this.modifier = data.value;
            if (this.autoCalculate) {
                this.calculateStats({ action: 'calculate' });
            }
        });

        // Configure: Node settings
        eventBus.subscribe(`node:configure:${this.nodeId}`, (data: any) => {
            if (data.statName !== undefined) this.statName = data.statName;
            if (data.autoCalculate !== undefined) this.autoCalculate = data.autoCalculate;
            if (data.allowNegative !== undefined) this.allowNegative = data.allowNegative;
            if (data.displayFormat !== undefined) this.displayFormat = data.displayFormat;
        });
    }

    /**
     * Standard Graph Execution
     */
    public async execute(inputs: Record<string, unknown>, context: any): Promise<any> {
        // Update state from inputs if provided
        if (inputs['base_value'] !== undefined) this.baseValue = Number(inputs['base_value']);
        if (inputs['max_value'] !== undefined) this.maxValue = Number(inputs['max_value']);
        if (inputs['modifier'] !== undefined) this.modifier = Number(inputs['modifier']);

        const result = this.calculateStats({ action: 'calculate' });
        return {
            outputs: {
                'exec_out': true,
                'current_value': result.currentValue,
                'max_value_out': result.maxValue,
                'percentage': result.percentage,
                'display_text': result.displayText
            }
        };
    }

    /**
     * Execute Stat Calculation
     * @param input - Action to perform
     * @returns Calculated stat data
     */
    calculateStats(input: { action: 'calculate' }): { currentValue: number, maxValue: number, percentage: number, displayText: string } {
        try {
            // Berechnung durchführen
            let currentValue = this.baseValue + this.modifier;

            // Negative Werte behandeln
            if (!this.allowNegative && currentValue < 0) {
                currentValue = 0;
            }

            // Percentage berechnen
            const percentage = this.maxValue > 0 ? Math.round((currentValue / this.maxValue) * 100) : 0;

            // Display Text formatieren
            const displayText = this.formatDisplayText(currentValue, this.maxValue, percentage);

            // Results publishen
            this.publishResults(currentValue, this.maxValue, percentage, displayText);
            // Zusätzlich: konsolidiertes State-Event für Combined-Mode Widgets
            EventBus.getInstance().publish(`node:state:${this.nodeId}`, {
                currentValue,
                maxValue: this.maxValue,
                percentage
            });

            console.log(`[CalculateStatNode:${this.nodeId}] Calculated ${this.statName}: ${displayText}`);

            return { currentValue, maxValue: this.maxValue, percentage, displayText };

        } catch (error) {
            console.error(`[CalculateStatNode:${this.nodeId}] Calculation error:`, error);

            // Error-Event senden
            EventBus.getInstance().publish(`stat:error:${this.nodeId}`, {
                nodeId: this.nodeId,
                error: error instanceof Error ? error.message : 'Unknown calculation error'
            });

            return { currentValue: 0, maxValue: this.maxValue, percentage: 0, displayText: 'Error' };
        }
    }

    /**
     * Publish calculated results to EventBus
     */
    private publishResults(currentValue: number, maxValue: number, percentage: number, displayText: string): void {
        const eventBus = EventBus.getInstance();

        // Output-spezifische Events
        eventBus.publish(`node:output:${this.nodeId}:current_value`, { value: currentValue });
        eventBus.publish(`node:output:${this.nodeId}:max_value_out`, { value: maxValue });
        eventBus.publish(`node:output:${this.nodeId}:percentage`, { value: percentage });
        eventBus.publish(`node:output:${this.nodeId}:display_text`, { value: displayText });

        // FIX: Widget-Integration Event für StatDisplayWidget
        eventBus.publish(`node:value:${this.nodeId}`, {
            value: currentValue,
            baseValue: this.baseValue,
            modifier: this.modifier,
            statName: this.statName
        });

        // Stat-spezifisches Event für Widgets
        eventBus.publish(`stat:calculated:${this.nodeId}`, {
            nodeId: this.nodeId,
            statName: this.statName,
            currentValue,
            maxValue,
            percentage,
            displayText,
            timestamp: Date.now()
        });

        // Flow execution
        eventBus.publish(`node:output:${this.nodeId}:exec_out`, {
            nodeId: this.nodeId,
            timestamp: Date.now()
        });
    }

    /**
     * Formatiert den Display-Text basierend auf der Konfiguration
     */
    private formatDisplayText(current: number, max: number, percentage: number): string {
        switch (this.displayFormat) {
            case 'current only':
                return current.toString();
            case 'percentage':
                return `${percentage}%`;
            case 'custom':
                return `${this.statName}: ${current}`;
            case 'current/max':
            default:
                return `${current}/${max}`;
        }
    }

    /**
     * Get current stat values
     * @returns Current stat data
     */
    getStatData(): { currentValue: number, maxValue: number, percentage: number, displayText: string } {
        let currentValue = this.baseValue + this.modifier;

        if (!this.allowNegative && currentValue < 0) {
            currentValue = 0;
        }

        const percentage = this.maxValue > 0 ? Math.round((currentValue / this.maxValue) * 100) : 0;
        const displayText = this.formatDisplayText(currentValue, this.maxValue, percentage);

        return { currentValue, maxValue: this.maxValue, percentage, displayText };
    }

    /**
     * Cleanup - Unsubscribe all EventBus listeners
     */
    cleanup(): void {
        console.log(`[CalculateStatNode] Cleanup: ${this.nodeId}`);
        // EventBus handles cleanup internally
    }
}

// ============================================================================
// NODE MANIFEST (Self-Manifest System)
// ============================================================================

export const NODE_MANIFEST: NodeManifest = {
    type: 'CalculateStatNode',
    name: 'Calculate Stat',
    category: 'Data',
    description: 'Calculates stat values with base, modifier, and max values. Outputs current, max, percentage, and formatted text.',
    ports: {
        inputs: [
            { id: 'exec_in', name: 'Execute', dataType: 'flow' },
            { id: 'base_value', name: 'Base Value', dataType: 'number' },
            { id: 'max_value', name: 'Max Value', dataType: 'number' },
            { id: 'modifier', name: 'Modifier', dataType: 'number' }
        ],
        outputs: [
            { id: 'exec_out', name: 'Then', dataType: 'flow' },
            { id: 'current_value', name: 'Current Value', dataType: 'number' },
            { id: 'max_value_out', name: 'Max Value', dataType: 'number' },
            { id: 'percentage', name: 'Percentage', dataType: 'number' },
            { id: 'display_text', name: 'Display Text', dataType: 'string' }
        ]
    },
    version: '1.0.0',
    author: 'GameForge Studio'
};

// Auto-Register Node
NodeRegistry.register(NODE_MANIFEST, CalculateStatNode);

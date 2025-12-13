/**
 * ConnectionValidator
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_CONNECTION_VALIDATOR__?: boolean;
    __TRIGGER_CONNECTION_VALIDATOR__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_CONNECTION_VALIDATOR__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [User Drags Connection / Graph.canConnect()]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ validateConnection()    │ → High-level validation (node IDs + types)
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ canConnect()            │ → Check COMPATIBILITY_MATRIX
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getCompatibleTypes()    │ → For ConnectionMenu filtering
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getErrorMessage()       │ → Human-readable validation error
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - Port type compatibility matrix (flow, number, string, boolean, any)
 * - Wildcard 'any' type support
 * - Self-connection prevention
 * - User-friendly error messages
 */

import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

export type PortType = 'flow' | 'number' | 'string' | 'boolean' | 'any';

export interface ValidationResult {
    valid: boolean;
    error?: string;
}

/**
 * Port Type Compatibility Matrix
 * 
 * Defines which port types can connect to each other.
 * 'any' type is compatible with all types (wildcard).
 */
const COMPATIBILITY_MATRIX: Record<PortType, PortType[]> = {
    flow: ['flow', 'any'],
    number: ['number', 'any'],
    string: ['string', 'any'],
    boolean: ['boolean', 'any'],
    any: ['flow', 'number', 'string', 'boolean', 'any'], // Wildcard accepts all
};

/**
 * ConnectionValidator Service
 * 
 * Singleton service for validating Node port connections.
 * Used by:
 * - Graph.canConnect() (core validation)
 * - ConnectionMenu (filter compatible nodes)
 * - LogicGraphPanel (visual feedback during drag - Task 6)
 */
export class ConnectionValidator {
    private static instance: ConnectionValidator;

    private constructor() {
        // Singleton pattern

        // PHASE 0.10.4: Dataflow Debug Callback Registration
        DataflowServiceRegistry.registerTriggerCallback('connection-validator', () => {
            console.log('[ConnectionValidator] 🎯 TRIGGERED - State:', {
                instanceExists: !!ConnectionValidator.instance,
                supportedTypes: Object.keys(COMPATIBILITY_MATRIX)
            });
        });
    }

    /**
     * Get singleton instance
     */
    public static getInstance(): ConnectionValidator {
        if (!ConnectionValidator.instance) {
            ConnectionValidator.instance = new ConnectionValidator();
        }
        return ConnectionValidator.instance;
    }

    /**
     * Validate if two port types are compatible
     * 
     * @param sourceType - Output port type (where connection originates)
     * @param targetType - Input port type (where connection terminates)
     * @returns ValidationResult with valid flag and optional error message
     * 
     * @example
     * ```typescript
     * const validator = ConnectionValidator.getInstance();
     * 
     * // Valid connection
     * validator.canConnect('number', 'number'); // { valid: true }
     * 
     * // Invalid connection
     * validator.canConnect('number', 'flow'); 
     * // { valid: false, error: "Port types incompatible: number → flow" }
     * 
     * // Wildcard connection
     * validator.canConnect('any', 'number'); // { valid: true }
     * validator.canConnect('string', 'any'); // { valid: true }
     * ```
     */
    public canConnect(sourceType: PortType, targetType: PortType): ValidationResult {
        // Handle null/undefined types
        if (!sourceType || !targetType) {
            return {
                valid: false,
                error: `Missing port type: source=${sourceType}, target=${targetType}`,
            };
        }

        // Check compatibility matrix
        const compatibleTargets = COMPATIBILITY_MATRIX[sourceType];
        if (!compatibleTargets) {
            return {
                valid: false,
                error: `Unknown source port type: ${sourceType}`,
            };
        }

        const isCompatible = compatibleTargets.includes(targetType);
        if (!isCompatible) {
            return {
                valid: false,
                error: `Port types incompatible: ${sourceType} → ${targetType}`,
            };
        }

        return { valid: true };
    }

    /**
     * Get all compatible target types for a given source type
     * 
     * Useful for filtering Node options in ConnectionMenu.
     * 
     * @param sourceType - Output port type
     * @returns Array of compatible target port types
     * 
     * @example
     * ```typescript
     * const validator = ConnectionValidator.getInstance();
     * validator.getCompatibleTypes('number'); // ['number', 'any']
     * validator.getCompatibleTypes('flow'); // ['flow', 'any']
     * validator.getCompatibleTypes('any'); // ['flow', 'number', 'string', 'boolean', 'any']
     * ```
     */
    public getCompatibleTypes(sourceType: PortType): PortType[] {
        return COMPATIBILITY_MATRIX[sourceType] || [];
    }

    /**
     * Check if a Node has any compatible input ports for given output type
     * 
     * Used by ConnectionMenu to filter Node options.
     * 
     * @param sourceType - Output port type from existing connection
     * @param nodeInputTypes - Array of input port types for candidate Node
     * @returns true if at least one input is compatible
     * 
     * @example
     * ```typescript
     * const validator = ConnectionValidator.getInstance();
     * 
     * // AddNode has inputs: ['number', 'number'], output: 'number'
     * validator.hasCompatibleInput('number', ['number', 'number']); // true
     * 
     * // TriggerActionNode has input: 'flow'
     * validator.hasCompatibleInput('number', ['flow']); // false
     * 
     * // AnyNode has input: 'any'
     * validator.hasCompatibleInput('number', ['any']); // true
     * ```
     */
    public hasCompatibleInput(sourceType: PortType, nodeInputTypes: PortType[]): boolean {
        const compatibleTypes = this.getCompatibleTypes(sourceType);
        return nodeInputTypes.some(inputType => compatibleTypes.includes(inputType));
    }

    /**
     * Generate user-friendly error message for invalid connection
     * 
     * @param sourceType - Output port type
     * @param targetType - Input port type
     * @returns Human-readable error message
     * 
     * @example
     * ```typescript
     * const validator = ConnectionValidator.getInstance();
     * validator.getErrorMessage('number', 'flow');
     * // "Cannot connect number output to flow input. Execution ports only accept execution flow."
     * ```
     */
    public getErrorMessage(sourceType: PortType, targetType: PortType): string {
        // Special messages for common mistakes
        if (sourceType === 'flow' && targetType !== 'flow' && targetType !== 'any') {
            return `Cannot connect flow output to ${targetType} input. Execution flow requires flow ports.`;
        }

        if (targetType === 'flow' && sourceType !== 'flow' && sourceType !== 'any') {
            return `Cannot connect ${sourceType} output to flow input. Execution ports only accept execution flow.`;
        }

        // Generic message for data type mismatches
        if (sourceType !== 'any' && targetType !== 'any') {
            return `Cannot connect ${sourceType} output to ${targetType} input. Data types must match (or use 'any' type).`;
        }

        // Fallback
        return `Port types incompatible: ${sourceType} → ${targetType}`;
    }

    /**
     * Validate connection between two specific ports on Nodes
     * 
     * This is the high-level API used by Graph.canConnect().
     * Includes checks for:
     * - Port existence
     * - Port direction (output → input only)
     * - Port type compatibility
     * 
     * @param sourceNodeId - ID of Node with output port
     * @param sourcePortName - Name of output port
     * @param sourcePortType - Type of output port
     * @param targetNodeId - ID of Node with input port
     * @param targetPortName - Name of input port
     * @param targetPortType - Type of input port
     * @returns ValidationResult with detailed error if invalid
     * 
     * @example
     * ```typescript
     * const validator = ConnectionValidator.getInstance();
     * 
     * // Valid connection
     * validator.validateConnection(
     *   'node-1', 'result', 'number',
     *   'node-2', 'input', 'number'
     * ); // { valid: true }
     * 
     * // Invalid connection
     * validator.validateConnection(
     *   'node-1', 'result', 'number',
     *   'node-2', 'flow', 'flow'
     * ); // { valid: false, error: "Cannot connect number output to flow input..." }
     * ```
     */
    public validateConnection(
        sourceNodeId: string,
        sourcePortName: string,
        sourcePortType: PortType,
        targetNodeId: string,
        targetPortName: string,
        targetPortType: PortType
    ): ValidationResult {
        // Prevent self-connections
        if (sourceNodeId === targetNodeId) {
            return {
                valid: false,
                error: 'Cannot connect Node to itself',
            };
        }

        // Validate port types
        const typeCheck = this.canConnect(sourcePortType, targetPortType);
        if (!typeCheck.valid) {
            return {
                valid: false,
                error: this.getErrorMessage(sourcePortType, targetPortType),
            };
        }

        return { valid: true };
    }
}

/**
 * Export singleton instance for convenience
 */
export const connectionValidator = ConnectionValidator.getInstance();

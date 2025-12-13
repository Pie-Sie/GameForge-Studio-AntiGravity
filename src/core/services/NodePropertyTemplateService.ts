/**
 * NodePropertyTemplateService
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_NODE_PROPERTY_TEMPLATE__?: boolean;
    __TRIGGER_NODE_PROPERTY_TEMPLATE__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_NODE_PROPERTY_TEMPLATE__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [Widget Manifest / Node Integration]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getNodeModePropertyTpl()│ → Returns 3-mode dropdown (manual/combined/separate)
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getCombinedNodeIdProp() │ → Single node ID for combined mode
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getSeparateNodeIdProps()│ → Per-property node IDs
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getActiveNodeId()       │ → Determines active node based on mode
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - 3-Mode System (manual, combined, separate)
 * - Node ID property templates
 * - EventBus subscription pattern
 * - Conditional visibility (visibleWhen)
 */

import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

// Dataflow Debug Trigger Callback (Module-Level)
DataflowServiceRegistry.registerTriggerCallback('node-property-template', () => {
    console.log('[NodePropertyTemplateService] 🎯 TRIGGERED - Static service with node mode options:', {
        nodeModeOptionsCount: NodePropertyTemplateService.NODE_MODE_OPTIONS.length
    });
});

export type NodeMode = 'manual' | 'combined' | 'separate';

export interface NodeModeOption {
    value: NodeMode;
    label: string;
    description: string;
}

export class NodePropertyTemplateService {
    /**
     * Node Mode Options (3-Mode System)
     */
    static readonly NODE_MODE_OPTIONS: NodeModeOption[] = [
        {
            value: 'manual',
            label: 'No Database',
            description: 'Widget values set manually via Inspector (static values)'
        },
        {
            value: 'combined',
            label: 'Combined Node',
            description: 'Single Node controls all widget properties (dynamic values)'
        },
        {
            value: 'separate',
            label: 'Separate Nodes',
            description: 'Each property connected to individual Node (dynamic values)'
        }
    ];

    /**
     * Get Node Mode Property Template
     * Returns standardized nodeMode dropdown for manifests
     */
    static getNodeModePropertyTemplate(): any {
        return {
            name: 'nodeMode',
            type: 'select',
            label: 'Node Integration Mode',
            defaultValue: 'manual',
            options: this.NODE_MODE_OPTIONS.map(opt => ({
                value: opt.value,
                label: opt.label
            })),
            category: 'Node Integration'
        };
    }

    /**
     * Get Combined Node ID Property Template
     * For widgets using 'combined' mode
     */
    static getCombinedNodeIdPropertyTemplate(): any {
        return {
            name: 'combinedNodeId',
            type: 'string',
            label: 'Combined Node ID',
            defaultValue: '',
            placeholder: 'node-id-123',
            category: 'Node Integration',
            visibleWhen: { nodeMode: 'combined' }
        };
    }

    /**
     * Get Separate Node ID Property Templates
     * For widgets using 'separate' mode with multiple properties
     * 
     * @param propertyNames Array of property names that can be node-controlled
     * @example ['label', 'value', 'color']
     */
    static getSeparateNodeIdPropertyTemplates(propertyNames: string[]): any[] {
        return propertyNames.map(propName => ({
            name: `${propName}NodeId`,
            type: 'string',
            label: `${propName.charAt(0).toUpperCase() + propName.slice(1)} Node ID`,
            defaultValue: '',
            placeholder: `${propName}-node-id`,
            category: 'Node Integration',
            visibleWhen: { nodeMode: 'separate' }
        }));
    }

    /**
     * Get Complete Node Integration Property Set
     * Returns all properties needed for full 3-mode support
     * 
     * @param separateNodeProperties Array of property names for separate mode
     */
    static getCompleteNodeIntegrationProperties(separateNodeProperties: string[] = []): any[] {
        return [
            this.getNodeModePropertyTemplate(),
            this.getCombinedNodeIdPropertyTemplate(),
            ...this.getSeparateNodeIdPropertyTemplates(separateNodeProperties)
        ];
    }

    /**
     * Get Active Node ID from Widget Props
     * Utility function to determine which node ID is active based on mode
     * 
     * @param props Widget props containing nodeMode and node IDs
     * @param propertyName Property name for separate mode (optional)
     */
    static getActiveNodeId(
        props: { nodeMode: NodeMode; combinedNodeId?: string; [key: string]: any },
        propertyName?: string
    ): string | null {
        switch (props.nodeMode) {
            case 'combined':
                return props.combinedNodeId || null;
            case 'separate':
                if (!propertyName) return null;
                return props[`${propertyName}NodeId`] || null;
            case 'manual':
            default:
                return null;
        }
    }

    /**
     * Generate EventBus Subscription Pattern
     * Returns standardized event name for node value updates
     * 
     * @param nodeId Node ID to subscribe to
     */
    static getNodeValueEventName(nodeId: string): string {
        return `node:value:${nodeId}`;
    }

    /**
     * Validate Node Mode
     */
    static isValidNodeMode(mode: string): mode is NodeMode {
        return ['manual', 'combined', 'separate'].includes(mode);
    }

    /**
     * Get Singleton Instance
     * Ensures only one instance exists
     */
    private static instance: NodePropertyTemplateService;

    static getInstance(): NodePropertyTemplateService {
        if (!this.instance) {
            this.instance = new NodePropertyTemplateService();
        }
        return this.instance;
    }

    /**
     * Get Node Mode Properties (Convenience Method)
     * Alias for getCompleteNodeIntegrationProperties
     */
    getNodeModeProperties(separateNodeProperties: string[] = []): any[] {
        return NodePropertyTemplateService.getCompleteNodeIntegrationProperties(separateNodeProperties);
    }
}

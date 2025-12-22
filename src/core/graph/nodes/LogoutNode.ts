import { NodeBase } from '../NodeBase';
import { EventBus } from '../../ecs/EventBus';
import { NodeManifest } from '../../types/SelfManifest';
import { NodeRegistry } from '../../services/NodeRegistry';

/**
 * @class LogoutNode
 * @description Action node that logs out the current user when triggered.
 * Can be triggered by Button widgets via EventBus.
 * SuperAdmin-only flag to restrict usage in production templates.
 */
export class LogoutNode extends NodeBase {
    public superAdminOnly: boolean = true; // Only SuperAdmin can add this node
    public nodeId: string; // Unique ID for this node instance (for button targeting)

    /**
     * Initializes a new instance of the LogoutNode.
     * @param {number} [x=0] - The x-coordinate of the node.
     * @param {number} [y=0] - The y-coordinate of the node.
     */
    constructor(x: number = 0, y: number = 0) {
        super(x, y);
        this.nodeId = this.id; // Use NodeBase.id as nodeId

        // Execution input (flow control)
        this.addInput({ id: 'exec_in', name: 'Execute', dataType: 'flow' });

        // Execution output (continues flow after logout)
        this.addOutput({ id: 'exec_out', name: 'Then', dataType: 'flow' });

        // Success/Failure outputs
        this.addOutput({ id: 'success_out', name: 'Success', dataType: 'boolean' });
        this.addOutput({ id: 'error_out', name: 'Error', dataType: 'string' });

        // Subscribe to EventBus for button triggers
        this.subscribeToTriggers();
    }

    /**
     * Subscribe to EventBus for button triggers targeting this node.
     * Button widgets publish 'node:trigger:<nodeId>' events.
     */
    private subscribeToTriggers(): void {
        const eventBus = EventBus.getInstance();
        const eventName = `node:trigger:${this.nodeId}`;

        eventBus.subscribe(eventName, async (payload: any) => {
            console.log(`[LogoutNode] Triggered by button: ${payload?.buttonId || 'unknown'}`);
            await this.performLogout();
        });
    }

    /**
     * Standard Graph Execution
     */
    /**
     * Standard Graph Execution
     */
    public async execute(inputs: Record<string, unknown>, context: any): Promise<any> {
        await this.performLogout();
        return { outputs: { 'exec_out': true } };
    }

    /**
     * Execute the logout action.
     * Publishes 'auth:logout' event for AuthContext to handle.
     */
    public async performLogout(): Promise<void> {
        try {
            const eventBus = EventBus.getInstance();

            // Publish logout event (AuthContext should subscribe to this)
            eventBus.publish('auth:logout');

            // Emit success
            console.log('[LogoutNode] Logout initiated successfully.');
        } catch (error: any) {
            console.error('[LogoutNode] Logout failed:', error);
        }
    }

    /**
     * Cleanup subscriptions when node is destroyed.
     */
    public destroy(): void {
        const eventBus = EventBus.getInstance();
        const eventName = `node:trigger:${this.nodeId}`;
        // Note: EventBus.unsubscribe requires the original callback reference
        // For proper cleanup, store callback reference in constructor
    }
}

// ============================================================================
// NODE MANIFEST (Self-Manifest System)
// ============================================================================

export const NODE_MANIFEST: NodeManifest = {
    type: 'LogoutNode',
    name: 'Logout',
    category: 'Action',
    description: 'Action node that logs out the current user via EventBus. SuperAdmin-only.',
    ports: {
        inputs: [
            { id: 'exec_in', name: 'Execute', dataType: 'flow' }
        ],
        outputs: [
            { id: 'exec_out', name: 'Then', dataType: 'flow' },
            { id: 'success_out', name: 'Success', dataType: 'boolean' },
            { id: 'error_out', name: 'Error', dataType: 'string' }
        ]
    },
    version: '1.0.0',
    author: 'GameForge Studio'
};

// Auto-Register Node
NodeRegistry.register(NODE_MANIFEST, LogoutNode);

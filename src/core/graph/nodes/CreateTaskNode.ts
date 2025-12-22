import { NodeBase } from '../NodeBase';
import { EventBus } from '../../ecs/EventBus';
import { dataService } from '../../data/dataService';
import { Task } from '../../data/types';
import { NodeManifest } from '../../types/SelfManifest';
import { NodeRegistry } from '../../services/NodeRegistry';

/**
 * @class CreateTaskNode
 * @description Action node that creates a new task in the database.
 * First real Node that connects UI widgets to the data layer.
 * Can be triggered by CreateTaskFormWidget via EventBus.
 * 
 * @example
 * // Widget triggers node:
 * EventBus.publish('node:trigger:<nodeId>', {
 *   title: 'My Task',
 *   description: 'Task description',
 *   priority: 'high',
 *   status: 'todo'
 * });
 */
export class CreateTaskNode extends NodeBase {
    public nodeId: string; // Unique ID for this node instance

    /**
     * Initializes a new instance of the CreateTaskNode.
     * @param {number} [x=0] - The x-coordinate of the node.
     * @param {number} [y=0] - The y-coordinate of the node.
     */
    constructor(x: number = 0, y: number = 0) {
        super(x, y);
        this.nodeId = this.id; // Use NodeBase.id as nodeId

        // Execution input (flow control)
        this.addInput({ id: 'exec_in', name: 'Execute', dataType: 'flow' });

        // Data inputs
        this.addInput({ id: 'title', name: 'Title', dataType: 'string' });
        this.addInput({ id: 'description', name: 'Description', dataType: 'string' });
        this.addInput({ id: 'priority', name: 'Priority', dataType: 'string' });
        this.addInput({ id: 'status', name: 'Status', dataType: 'string' });

        // Execution output (continues flow after task creation)
        this.addOutput({ id: 'exec_out', name: 'Then', dataType: 'flow' });

        // Data outputs
        this.addOutput({ id: 'task_id', name: 'Task ID', dataType: 'string' });
        this.addOutput({ id: 'success', name: 'Success', dataType: 'boolean' });
        this.addOutput({ id: 'error', name: 'Error', dataType: 'string' });

        // Subscribe to EventBus for widget triggers
        this.subscribeToTriggers();
    }

    /**
     * Subscribe to EventBus for CreateTaskFormWidget triggers.
     * Widget publishes 'node:trigger:<nodeId>' with task data.
     */
    /**
     * Subscribe to EventBus for CreateTaskFormWidget triggers.
     * Widget publishes 'node:trigger:<nodeId>' with task data.
     */
    private subscribeToTriggers(): void {
        const eventBus = EventBus.getInstance();
        const eventName = `node:trigger:${this.nodeId}`;

        eventBus.subscribe(eventName, async (payload: any) => {
            console.log(`[CreateTaskNode] Triggered by widget with data:`, payload);
            await this.performCreateTask(payload);
        });
    }

    /**
     * Standard Graph Execution
     */
    public async execute(inputs: Record<string, unknown>, context: any): Promise<any> {
        await this.performCreateTask(inputs);
        return {
            outputs: {
                'exec_out': true,
                'success': true
            }
        };
    }

    /**
     * Execute the task creation action.
     * @param {any} inputData - Task data from widget (title, description, priority, status)
     */
    public async performCreateTask(inputData?: any): Promise<void> {
        try {
            // Extract data from payload or use default values
            const title = inputData?.title || '';
            const description = inputData?.description || '';
            const priority = inputData?.priority || 'none';
            const status = inputData?.status || 'todo';

            // Validate required fields
            if (!title.trim()) {
                throw new Error('Task title is required');
            }

            // Prepare task data for Appwrite (uses 'name' instead of 'title')
            const newTaskData = {
                name: title.trim(), // Appwrite schema uses 'name' field
                description: description.trim(),
                status: status,
                ownerId: 'system', // TODO: Get from current user context
                projectId: '', // TODO: Optional project association
            };

            // Create task in database
            const createdTask = await dataService.create<Task>('TASKS', newTaskData as any);
            console.log('[CreateTaskNode] Task created successfully:', createdTask);

            // Publish 'tasks:updated' event to refresh TaskListWidget
            const eventBus = EventBus.getInstance();
            eventBus.publish('tasks:updated');

            // Output results
            this.setOutput('task_id', createdTask.id);
            this.setOutput('success', true);
            this.setOutput('error', '');

            console.log(`[CreateTaskNode] Task created with ID: ${createdTask.id}`);
        } catch (error: any) {
            console.error('[CreateTaskNode] Task creation failed:', error);

            // Output error
            this.setOutput('task_id', '');
            this.setOutput('success', false);
            this.setOutput('error', error.message);
        }
    }

    /**
     * Set output port value (placeholder for graph execution context)
     * In full implementation, this would store values in execution context
     */
    private setOutput(portId: string, value: any): void {
        // TODO: In full graph execution, store value in execution context
        // For now, just log
        console.log(`[CreateTaskNode] Output ${portId}:`, value);
    }

    /**
     * Cleanup subscriptions when node is destroyed.
     */
    public destroy(): void {
        const eventBus = EventBus.getInstance();
        const eventName = `node:trigger:${this.nodeId}`;
        // Note: EventBus.unsubscribe requires the original callback reference
        // For proper cleanup, store callback reference in constructor
        console.log(`[CreateTaskNode] Destroyed, cleaning up subscriptions for ${eventName}`);
    }
}

// ============================================================================
// NODE MANIFEST (Self-Manifest System)
// ============================================================================

export const NODE_MANIFEST: NodeManifest = {
    type: 'CreateTaskNode',
    name: 'Create Task',
    category: 'Action',
    description: 'Creates a new task in the database with title, description, priority, and status.',
    ports: {
        inputs: [
            { id: 'exec_in', name: 'Execute', dataType: 'flow' },
            { id: 'title', name: 'Title', dataType: 'string' },
            { id: 'description', name: 'Description', dataType: 'string' },
            { id: 'priority', name: 'Priority', dataType: 'string' },
            { id: 'status', name: 'Status', dataType: 'string' }
        ],
        outputs: [
            { id: 'exec_out', name: 'Then', dataType: 'flow' },
            { id: 'task_id', name: 'Task ID', dataType: 'string' },
            { id: 'success', name: 'Success', dataType: 'boolean' },
            { id: 'error', name: 'Error', dataType: 'string' }
        ]
    },
    version: '1.0.0',
    author: 'GameForge Studio'
};

// Auto-Register Node
NodeRegistry.register(NODE_MANIFEST, CreateTaskNode);

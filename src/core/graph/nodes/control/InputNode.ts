import { NodeBase } from '../../NodeBase';
import { ExecutionContext, ExecutionResult } from '../../IExecutable';
import { NodeManifest } from '../../../types/SelfManifest';
import { NodeRegistry } from '../../../services/NodeRegistry';

export class InputNode extends NodeBase {
    private currentDirection: string = 'right';
    private currentVector: { x: number, y: number } = { x: 1, y: 0 };
    private lastAction: string = '';

    private boundHandleKeyDown: (e: KeyboardEvent) => void;

    constructor(x: number, y: number) {
        super(x, y);
        this.addInput({ id: 'context', name: 'Context', dataType: 'string', defaultValue: 'gameplay' });
        this.addOutput({ id: 'direction', name: 'Direction', dataType: 'string' });
        this.addOutput({ id: 'directionVector', name: 'Vector', dataType: 'any' }); // New Output
        this.addOutput({ id: 'action', name: 'Action', dataType: 'string' });

        this.boundHandleKeyDown = this.handleKeyDown.bind(this);
        // Listen for keyboard events for 'gameplay' context
        if (typeof window !== 'undefined') {
            window.addEventListener('keydown', this.boundHandleKeyDown);
        }
    }

    private handleKeyDown(e: KeyboardEvent) {
        // Simple mapping for Snake / Tetris
        switch (e.key) {
            case 'ArrowUp':
            case 'w':
                this.currentDirection = 'up';
                this.currentVector = { x: 0, y: -1 };
                break;
            case 'ArrowDown':
            case 's':
                this.currentDirection = 'down';
                this.currentVector = { x: 0, y: 1 };
                break;
            case 'ArrowLeft':
            case 'a':
                this.currentDirection = 'left';
                this.currentVector = { x: -1, y: 0 };
                break;
            case 'ArrowRight':
            case 'd':
                this.currentDirection = 'right';
                this.currentVector = { x: 1, y: 0 };
                break;
            case ' ':
            case 'Enter': this.lastAction = 'press'; break;
        }
    }

    public async execute(inputs: Record<string, unknown>, _context: ExecutionContext): Promise<ExecutionResult> {
        // In gameplay context, we just output the last captured direction
        const direction = this.currentDirection;
        const vector = this.currentVector;
        const action = this.lastAction;

        // Reset action after read (pulse behavior)
        this.lastAction = '';

        return {
            outputs: {
                'direction': direction,
                'directionVector': vector,
                'action': action
            }
        };
    }

    public dispose() {
        if (typeof window !== 'undefined') {
            window.removeEventListener('keydown', this.boundHandleKeyDown);
        }
    }
}

export const NODE_MANIFEST: NodeManifest = {
    type: 'InputNode',
    name: 'Input',
    category: 'Control',
    description: 'Captures user input (keyboard/mouse) for game control.',
    ports: {
        inputs: [
            { id: 'context', name: 'Context', dataType: 'string', defaultValue: 'gameplay' }
        ],
        outputs: [
            { id: 'direction', name: 'Direction', dataType: 'string' },
            { id: 'directionVector', name: 'Vector', dataType: 'any' },
            { id: 'action', name: 'Action', dataType: 'string' }
        ]
    },
    version: '1.1.0',
    author: 'GameForge Studio'
};

NodeRegistry.register(NODE_MANIFEST, InputNode);

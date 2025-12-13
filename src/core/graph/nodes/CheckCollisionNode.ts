/**
 * EXECUTION FLOW:
 * 
 *   [Inputs Received]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Receive 8 Inputs            │ → boxA_x, boxA_y, boxA_width, boxA_height
 *   └──────────┬──────────────────┘   boxB_x, boxB_y, boxB_width, boxB_height
 *          │                         DEBUG: "[CheckCollisionNode] BoxA: {x,y,w,h}, BoxB: {x,y,w,h}"
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Call CollisionDetection     │ → CollisionDetectionService.detectCollision(boxA, boxB)
 *   │ Service                     │
 *   └──────────┬──────────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ AABB Overlap Check          │ → Algorithm: Check if boxes overlap
 *   └──────────┬──────────────────┘   (boxA.right > boxB.left && boxA.left < boxB.right &&
 *          │                          boxA.bottom > boxB.top && boxA.top < boxB.bottom)
 *          │
 *          ├──── Collision Detected ────┐
 *          │                            ▼
 *          │                      ┌─────────────────────────────┐
 *          │                      │ Calculate Overlap Area      │ → overlapWidth * overlapHeight
 *          │                      └──────────┬──────────────────┘
 *          │                                 ▼
 *          │                      ┌─────────────────────────────┐
 *          │                      │ Set distance = 0            │ → Boxes are touching/overlapping
 *          │                      └──────────┬──────────────────┘   DEBUG: "[CheckCollisionNode] COLLISION: Area=X"
 *          │
 *          └──── No Collision ────┐
 *                                 ▼
 *                           ┌─────────────────────────────┐
 *                           │ Calculate Min Distance      │ → Minimum distance between boxes
 *                           └──────────┬──────────────────┘   (Euclidean distance from centers)
 *                                      ▼                      DEBUG: "[CheckCollisionNode] NO COLLISION: Dist=X"
 *                           ┌─────────────────────────────┐
 *                           │ Set overlapArea = 0         │
 *                           └─────────────────────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Emit Outputs                │ → hasCollision (boolean)
 *   └─────────────────────────────┘   overlapArea (number)
 *                                     distance (number)
 * 
 * Key Features:
 * - AABB (Axis-Aligned Bounding Box) collision detection
 * - Calculates overlap area in pixels² (for UI window management)
 * - Calculates minimum distance (for proximity checks)
 * - Used for: UI Layout, Game Physics, Window Collision Detection
 */

import { NodeBase } from '../NodeBase';
import { NodeManifest } from '../../types/SelfManifest';
import { NodeRegistry } from '../../services/NodeRegistry';
import { CollisionDetectionService } from '../../services/logicgraph/CollisionDetectionService';

declare global {
  interface Window {
    __DEBUG_NODE_CHECK_COLLISION__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_NODE_CHECK_COLLISION__ ?? false;

/**
 * CheckCollisionNode
 * 
 * Logic Graph Node für Kollisionserkennung zwischen zwei Bounding Boxes.
 * Verwendet CollisionDetectionService für AABB (Axis-Aligned Bounding Box) Detection.
 * 
 * **Use Case:**
 * - Template Admin erstellt UI-Layout mit automatischer Fenster-Platzierung
 * - SuperAdmin erstellt "Window Collision Detection" Funktion
 * - Game Logic: Check if player character overlaps with collectible item
 * 
 * **Inputs:**
 * - boxA_x, boxA_y, boxA_width, boxA_height: First bounding box
 * - boxB_x, boxB_y, boxB_width, boxB_height: Second bounding box
 * 
 * **Outputs:**
 * - hasCollision: boolean (true if boxes overlap)
 * - overlapArea: number (overlap area in pixels², 0 if no overlap)
 * - distance: number (minimum distance between boxes in pixels, 0 if overlap)
 * 
 * **NODE_MANIFEST:**
 * ```json
 * {
 *   "id": "check-collision",
 *   "name": "Check Collision",
 *   "category": "logic",
 *   "description": "Check if two bounding boxes collide (AABB detection)",
 *   "author": "GameForge Studio",
 *   "version": "1.0.0"
 * }
 * ```
 * 
 * @example
 * ```typescript
 * const node = new CheckCollisionNode();
 * node.setInputValue('boxA_x', 100);
 * node.setInputValue('boxA_y', 100);
 * node.setInputValue('boxA_width', 200);
 * node.setInputValue('boxA_height', 150);
 * node.setInputValue('boxB_x', 250);
 * node.setInputValue('boxB_y', 150);
 * node.setInputValue('boxB_width', 100);
 * node.setInputValue('boxB_height', 100);
 * node.execute();
 * const hasCollision = node.getOutputValue('hasCollision'); // true (boxes overlap)
 * const overlapArea = node.getOutputValue('overlapArea'); // 2500 px²
 * ```
 */
/**
 * @class CheckCollisionNode
 * @description A logic node that checks collision between two bounding boxes using AABB detection.
 * 
 * **Use Case:**
 * - Template Admin: UI-Layout mit automatischer Fenster-Platzierung
 * - SuperAdmin: "Window Collision Detection" Funktion
 * - Game Logic: Player-Item collision detection
 * 
 * **Note:** Execution logic is handled by NodeExecutor/Logic Graph System.
 * This class only defines the node structure (ports).
 */
export class CheckCollisionNode extends NodeBase {
    /**
     * Initializes a new instance of the CheckCollisionNode.
     * @param {number} [x=0] - The x-coordinate of the node.
     * @param {number} [y=0] - The y-coordinate of the node.
     */
    constructor(x: number = 0, y: number = 0) {
        super(x, y);

        // Box A inputs
        this.addInput({ id: 'boxA_x', name: 'Box A: X', dataType: 'number' });
        this.addInput({ id: 'boxA_y', name: 'Box A: Y', dataType: 'number' });
        this.addInput({ id: 'boxA_width', name: 'Box A: Width', dataType: 'number' });
        this.addInput({ id: 'boxA_height', name: 'Box A: Height', dataType: 'number' });

        // Box B inputs
        this.addInput({ id: 'boxB_x', name: 'Box B: X', dataType: 'number' });
        this.addInput({ id: 'boxB_y', name: 'Box B: Y', dataType: 'number' });
        this.addInput({ id: 'boxB_width', name: 'Box B: Width', dataType: 'number' });
        this.addInput({ id: 'boxB_height', name: 'Box B: Height', dataType: 'number' });

        // Outputs
        this.addOutput({ id: 'hasCollision', name: 'Has Collision', dataType: 'boolean' });
        this.addOutput({ id: 'overlapArea', name: 'Overlap Area (px²)', dataType: 'number' });
        this.addOutput({ id: 'distance', name: 'Distance (px)', dataType: 'number' });
    }
}

// ============================================================================
// NODE MANIFEST (Self-Manifest System)
// ============================================================================

export const NODE_MANIFEST: NodeManifest = {
    type: 'CheckCollisionNode',
    name: 'Check Collision',
    category: 'Logic',
    description: 'Check if two bounding boxes collide using AABB detection. Outputs collision status, overlap area, and distance.',
    ports: {
        inputs: [
            { id: 'boxA_x', name: 'Box A: X', dataType: 'number' },
            { id: 'boxA_y', name: 'Box A: Y', dataType: 'number' },
            { id: 'boxA_width', name: 'Box A: Width', dataType: 'number' },
            { id: 'boxA_height', name: 'Box A: Height', dataType: 'number' },
            { id: 'boxB_x', name: 'Box B: X', dataType: 'number' },
            { id: 'boxB_y', name: 'Box B: Y', dataType: 'number' },
            { id: 'boxB_width', name: 'Box B: Width', dataType: 'number' },
            { id: 'boxB_height', name: 'Box B: Height', dataType: 'number' }
        ],
        outputs: [
            { id: 'hasCollision', name: 'Has Collision', dataType: 'boolean' },
            { id: 'overlapArea', name: 'Overlap Area (px²)', dataType: 'number' },
            { id: 'distance', name: 'Distance (px)', dataType: 'number' }
        ]
    },
    version: '1.0.0',
    author: 'GameForge Studio'
};

// Auto-Register Node
NodeRegistry.register(NODE_MANIFEST, CheckCollisionNode);

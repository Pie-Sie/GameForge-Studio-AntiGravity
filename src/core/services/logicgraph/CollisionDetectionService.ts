/**
 * CollisionDetectionService
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_COLLISION_DETECTION__?: boolean;
    __TRIGGER_COLLISION_DETECTION__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_COLLISION_DETECTION__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [Group Operation (Move, Resize, Create)]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getGroupBounds(group)   │ → Returns { x, y, width, height }
 *   └──────────┬──────────────┘        → Respects collapsed state
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ checkOverlap(A, B)      │ → AABB collision detection
 *   └──────────┬──────────────┘        → Returns boolean
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ findCollidingGroups()   │ → Filters all groups with overlap
 *   └─────────────────────────┘        → Returns Group[]
 * 
 * Key Features:
 * - AABB (Axis-Aligned Bounding Box) collision
 * - Respects collapsed state (200x40px vs expanded)
 * - Singleton pattern
 */

import { Group } from './LogicGraphGroupService';
import { DataflowServiceRegistry } from '../../ui/admin/dataflow-debugging/DataflowServiceRegistry';
export class CollisionDetectionService {
    private static instance: CollisionDetectionService | null = null;

    private constructor() {
        // PHASE 0.10.5: Dataflow Debug Callback Registration
        DataflowServiceRegistry.registerTriggerCallback('lg-collision-detection', () => {
            console.log('[CollisionDetection] 🎯 TRIGGERED - State:', {
                instanceExists: !!CollisionDetectionService.instance
            });
        });
    }

    /**
     * Get singleton instance
     */
    public static getInstance(): CollisionDetectionService {
        if (!this.instance) {
            this.instance = new CollisionDetectionService();
        }
        return this.instance;
    }

    /**
     * Get bounding box for a group (respects collapsed state)
     * 
     * **KRITISCH:** Collapsed Groups haben kleinere Bounds (200x40px Title Bar),
     * NICHT die expanded Bounds (originalWidth x originalHeight)!
     * 
     * @param group - Group object
     * @returns Bounding box { x, y, width, height }
     */
    public getGroupBounds(group: Group): { x: number; y: number; width: number; height: number } {
        // CRITICAL FIX: Wenn collapsed, nutze AKTUELLE Bounds (width/height),
        // NICHT originalWidth/originalHeight (die sind für expanded State)!
        // 
        // Beispiel:
        // - Collapsed: width=200px, height=40px (Title Bar)
        // - Expanded: width=400px, height=300px
        // 
        // Problem VORHER: Collapsed Gruppe wurde als 400x300px behandelt → falsche Collision-Berechnung
        // Problem NACHHER: Collapsed Gruppe nutzt 200x40px → korrekte Collision-Berechnung
        
        return {
            x: group.x,
            y: group.y,
            width: group.width,   // IMMER aktuelle Breite (collapsed oder expanded)
            height: group.height  // IMMER aktuelle Höhe (collapsed oder expanded)
        };
    }

    /**
     * Check if two bounding boxes overlap (AABB collision)
     * 
     * @param boundsA - First bounding box
     * @param boundsB - Second bounding box
     * @returns true if overlap detected, false otherwise
     */
    public checkOverlap(
        boundsA: { x: number; y: number; width: number; height: number },
        boundsB: { x: number; y: number; width: number; height: number }
    ): boolean {
        // AABB (Axis-Aligned Bounding Box) Collision Detection
        // Returns true if boxes overlap in BOTH X and Y axis
        // NOTE: Edge-to-edge contact (touching) is NOT considered overlap
        const noOverlap = (
            boundsA.x + boundsA.width <= boundsB.x ||   // A is left of B (or touching)
            boundsA.x >= boundsB.x + boundsB.width ||   // A is right of B (or touching)
            boundsA.y + boundsA.height <= boundsB.y ||  // A is above B (or touching)
            boundsA.y >= boundsB.y + boundsB.height     // A is below B (or touching)
        );
        
        return !noOverlap;
    }

    /**
     * Find all groups that collide with given bounds
     * 
     * @param bounds - Bounding box to check
     * @param groups - Iterable of groups to check against
     * @param excludeGroupId - Optional group ID to exclude from check (e.g. self)
     * @param includeHidden - Include hidden groups in check (default: false)
     * @returns Array of colliding groups
     */
    public findCollidingGroups(
        bounds: { x: number; y: number; width: number; height: number },
        groups: Iterable<Group>,
        excludeGroupId?: string,
        includeHidden: boolean = false
    ): Group[] {
        const colliding: Group[] = [];

        for (const group of groups) {
            // Skip excluded group (e.g. self)
            if (excludeGroupId && group.id === excludeGroupId) {
                continue;
            }

            // Skip hidden groups (unless explicitly requested)
            if (!includeHidden && group.hidden) {
                continue;
            }

            // Get group bounds (respects collapsed state)
            const groupBounds = this.getGroupBounds(group);

            // Check overlap
            if (this.checkOverlap(bounds, groupBounds)) {
                colliding.push(group);
            }
        }

        return colliding;
    }

    /**
     * Check if bounds overlap with ANY group in collection
     * 
     * @param bounds - Bounding box to check
     * @param groups - Iterable of groups to check against
     * @param excludeGroupId - Optional group ID to exclude from check
     * @param includeHidden - Include hidden groups in check (default: false)
     * @returns true if ANY overlap detected, false otherwise
     */
    public hasOverlapWithGroups(
        bounds: { x: number; y: number; width: number; height: number },
        groups: Iterable<Group>,
        excludeGroupId?: string,
        includeHidden: boolean = false
    ): boolean {
        for (const group of groups) {
            if (excludeGroupId && group.id === excludeGroupId) continue;
            if (!includeHidden && group.hidden) continue;

            const groupBounds = this.getGroupBounds(group);
            if (this.checkOverlap(bounds, groupBounds)) {
                return true; // Early exit on first collision
            }
        }

        return false;
    }

    /**
     * Calculate overlap area between two bounding boxes
     * 
     * @param boundsA - First bounding box
     * @param boundsB - Second bounding box
     * @returns Overlap area in pixels² (0 if no overlap)
     */
    public calculateOverlapArea(
        boundsA: { x: number; y: number; width: number; height: number },
        boundsB: { x: number; y: number; width: number; height: number }
    ): number {
        if (!this.checkOverlap(boundsA, boundsB)) {
            return 0; // No overlap
        }

        // Calculate overlap rectangle
        const overlapX = Math.max(boundsA.x, boundsB.x);
        const overlapY = Math.max(boundsA.y, boundsB.y);
        const overlapRight = Math.min(boundsA.x + boundsA.width, boundsB.x + boundsB.width);
        const overlapBottom = Math.min(boundsA.y + boundsA.height, boundsB.y + boundsB.height);

        const overlapWidth = overlapRight - overlapX;
        const overlapHeight = overlapBottom - overlapY;

        return overlapWidth * overlapHeight;
    }

    /**
     * Get distance between two bounding boxes
     * If boxes overlap, returns 0.
     * Otherwise returns minimum distance between edges.
     * 
     * @param boundsA - First bounding box
     * @param boundsB - Second bounding box
     * @returns Minimum distance in pixels (0 if overlap)
     */
    public getDistance(
        boundsA: { x: number; y: number; width: number; height: number },
        boundsB: { x: number; y: number; width: number; height: number }
    ): number {
        if (this.checkOverlap(boundsA, boundsB)) {
            return 0; // Overlap = distance 0
        }

        // Calculate horizontal distance
        const horizontalDistance = Math.max(
            0,
            boundsA.x - (boundsB.x + boundsB.width), // A is right of B
            boundsB.x - (boundsA.x + boundsA.width)  // B is right of A
        );

        // Calculate vertical distance
        const verticalDistance = Math.max(
            0,
            boundsA.y - (boundsB.y + boundsB.height), // A is below B
            boundsB.y - (boundsA.y + boundsA.height)  // B is below A
        );

        // Return Euclidean distance
        return Math.sqrt(horizontalDistance ** 2 + verticalDistance ** 2);
    }
}

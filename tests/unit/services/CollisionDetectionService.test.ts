import { CollisionDetectionService } from '../../../src/core/services/logicgraph/CollisionDetectionService';
import { Group } from '../../../src/core/services/logicgraph/LogicGraphGroupService';

describe('CollisionDetectionService', () => {
    let service: CollisionDetectionService;

    beforeEach(() => {
        service = CollisionDetectionService.getInstance();
    });

    describe('getGroupBounds', () => {
        it('should return current bounds for expanded group', () => {
            const group: Group = {
                id: 'group1',
                x: 100,
                y: 100,
                width: 400,
                height: 300,
                name: 'Test Group',
                collapsed: false
            };

            const bounds = service.getGroupBounds(group);

            expect(bounds).toEqual({
                x: 100,
                y: 100,
                width: 400,
                height: 300
            });
        });

        it('should return collapsed bounds (NOT originalWidth/Height) for collapsed group', () => {
            const group: Group = {
                id: 'group1',
                x: 100,
                y: 100,
                width: 200,          // Collapsed width (title bar)
                height: 40,          // Collapsed height (title bar)
                originalWidth: 400,  // Original expanded width (NOT used!)
                originalHeight: 300, // Original expanded height (NOT used!)
                name: 'Test Group',
                collapsed: true
            };

            const bounds = service.getGroupBounds(group);

            // CRITICAL: Should use CURRENT bounds (200x40), NOT originalWidth/Height (400x300)
            expect(bounds).toEqual({
                x: 100,
                y: 100,
                width: 200,  // NOT 400
                height: 40   // NOT 300
            });
        });
    });

    describe('checkOverlap', () => {
        it('should detect overlap when boxes intersect', () => {
            const boundsA = { x: 100, y: 100, width: 200, height: 150 };
            const boundsB = { x: 200, y: 150, width: 200, height: 150 };

            const overlap = service.checkOverlap(boundsA, boundsB);

            expect(overlap).toBe(true);
        });

        it('should not detect overlap when boxes are separate (left)', () => {
            const boundsA = { x: 100, y: 100, width: 50, height: 50 };
            const boundsB = { x: 200, y: 100, width: 50, height: 50 };

            const overlap = service.checkOverlap(boundsA, boundsB);

            expect(overlap).toBe(false);
        });

        it('should not detect overlap when boxes are separate (above)', () => {
            const boundsA = { x: 100, y: 100, width: 50, height: 50 };
            const boundsB = { x: 100, y: 200, width: 50, height: 50 };

            const overlap = service.checkOverlap(boundsA, boundsB);

            expect(overlap).toBe(false);
        });

        it('should NOT detect overlap when boxes touch edges (edge case)', () => {
            const boundsA = { x: 100, y: 100, width: 100, height: 100 }; // Ends at x=200
            const boundsB = { x: 200, y: 100, width: 100, height: 100 }; // Starts at x=200

            const overlap = service.checkOverlap(boundsA, boundsB);

            // AABB logic: boundsA.x + boundsA.width (200) === boundsB.x (200)
            // This is edge-to-edge contact, NOT overlap (no area in common)
            // However, our implementation uses !(no overlap) which includes edge contact
            // For practical purposes (collision detection), edge contact = no meaningful overlap
            expect(overlap).toBe(false);
        });

        it('should detect overlap when one box contains another', () => {
            const boundsA = { x: 100, y: 100, width: 400, height: 300 };
            const boundsB = { x: 200, y: 150, width: 50, height: 50 };

            const overlap = service.checkOverlap(boundsA, boundsB);

            expect(overlap).toBe(true);
        });
    });

    describe('findCollidingGroups', () => {
        it('should find all colliding groups', () => {
            const bounds = { x: 100, y: 100, width: 200, height: 150 };
            const groups: Group[] = [
                { id: 'g1', x: 150, y: 120, width: 100, height: 100, name: 'G1' }, // Overlaps
                { id: 'g2', x: 500, y: 500, width: 100, height: 100, name: 'G2' }, // No overlap
                { id: 'g3', x: 200, y: 150, width: 100, height: 100, name: 'G3' }  // Overlaps
            ];

            const colliding = service.findCollidingGroups(bounds, groups);

            expect(colliding).toHaveLength(2);
            expect(colliding.map(g => g.id)).toEqual(['g1', 'g3']);
        });

        it('should exclude specified group', () => {
            const bounds = { x: 100, y: 100, width: 200, height: 150 };
            const groups: Group[] = [
                { id: 'g1', x: 150, y: 120, width: 100, height: 100, name: 'G1' }, // Overlaps
                { id: 'g2', x: 200, y: 150, width: 100, height: 100, name: 'G2' }  // Overlaps (but excluded)
            ];

            const colliding = service.findCollidingGroups(bounds, groups, 'g2');

            expect(colliding).toHaveLength(1);
            expect(colliding[0].id).toBe('g1');
        });

        it('should ignore hidden groups by default', () => {
            const bounds = { x: 100, y: 100, width: 200, height: 150 };
            const groups: Group[] = [
                { id: 'g1', x: 150, y: 120, width: 100, height: 100, name: 'G1', hidden: false }, // Overlaps (visible)
                { id: 'g2', x: 200, y: 150, width: 100, height: 100, name: 'G2', hidden: true }   // Overlaps (hidden)
            ];

            const colliding = service.findCollidingGroups(bounds, groups);

            expect(colliding).toHaveLength(1);
            expect(colliding[0].id).toBe('g1');
        });

        it('should include hidden groups when requested', () => {
            const bounds = { x: 100, y: 100, width: 200, height: 150 };
            const groups: Group[] = [
                { id: 'g1', x: 150, y: 120, width: 100, height: 100, name: 'G1', hidden: false },
                { id: 'g2', x: 200, y: 150, width: 100, height: 100, name: 'G2', hidden: true }
            ];

            const colliding = service.findCollidingGroups(bounds, groups, undefined, true);

            expect(colliding).toHaveLength(2);
        });

        it('should respect collapsed state (use current bounds, not originalWidth/Height)', () => {
            const bounds = { x: 100, y: 100, width: 250, height: 50 }; // Would overlap with expanded, NOT with collapsed
            const groups: Group[] = [
                {
                    id: 'g1',
                    x: 250,          // Right edge of bounds
                    y: 100,
                    width: 200,      // Collapsed width (title bar)
                    height: 40,      // Collapsed height (title bar)
                    originalWidth: 400,  // Expanded width (IGNORED!)
                    originalHeight: 300, // Expanded height (IGNORED!)
                    name: 'Collapsed Group',
                    collapsed: true
                }
            ];

            const colliding = service.findCollidingGroups(bounds, groups);

            // Collapsed group (200x40px) at x=250 should overlap with bounds ending at x=350
            expect(colliding).toHaveLength(1);
            expect(colliding[0].id).toBe('g1');
        });
    });

    describe('hasOverlapWithGroups', () => {
        it('should return true if any overlap detected', () => {
            const bounds = { x: 100, y: 100, width: 200, height: 150 };
            const groups: Group[] = [
                { id: 'g1', x: 500, y: 500, width: 100, height: 100, name: 'G1' }, // No overlap
                { id: 'g2', x: 150, y: 120, width: 100, height: 100, name: 'G2' }  // Overlaps
            ];

            const hasOverlap = service.hasOverlapWithGroups(bounds, groups);

            expect(hasOverlap).toBe(true);
        });

        it('should return false if no overlap', () => {
            const bounds = { x: 100, y: 100, width: 50, height: 50 };
            const groups: Group[] = [
                { id: 'g1', x: 500, y: 500, width: 100, height: 100, name: 'G1' },
                { id: 'g2', x: 600, y: 600, width: 100, height: 100, name: 'G2' }
            ];

            const hasOverlap = service.hasOverlapWithGroups(bounds, groups);

            expect(hasOverlap).toBe(false);
        });
    });

    describe('calculateOverlapArea', () => {
        it('should return 0 when no overlap', () => {
            const boundsA = { x: 100, y: 100, width: 50, height: 50 };
            const boundsB = { x: 200, y: 200, width: 50, height: 50 };

            const area = service.calculateOverlapArea(boundsA, boundsB);

            expect(area).toBe(0);
        });

        it('should calculate overlap area correctly', () => {
            const boundsA = { x: 100, y: 100, width: 100, height: 100 }; // 100x100 box
            const boundsB = { x: 150, y: 150, width: 100, height: 100 }; // 100x100 box, overlaps 50x50

            const area = service.calculateOverlapArea(boundsA, boundsB);

            expect(area).toBe(2500); // 50 * 50 = 2500 px²
        });

        it('should calculate full overlap when one contains another', () => {
            const boundsA = { x: 100, y: 100, width: 400, height: 300 };
            const boundsB = { x: 200, y: 150, width: 50, height: 50 };

            const area = service.calculateOverlapArea(boundsA, boundsB);

            expect(area).toBe(2500); // 50 * 50 = 2500 px² (boundsB fully inside)
        });
    });

    describe('getDistance', () => {
        it('should return 0 when boxes overlap', () => {
            const boundsA = { x: 100, y: 100, width: 100, height: 100 };
            const boundsB = { x: 150, y: 150, width: 100, height: 100 };

            const distance = service.getDistance(boundsA, boundsB);

            expect(distance).toBe(0);
        });

        it('should calculate horizontal distance', () => {
            const boundsA = { x: 100, y: 100, width: 50, height: 50 };
            const boundsB = { x: 200, y: 100, width: 50, height: 50 }; // 50px gap

            const distance = service.getDistance(boundsA, boundsB);

            expect(distance).toBe(50);
        });

        it('should calculate vertical distance', () => {
            const boundsA = { x: 100, y: 100, width: 50, height: 50 };
            const boundsB = { x: 100, y: 200, width: 50, height: 50 }; // 50px gap

            const distance = service.getDistance(boundsA, boundsB);

            expect(distance).toBe(50);
        });

        it('should calculate diagonal distance (Euclidean)', () => {
            const boundsA = { x: 100, y: 100, width: 50, height: 50 };
            const boundsB = { x: 200, y: 200, width: 50, height: 50 }; // 50px horizontal + 50px vertical gap

            const distance = service.getDistance(boundsA, boundsB);

            // Pythagorean: sqrt(50² + 50²) = sqrt(5000) ≈ 70.71
            expect(distance).toBeCloseTo(70.71, 2);
        });
    });
});

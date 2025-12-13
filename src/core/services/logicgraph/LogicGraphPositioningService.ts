/**
 * LogicGraphPositioningService
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_LG_POSITIONING__?: boolean;
    __TRIGGER_LG_POSITIONING__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_LG_POSITIONING__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [Group Expand / Create]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ computeCollisionFree()  │ → Start at base position
 *   └──────────┬──────────────┘        → Check initial overlap
 *          │
 *          ▼ (if overlap)
 *   ┌─────────────────────────┐
 *   │ Spiral Search           │ → Radial pattern (rings 1-15)
 *   └──────────┬──────────────┘        → 100px spacing
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Return { x, y }         │ → Collision-free position
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - Two-stage search (radial + grid)
 * - Ignores hidden groups
 * - Delegates to CollisionDetectionService
 */

import { Group } from './LogicGraphGroupService';
import { CollisionDetectionService } from './CollisionDetectionService';
import { DataflowServiceRegistry } from '../../ui/admin/dataflow-debugging/DataflowServiceRegistry';
export class LogicGraphPositioningService {
  private static instance: LogicGraphPositioningService | null = null;
  public static getInstance(): LogicGraphPositioningService {
    if (!this.instance) {
      this.instance = new LogicGraphPositioningService();
      
      // Dataflow Debug Callback
      DataflowServiceRegistry.registerTriggerCallback('lg-positioning-service', () => {
        console.log('[LGPositioningService] 🎯 TRIGGERED - Collision-free positioning service ready');
      });
    }
    return this.instance;
  }

  /**
   * Berechnet eine kollisionsfreie Position relativ zu einer Basisposition.
   * @param groups Iterable aller bestehenden Gruppen
   * @param baseX Start-X
   * @param baseY Start-Y
   * @param width Breite der neuen / expandierten Gruppe
   * @param height Höhe der neuen / expandierten Gruppe
   * @param excludeGroupId Optional: Gruppe ausschließen (z.B. sich selbst beim Expand)
   */
  public computeCollisionFreePosition(
    groups: Iterable<Group>,
    baseX: number,
    baseY: number,
    width: number,
    height: number,
    excludeGroupId?: string
  ): { x: number; y: number } {
    const initialRect = { x: baseX, y: baseY, width, height };
    
    // DEBUG (2025-11-28): Collision Detection Debugging mit vereinfachtem Log
    const groupArray = Array.from(groups);
    const otherGroups = groupArray.filter(g => g.id !== excludeGroupId);
    
    const hasInitialOverlap = this.hasOverlap(groupArray, initialRect, excludeGroupId);
    
    if (!hasInitialOverlap) {
      return { x: baseX, y: baseY }; // Direkt frei
    }

    // CRITICAL FIX (2025-11-22): Kleinerer Spacing für präzisere Platzierung
    // Problem VORHER: spacing = Math.max(560, 312) + 40 = 600px
    // → Spiral-Algorithmus sprang 600px auf einmal (zu weit bei collapsed groups!)
    // Lösung: Fixer Spacing von 100px (80 + 20 Sicherheitsabstand) für feinere Position-Suche
    const spacing = 100; // 80px Basis + 20px Sicherheitsabstand gegen Überlappung
    const maxRings = 15; // Mehr Ringe wegen kleinerem Spacing

    for (let ring = 1; ring <= maxRings; ring++) {
      const radius = spacing * ring;
      const angleStepDeg = ring < 3 ? 45 : 30;
      for (let angleDeg = 0; angleDeg < 360; angleDeg += angleStepDeg) {
        const rad = angleDeg * Math.PI / 180;
        const posX = Math.round(baseX + Math.cos(rad) * radius);
        const posY = Math.round(baseY + Math.sin(rad) * radius);
        const testRect = { x: posX, y: posY, width, height };
        if (!this.hasOverlap(groupArray, testRect, excludeGroupId)) {
          console.log('[AUTO-QA] computeCollisionFreePosition RESULT: Spiral placement', JSON.stringify({ ring, angleDeg, pos: { x: posX, y: posY } }));
          return { x: posX, y: posY };
        }
      }
    }

    const gridStep = spacing;
    for (let gx = -5; gx <= 5; gx++) {
      for (let gy = -5; gy <= 5; gy++) {
        const posX = baseX + gx * gridStep;
        const posY = baseY + gy * gridStep;
        const testRect = { x: posX, y: posY, width, height };
        if (!this.hasOverlap(groupArray, testRect, excludeGroupId)) {
          console.log('[AUTO-QA] computeCollisionFreePosition RESULT: Grid placement', JSON.stringify({ gx, gy, pos: { x: posX, y: posY } }));
          return { x: posX, y: posY };
        }
      }
    }

    let maxBottom = baseY;
    for (const g of groupArray) {
      maxBottom = Math.max(maxBottom, g.y + g.height);
    }
    console.log('[AUTO-QA] computeCollisionFreePosition RESULT: Fallback placement (below all)', JSON.stringify({ x: baseX, y: maxBottom + 120 }));
    return { x: baseX, y: maxBottom + 120 };
  }

  /**
   * Check if rect overlaps with any group
   * 
   * **DELEGATION:** Uses CollisionDetectionService for overlap detection
   * @param groups - Iterable of groups
   * @param rect - Bounding box to check
   * @param excludeGroupId - Optional group ID to exclude
   * @returns true if overlap detected
   */
  private hasOverlap(
    groups: Iterable<Group>,
    rect: { x: number; y: number; width: number; height: number },
    excludeGroupId?: string
  ): boolean {
    // DELEGATION: Use CollisionDetectionService for overlap check
    // Benefits:
    // - Respects collapsed state automatically (via getGroupBounds)
    // - Ignores hidden groups (includeHidden=false)
    // - Single source of truth for collision logic
    const collisionService = CollisionDetectionService.getInstance();
    return collisionService.hasOverlapWithGroups(rect, groups, excludeGroupId, false);
  }
}

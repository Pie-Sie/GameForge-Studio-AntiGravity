import React, { useEffect, useState } from 'react';

/**
 * useDynamicSpacer - Dynamic Spacer Height Calculator
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_HOOK_DYNAMIC_SPACER__?: boolean;
    __TRIGGER_HOOK_DYNAMIC_SPACER__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_HOOK_DYNAMIC_SPACER__ ?? false;

// Register trigger callback
import { DataflowServiceRegistry } from '../admin/dataflow-debugging/DataflowServiceRegistry';
if (typeof window !== 'undefined') {
  DataflowServiceRegistry.registerTriggerCallback('hook-dynamic-spacer', () => {
    console.log('[useDynamicSpacer] 🎯 TRIGGERED - React Hook for dynamic spacer calculation');
  });
}

/**
 * EXECUTION FLOW:
 * 
 *   [Component Mount]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ useEffect()             │ → Setup ResizeObserver + scroll listener
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ compute()               │ → Calculate spacer height from overflow
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ setHeight()             │ → Update state with calculated height
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Cleanup                 │ → Disconnect observers, remove listeners
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - ResizeObserver for target & container
 * - Scroll event handling
 * - Overflow calculation for last visible element
 */

/**
 * compute dynamic spacer height so that last elements can be scrolled into view
 * - targetRef: element that contains the content
 * - containerRef: element that scrolls (optional) - if not provided, uses document/body
 * - opts.minPx: Minimum spacer height (from Config bottomSpacing!)
 * - opts.bufferPx: Additional buffer for comfortable scrolling
 * Returns height in px (number)
 * 
 * WICHTIG: minPx sollte aus ***SpacingConfig.bottomSpacing kommen (z.B. '1rem' = 16px)
 */
export default function useDynamicSpacer(targetRef: React.RefObject<HTMLElement | null>, containerRef?: React.RefObject<HTMLElement | null>, opts?: {minPx?: number, bufferPx?: number}) {
    const [height, setHeight] = useState<number>(opts?.minPx || 150);
    
    if (DEBUG()) console.log('[useDynamicSpacer] Hook initialized with opts:', opts);

    useEffect(() => {
        const minPx = opts?.minPx ?? 150; // Fallback, sollte aus Config kommen!
        const bufferPx = opts?.bufferPx ?? 40;
        const target = targetRef?.current;
        const scrollContainer = containerRef?.current ?? (target?.parentElement as HTMLElement | null) ?? document.documentElement;
        if (!target || !scrollContainer) return;

        // compute helper using container scroll metrics to avoid positive feedback loops
        const compute = () => {
            try {
                const containerEl = scrollContainer as HTMLElement;
                // Get the deepest/last child inside targetRef that is not our spacer - use lastElementChild
                const children = Array.from(target.children) as HTMLElement[];
                const lastChild = children.reverse().find(c => c.getAttribute('data-dynamic-spacer') !== 'true') || null;
                if (!lastChild) {
                    setHeight(minPx);
                    return;
                }
                // Compute overflow using scroll metrics (stable regardless of spacer growth)
                const lastBottom = lastChild.offsetTop + lastChild.offsetHeight; // bottom relative to container content
                const visibleBottom = containerEl.scrollTop + containerEl.clientHeight; // bottom of visible area
                const overflowPx = lastBottom - visibleBottom; // how much is cut off
                if (overflowPx > 0) {
                    const needed = Math.max(minPx, Math.ceil(overflowPx + bufferPx));
                    setHeight(needed);
                } else {
                    setHeight(minPx);
                }
            } catch (err) {
                // noop
            }
        };

        // Setup ResizeObserver on target and on container
        const ResizeObserverCtor = (window as any).ResizeObserver || null;
        const roTarget = ResizeObserverCtor ? new ResizeObserverCtor(() => compute()) : null;
        const roContainer = ResizeObserverCtor ? new ResizeObserverCtor(() => compute()) : null;
        if (roTarget) roTarget.observe(target as Element);
        if (roContainer && scrollContainer && scrollContainer !== document.documentElement) roContainer.observe(scrollContainer as Element);

        // listen to window resize
        window.addEventListener('resize', compute, { passive: true });
        // listen to scroll events of container to recompute when user scrolls
        const containerEl = scrollContainer as HTMLElement;
        containerEl.addEventListener('scroll', compute, { passive: true });

        // initial compute
        compute();

        return () => {
            roTarget && roTarget.disconnect && roTarget.disconnect();
            roContainer && roContainer.disconnect && roContainer.disconnect();
            window.removeEventListener('resize', compute);
            containerEl.removeEventListener('scroll', compute);
        };
    }, [targetRef, containerRef, opts?.minPx, opts?.bufferPx]);

    return height;
}

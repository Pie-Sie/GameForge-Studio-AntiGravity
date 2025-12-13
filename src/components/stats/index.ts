/**
 * Stat Components - UI Components for Stat System
 * 
 * Export all stat display components for use in the application.
 * 
 * Components:
 * - StatBar: Visual horizontal bar (health/mana bars)
 * - StatLabel: Simple text display
 * - StatTooltip: Hover tooltip with details
 * - StatInspector: Complete stat panel
 * - StatComponentsTest: Manual browser test page
 * 
 * @see Task 279-282
 */

export { StatBar } from './StatBar';
export { StatLabel } from './StatLabel';
export { StatTooltip } from './StatTooltip';
export { StatInspector } from './StatInspector';
export { StatComponentsTest } from './StatComponentsTest';

export type { StatBarProps } from './StatBar';
export type { StatLabelProps } from './StatLabel';
export type { StatTooltipProps } from './StatTooltip';
export type { StatInspectorProps } from './StatInspector';

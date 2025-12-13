/**
 * PHASE 2-3-9: Component Barrel Export (2025-11-29)
 * 
 * Central export point for LayersPanel components.
 * Required for clean module resolution in Vite.
 */

// Phase 2: Context Menu
export { LayerContextMenu } from './LayerContextMenu';
export type { LayerContextMenuProps } from './LayerContextMenu';

// Phase 3: Badge Components
export { LayerStatusBadge } from './LayerStatusBadge';
export type { LayerStatusBadgeProps } from './LayerStatusBadge';
export { GroupStatusBadge } from './GroupStatusBadge';
export type { GroupStatusBadgeProps } from './GroupStatusBadge';

// Phase 4: Section Components
export { SectionErrorBoundary } from './SectionErrorBoundary';
export type { SectionErrorBoundaryProps } from './SectionErrorBoundary';
export { UnloadedGroupsSection } from './UnloadedGroupsSection';
export type { UnloadedGroupsSectionProps } from './UnloadedGroupsSection';
export { UngroupedNodesSection } from './UngroupedNodesSection';
export type { UngroupedNodesSectionProps } from './UngroupedNodesSection';

// Phase 9: Group Rendering Component
export { LayerGroupSection } from './LayerGroupSection';
export type { LayerGroupSectionProps } from './LayerGroupSection';

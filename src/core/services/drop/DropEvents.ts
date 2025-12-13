/**
 * DropEvents.ts
 * Event catalog for the Drop System (Phase 2.1)
 * Provides typed payloads and helper publishers for EventBus usage.
 */

import { EventBus } from '../../ecs/EventBus';
import { DropResult, DropTableDocument } from '../../types/drop.types';

export const DROP_ROLL_REQUESTED = 'drop:roll-requested';
export const DROP_ROLL_COMPLETED = 'drop:roll-completed';

export type DropEventSource = 'service' | 'node' | 'ui';

export interface DropRollRequestedPayload {
  requestId: string;
  tableId: string;
  source: DropEventSource;
  triggerType?: DropTableDocument['triggerType'];
  context?: Record<string, unknown>;
  timestamp: number;
}

export interface DropRollCompletedPayload {
  requestId: string;
  tableId: string;
  success: boolean;
  result?: DropResult;
  error?: string;
  timestamp: number;
}

const eventBus = EventBus.getInstance();

export const publishDropRollRequested = (payload: DropRollRequestedPayload): void => {
  eventBus.publish(DROP_ROLL_REQUESTED, payload);
};

export const publishDropRollCompleted = (payload: DropRollCompletedPayload): void => {
  eventBus.publish(DROP_ROLL_COMPLETED, payload);
};

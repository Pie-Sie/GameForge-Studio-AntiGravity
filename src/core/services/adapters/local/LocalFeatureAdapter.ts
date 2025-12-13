/**
 * LocalFeatureAdapter.ts
 * In-memory storage adapter for Features (development/testing)
 * 
 * EXECUTION FLOW:
 * 
 *   [Adapter Init]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ constructor()           │ → DEBUG: "[LocalFeatureAdapter] Initialized"
 *   └──────────┬──────────────┘
 *              │
 *              ▼
 *   ┌─────────────────────────┐
 *   │ addFeature(input)       │ → DEBUG: "[LocalFeatureAdapter] Added feature: {id}"
 *   └──────────┬──────────────┘
 *              │
 *              ▼
 *   ┌─────────────────────────┐
 *   │ updateStatus(id, status)│ → DEBUG: "[LocalFeatureAdapter] Status updated: {id} → {status}"
 *   └─────────────────────────┘
 * 
 * Purpose:
 * - Local in-memory storage for development and testing
 * - Implements IFeatureAdapter interface
 * - Debug integration via DataflowServiceRegistry
 */

import { DataflowServiceRegistry } from '../../../ui/admin/dataflow-debugging/DataflowServiceRegistry';
import type { 
    Feature, 
    FeatureStatus, 
    CreateFeatureInput, 
    UpdateFeatureInput, 
    IFeatureAdapter 
} from '../types';

// ==========================================
// DEBUG & TRIGGER FLAGS
// ==========================================
declare global {
  interface Window {
    __DEBUG_LOCAL_FEATURE_ADAPTER__?: boolean;
    __TRIGGER_LOCAL_FEATURE_ADAPTER__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_LOCAL_FEATURE_ADAPTER__ ?? false;

// ==========================================
// MODULE-LEVEL DEBUG REGISTRATION
// Diese Callbacks werden beim Import registriert!
// ==========================================
let _debugInstance: LocalFeatureAdapter | null = null;

DataflowServiceRegistry.registerTriggerCallback('local-feature-adapter', () => {
    console.log('[LocalFeatureAdapter] 🎯 TRIGGERED - Module State:', {
        timestamp: new Date().toISOString(),
        moduleLoaded: true,
        debugInstanceExists: _debugInstance !== null,
        totalFeatures: _debugInstance?.getFeatureCount() ?? 0,
        statusBreakdown: _debugInstance?.getPublicStatusBreakdown() ?? 'N/A'
    });
});

DataflowServiceRegistry.registerExampleCallback('local-feature-adapter', async () => {
    console.log('[LocalFeatureAdapter] 🧪 EXAMPLE FLOW - Create Mock Feature Flow');
    
    // Create debug instance if not exists
    if (!_debugInstance) {
        _debugInstance = new LocalFeatureAdapter();
        console.log('[LocalFeatureAdapter] 🧪 Created debug instance');
    }
    
    // Step 1: Create a new feature
    const mockFeature = await _debugInstance.addFeature({
        title: '__TEST__ Mock Feature for Debug',
        description: 'This feature was created by the Example Flow callback',
        priority: 'MEDIUM',
        tags: ['test', 'debug', 'example-flow']
    });
    console.log('[LocalFeatureAdapter] 🧪 Step 1: Created feature:', mockFeature.id);
    
    // Step 2: Wait 500ms
    await new Promise(resolve => setTimeout(resolve, 500));
    console.log('[LocalFeatureAdapter] 🧪 Step 2: Waited 500ms');
    
    // Step 3: Update status to IN_REVIEW
    const updatedFeature = await _debugInstance.updateStatus(mockFeature.id, 'IN_REVIEW');
    console.log('[LocalFeatureAdapter] 🧪 Step 3: Updated status to IN_REVIEW:', {
        id: updatedFeature.id,
        oldStatus: 'DRAFT',
        newStatus: updatedFeature.status
    });
    
    // Step 4: Cleanup - delete test feature
    await _debugInstance.deleteFeature(mockFeature.id);
    console.log('[LocalFeatureAdapter] 🧪 Step 4: CLEANUP - Deleted test feature');
    
    console.log('[LocalFeatureAdapter] ✅ EXAMPLE FLOW COMPLETE');
});

/**
 * LocalFeatureAdapter - In-memory feature storage
 * 
 * @example
 * ```typescript
 * const adapter = new LocalFeatureAdapter();
 * const feature = await adapter.addFeature({
 *   title: 'New Feature',
 *   description: 'Feature description',
 *   priority: 'HIGH'
 * });
 * ```
 */
export class LocalFeatureAdapter implements IFeatureAdapter {
    private data: Map<string, Feature> = new Map();
    private idCounter: number = 1;

    constructor() {
        if (DEBUG()) console.log('[LocalFeatureAdapter] Initialized with empty data store');
        
        // Store reference for debug triggers
        _debugInstance = this;
    }
    
    /**
     * Get feature count (for debug triggers)
     */
    public getFeatureCount(): number {
        return this.data.size;
    }
    
    /**
     * Get status breakdown (public for debug triggers)
     */
    public getPublicStatusBreakdown(): Record<FeatureStatus, number> {
        return this.getStatusBreakdown();
    }

    /**
     * Get breakdown of features by status (internal helper)
     */
    private getStatusBreakdown(): Record<FeatureStatus, number> {
        const breakdown: Record<FeatureStatus, number> = {
            'DRAFT': 0,
            'IN_PROGRESS': 0,
            'IN_REVIEW': 0,
            'APPROVED': 0,
            'REJECTED': 0,
            'DEPLOYED': 0
        };
        
        for (const feature of this.data.values()) {
            breakdown[feature.status]++;
        }
        
        return breakdown;
    }

    /**
     * Generate unique ID
     */
    private generateId(): string {
        return `feature-${this.idCounter++}`;
    }

    // ==========================================
    // CRUD OPERATIONS
    // ==========================================

    async addFeature(input: CreateFeatureInput): Promise<Feature> {
        const id = this.generateId();
        const now = new Date();
        
        const feature: Feature = {
            id,
            title: input.title,
            description: input.description,
            status: 'DRAFT',
            priority: input.priority ?? 'MEDIUM',
            assignee: input.assignee,
            tags: input.tags ?? [],
            createdAt: now,
            updatedAt: now,
            relatedTickets: []
        };
        
        this.data.set(id, feature);
        
        if (DEBUG()) console.log('[LocalFeatureAdapter] Added feature:', id, feature.title);
        
        return feature;
    }

    async getFeature(id: string): Promise<Feature | null> {
        const feature = this.data.get(id) ?? null;
        
        if (DEBUG()) console.log('[LocalFeatureAdapter] Get feature:', id, feature ? 'found' : 'not found');
        
        return feature;
    }

    async getAllFeatures(): Promise<Feature[]> {
        const features = Array.from(this.data.values());
        
        if (DEBUG()) console.log('[LocalFeatureAdapter] Get all features:', features.length);
        
        return features;
    }

    async updateFeature(id: string, input: UpdateFeatureInput): Promise<Feature> {
        const feature = this.data.get(id);
        
        if (!feature) {
            throw new Error(`Feature not found: ${id}`);
        }
        
        const updated: Feature = {
            ...feature,
            ...input,
            updatedAt: new Date()
        };
        
        this.data.set(id, updated);
        
        if (DEBUG()) console.log('[LocalFeatureAdapter] Updated feature:', id);
        
        return updated;
    }

    async deleteFeature(id: string): Promise<boolean> {
        const deleted = this.data.delete(id);
        
        if (DEBUG()) console.log('[LocalFeatureAdapter] Delete feature:', id, deleted ? 'success' : 'not found');
        
        return deleted;
    }

    // ==========================================
    // QUERY OPERATIONS
    // ==========================================

    async getFeaturesByStatus(status: FeatureStatus): Promise<Feature[]> {
        const features = Array.from(this.data.values()).filter(f => f.status === status);
        
        if (DEBUG()) console.log('[LocalFeatureAdapter] Get by status:', status, features.length);
        
        return features;
    }

    async getFeaturesByAssignee(assignee: string): Promise<Feature[]> {
        const features = Array.from(this.data.values()).filter(f => f.assignee === assignee);
        
        if (DEBUG()) console.log('[LocalFeatureAdapter] Get by assignee:', assignee, features.length);
        
        return features;
    }

    // ==========================================
    // LIFECYCLE OPERATIONS
    // ==========================================

    async updateStatus(id: string, status: FeatureStatus): Promise<Feature> {
        const feature = this.data.get(id);
        
        if (!feature) {
            throw new Error(`Feature not found: ${id}`);
        }
        
        const oldStatus = feature.status;
        const updated: Feature = {
            ...feature,
            status,
            updatedAt: new Date()
        };
        
        this.data.set(id, updated);
        
        if (DEBUG()) console.log('[LocalFeatureAdapter] Status updated:', id, oldStatus, '→', status);
        
        return updated;
    }
}

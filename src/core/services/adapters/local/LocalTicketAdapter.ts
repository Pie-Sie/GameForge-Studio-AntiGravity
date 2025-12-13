/**
 * LocalTicketAdapter.ts
 * In-memory storage adapter for Tickets (development/testing)
 * 
 * EXECUTION FLOW:
 * 
 *   [Adapter Init]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ constructor()           │ → DEBUG: "[LocalTicketAdapter] Initialized"
 *   └──────────┬──────────────┘
 *              │
 *              ▼
 *   ┌─────────────────────────┐
 *   │ addTicket(input)        │ → DEBUG: "[LocalTicketAdapter] Added ticket: {id}"
 *   └──────────┬──────────────┘
 *              │
 *              ▼
 *   ┌─────────────────────────┐
 *   │ escalateTicket(id, why) │ → DEBUG: "[LocalTicketAdapter] Escalated: {id}"
 *   └─────────────────────────┘
 * 
 * Purpose:
 * - Local in-memory storage for development and testing
 * - Implements ITicketAdapter interface
 * - Debug integration via DataflowServiceRegistry
 */

import { DataflowServiceRegistry } from '../../../ui/admin/dataflow-debugging/DataflowServiceRegistry';
import type { 
    Ticket, 
    TicketStatus, 
    CreateTicketInput, 
    UpdateTicketInput, 
    ITicketAdapter 
} from '../types';

// ==========================================
// DEBUG & TRIGGER FLAGS
// ==========================================
declare global {
  interface Window {
    __DEBUG_LOCAL_TICKET_ADAPTER__?: boolean;
    __TRIGGER_LOCAL_TICKET_ADAPTER__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_LOCAL_TICKET_ADAPTER__ ?? false;

// ==========================================
// MODULE-LEVEL DEBUG REGISTRATION
// Diese Callbacks werden beim Import registriert!
// ==========================================
let _debugInstance: LocalTicketAdapter | null = null;

DataflowServiceRegistry.registerTriggerCallback('local-ticket-adapter', () => {
    console.log('[LocalTicketAdapter] 🎯 TRIGGERED - Module State:', {
        timestamp: new Date().toISOString(),
        moduleLoaded: true,
        debugInstanceExists: _debugInstance !== null,
        totalTickets: _debugInstance?.getTicketCount() ?? 0,
        statusBreakdown: _debugInstance?.getPublicStatusBreakdown() ?? 'N/A',
        typeBreakdown: _debugInstance?.getPublicTypeBreakdown() ?? 'N/A'
    });
});

DataflowServiceRegistry.registerExampleCallback('local-ticket-adapter', async () => {
    console.log('[LocalTicketAdapter] 🧪 EXAMPLE FLOW - Escalation Flow');
    
    // Create debug instance if not exists
    if (!_debugInstance) {
        _debugInstance = new LocalTicketAdapter();
        console.log('[LocalTicketAdapter] 🧪 Created debug instance');
    }
    
    // Step 1: Create a new ticket
    const mockTicket = await _debugInstance.addTicket({
        title: '__TEST__ Critical Bug for Escalation Test',
        description: 'This ticket was created by the Example Flow callback to test escalation',
        type: 'BUG',
        priority: 'P1',
        reporter: 'debug-system',
        labels: ['test', 'debug', 'example-flow']
    });
    console.log('[LocalTicketAdapter] 🧪 Step 1: Created ticket:', mockTicket.id, {
        title: mockTicket.title,
        status: mockTicket.status,
        priority: mockTicket.priority
    });
    
    // Step 2: Wait 300ms
    await new Promise(resolve => setTimeout(resolve, 300));
    console.log('[LocalTicketAdapter] 🧪 Step 2: Waited 300ms');
    
    // Step 3: Escalate the ticket
    const escalatedTicket = await _debugInstance.escalateTicket(
        mockTicket.id, 
        'Critical production issue - needs immediate attention'
    );
    console.log('[LocalTicketAdapter] 🧪 Step 3: Escalated ticket:', {
        id: escalatedTicket.id,
        newStatus: escalatedTicket.status,
        escalatedAt: escalatedTicket.escalatedAt,
        escalationReason: escalatedTicket.escalationReason
    });
    
    // Step 4: Cleanup - delete test ticket
    await _debugInstance.deleteTicket(mockTicket.id);
    console.log('[LocalTicketAdapter] 🧪 Step 4: CLEANUP - Deleted test ticket');
    
    console.log('[LocalTicketAdapter] ✅ EXAMPLE FLOW COMPLETE');
});

/**
 * LocalTicketAdapter - In-memory ticket storage
 * 
 * @example
 * ```typescript
 * const adapter = new LocalTicketAdapter();
 * const ticket = await adapter.addTicket({
 *   title: 'Bug Report',
 *   description: 'Something is broken',
 *   type: 'BUG',
 *   reporter: 'user-123'
 * });
 * ```
 */
export class LocalTicketAdapter implements ITicketAdapter {
    private data: Map<string, Ticket> = new Map();
    private idCounter: number = 1;

    constructor() {
        if (DEBUG()) console.log('[LocalTicketAdapter] Initialized with empty data store');
        
        // Store reference for debug triggers
        _debugInstance = this;
    }
    
    /**
     * Get ticket count (for debug triggers)
     */
    public getTicketCount(): number {
        return this.data.size;
    }
    
    /**
     * Get status breakdown (public for debug triggers)
     */
    public getPublicStatusBreakdown(): Record<TicketStatus, number> {
        return this.getStatusBreakdown();
    }
    
    /**
     * Get type breakdown (public for debug triggers)
     */
    public getPublicTypeBreakdown(): Record<string, number> {
        return this.getTypeBreakdown();
    }

    /**
     * Get breakdown of tickets by status (internal helper)
     */
    private getStatusBreakdown(): Record<TicketStatus, number> {
        const breakdown: Record<TicketStatus, number> = {
            'OPEN': 0,
            'IN_PROGRESS': 0,
            'BLOCKED': 0,
            'RESOLVED': 0,
            'CLOSED': 0,
            'ESCALATED': 0
        };
        
        for (const ticket of this.data.values()) {
            breakdown[ticket.status]++;
        }
        
        return breakdown;
    }

    /**
     * Get breakdown of tickets by type (internal helper)
     */
    private getTypeBreakdown(): Record<string, number> {
        const breakdown: Record<string, number> = {
            'BUG': 0,
            'TASK': 0,
            'IMPROVEMENT': 0,
            'SUPPORT': 0
        };
        
        for (const ticket of this.data.values()) {
            breakdown[ticket.type]++;
        }
        
        return breakdown;
    }

    /**
     * Generate unique ID
     */
    private generateId(): string {
        return `ticket-${this.idCounter++}`;
    }

    // ==========================================
    // CRUD OPERATIONS
    // ==========================================

    async addTicket(input: CreateTicketInput): Promise<Ticket> {
        const id = this.generateId();
        const now = new Date();
        
        const ticket: Ticket = {
            id,
            title: input.title,
            description: input.description,
            type: input.type,
            status: 'OPEN',
            priority: input.priority ?? 'P2',
            assignee: input.assignee,
            reporter: input.reporter,
            labels: input.labels ?? [],
            createdAt: now,
            updatedAt: now,
            featureId: input.featureId
        };
        
        this.data.set(id, ticket);
        
        if (DEBUG()) console.log('[LocalTicketAdapter] Added ticket:', id, ticket.title);
        
        return ticket;
    }

    async getTicket(id: string): Promise<Ticket | null> {
        const ticket = this.data.get(id) ?? null;
        
        if (DEBUG()) console.log('[LocalTicketAdapter] Get ticket:', id, ticket ? 'found' : 'not found');
        
        return ticket;
    }

    async getAllTickets(): Promise<Ticket[]> {
        const tickets = Array.from(this.data.values());
        
        if (DEBUG()) console.log('[LocalTicketAdapter] Get all tickets:', tickets.length);
        
        return tickets;
    }

    async updateTicket(id: string, input: UpdateTicketInput): Promise<Ticket> {
        const ticket = this.data.get(id);
        
        if (!ticket) {
            throw new Error(`Ticket not found: ${id}`);
        }
        
        const updated: Ticket = {
            ...ticket,
            ...input,
            updatedAt: new Date()
        };
        
        this.data.set(id, updated);
        
        if (DEBUG()) console.log('[LocalTicketAdapter] Updated ticket:', id);
        
        return updated;
    }

    async deleteTicket(id: string): Promise<boolean> {
        const deleted = this.data.delete(id);
        
        if (DEBUG()) console.log('[LocalTicketAdapter] Delete ticket:', id, deleted ? 'success' : 'not found');
        
        return deleted;
    }

    // ==========================================
    // QUERY OPERATIONS
    // ==========================================

    async getTicketsByStatus(status: TicketStatus): Promise<Ticket[]> {
        const tickets = Array.from(this.data.values()).filter(t => t.status === status);
        
        if (DEBUG()) console.log('[LocalTicketAdapter] Get by status:', status, tickets.length);
        
        return tickets;
    }

    async getTicketsByFeature(featureId: string): Promise<Ticket[]> {
        const tickets = Array.from(this.data.values()).filter(t => t.featureId === featureId);
        
        if (DEBUG()) console.log('[LocalTicketAdapter] Get by feature:', featureId, tickets.length);
        
        return tickets;
    }

    async getTicketsByAssignee(assignee: string): Promise<Ticket[]> {
        const tickets = Array.from(this.data.values()).filter(t => t.assignee === assignee);
        
        if (DEBUG()) console.log('[LocalTicketAdapter] Get by assignee:', assignee, tickets.length);
        
        return tickets;
    }

    // ==========================================
    // LIFECYCLE OPERATIONS
    // ==========================================

    async escalateTicket(id: string, reason: string): Promise<Ticket> {
        const ticket = this.data.get(id);
        
        if (!ticket) {
            throw new Error(`Ticket not found: ${id}`);
        }
        
        const now = new Date();
        const updated: Ticket = {
            ...ticket,
            status: 'ESCALATED',
            escalatedAt: now,
            escalationReason: reason,
            updatedAt: now
        };
        
        this.data.set(id, updated);
        
        if (DEBUG()) console.log('[LocalTicketAdapter] Escalated ticket:', id, reason);
        
        return updated;
    }

    async resolveTicket(id: string): Promise<Ticket> {
        const ticket = this.data.get(id);
        
        if (!ticket) {
            throw new Error(`Ticket not found: ${id}`);
        }
        
        const updated: Ticket = {
            ...ticket,
            status: 'RESOLVED',
            updatedAt: new Date()
        };
        
        this.data.set(id, updated);
        
        if (DEBUG()) console.log('[LocalTicketAdapter] Resolved ticket:', id);
        
        return updated;
    }

    async closeTicket(id: string): Promise<Ticket> {
        const ticket = this.data.get(id);
        
        if (!ticket) {
            throw new Error(`Ticket not found: ${id}`);
        }
        
        const updated: Ticket = {
            ...ticket,
            status: 'CLOSED',
            updatedAt: new Date()
        };
        
        this.data.set(id, updated);
        
        if (DEBUG()) console.log('[LocalTicketAdapter] Closed ticket:', id);
        
        return updated;
    }
}

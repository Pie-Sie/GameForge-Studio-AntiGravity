/**
 * Adapter Interfaces
 * Defines contracts for Feature and Ticket adapters
 * 
 * These adapters provide an abstraction layer for different storage backends:
 * - LocalAdapter: In-memory storage for development/testing
 * - AppwriteAdapter: Production storage using Appwrite (future)
 */

// ==========================================
// FEATURE TYPES
// ==========================================

export type FeatureStatus = 
    | 'DRAFT' 
    | 'IN_PROGRESS' 
    | 'IN_REVIEW' 
    | 'APPROVED' 
    | 'REJECTED' 
    | 'DEPLOYED';

export type FeaturePriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface Feature {
    id: string;
    title: string;
    description: string;
    status: FeatureStatus;
    priority: FeaturePriority;
    assignee?: string;
    tags: string[];
    createdAt: Date;
    updatedAt: Date;
    relatedTickets: string[];
}

export interface CreateFeatureInput {
    title: string;
    description: string;
    priority?: FeaturePriority;
    assignee?: string;
    tags?: string[];
}

export interface UpdateFeatureInput {
    title?: string;
    description?: string;
    status?: FeatureStatus;
    priority?: FeaturePriority;
    assignee?: string;
    tags?: string[];
}

// ==========================================
// TICKET TYPES
// ==========================================

export type TicketStatus = 
    | 'OPEN' 
    | 'IN_PROGRESS' 
    | 'BLOCKED' 
    | 'RESOLVED' 
    | 'CLOSED' 
    | 'ESCALATED';

export type TicketPriority = 'P0' | 'P1' | 'P2' | 'P3' | 'P4';

export type TicketType = 'BUG' | 'TASK' | 'IMPROVEMENT' | 'SUPPORT';

export interface Ticket {
    id: string;
    title: string;
    description: string;
    type: TicketType;
    status: TicketStatus;
    priority: TicketPriority;
    assignee?: string;
    reporter: string;
    labels: string[];
    createdAt: Date;
    updatedAt: Date;
    escalatedAt?: Date;
    escalationReason?: string;
    featureId?: string;
}

export interface CreateTicketInput {
    title: string;
    description: string;
    type: TicketType;
    priority?: TicketPriority;
    assignee?: string;
    reporter: string;
    labels?: string[];
    featureId?: string;
}

export interface UpdateTicketInput {
    title?: string;
    description?: string;
    type?: TicketType;
    status?: TicketStatus;
    priority?: TicketPriority;
    assignee?: string;
    labels?: string[];
}

// ==========================================
// ADAPTER INTERFACES
// ==========================================

export interface IFeatureAdapter {
    // CRUD Operations
    addFeature(input: CreateFeatureInput): Promise<Feature>;
    getFeature(id: string): Promise<Feature | null>;
    getAllFeatures(): Promise<Feature[]>;
    updateFeature(id: string, input: UpdateFeatureInput): Promise<Feature>;
    deleteFeature(id: string): Promise<boolean>;
    
    // Query Operations
    getFeaturesByStatus(status: FeatureStatus): Promise<Feature[]>;
    getFeaturesByAssignee(assignee: string): Promise<Feature[]>;
    
    // Lifecycle Operations
    updateStatus(id: string, status: FeatureStatus): Promise<Feature>;
}

export interface ITicketAdapter {
    // CRUD Operations
    addTicket(input: CreateTicketInput): Promise<Ticket>;
    getTicket(id: string): Promise<Ticket | null>;
    getAllTickets(): Promise<Ticket[]>;
    updateTicket(id: string, input: UpdateTicketInput): Promise<Ticket>;
    deleteTicket(id: string): Promise<boolean>;
    
    // Query Operations
    getTicketsByStatus(status: TicketStatus): Promise<Ticket[]>;
    getTicketsByFeature(featureId: string): Promise<Ticket[]>;
    getTicketsByAssignee(assignee: string): Promise<Ticket[]>;
    
    // Lifecycle Operations
    escalateTicket(id: string, reason: string): Promise<Ticket>;
    resolveTicket(id: string): Promise<Ticket>;
    closeTicket(id: string): Promise<Ticket>;
}

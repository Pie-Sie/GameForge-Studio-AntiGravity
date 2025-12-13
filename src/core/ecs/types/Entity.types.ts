/**
 * Entity Base Interface
 */
export interface Entity {
    $id: string;
    $collectionId: string;
    $databaseId: string;
    $createdAt: string;
    $updatedAt: string;
    $permissions: string[];
    
    // Core Fields
    templateId: string;
    name: string;
    description?: string;
    icon?: string;
    
    // Lifecycle
    status: 'draft' | 'active' | 'archived' | 'deleted';
    
    // Ownership
    ownerId: string;
    ownerType: 'user' | 'project' | 'system';
    
    // Relations
    parentId?: string;
    children?: string[]; // Array of child entity IDs
    
    // Properties (dynamic from template)
    properties: Record<string, any>;
    
    // Stats (dynamic from template)
    stats: Record<string, number>;
    
    // Metadata
    tags?: string[];
    metadata?: Record<string, any>;
}

/**
 * Entity Creation Input
 */
export interface CreateEntityInput {
    templateId: string;
    name: string;
    description?: string;
    ownerId: string;
    ownerType: 'user' | 'project' | 'system';
    parentId?: string;
    properties?: Record<string, any>;
    stats?: Record<string, number>;
    tags?: string[];
}

/**
 * Entity Update Input
 */
export interface UpdateEntityInput {
    name?: string;
    description?: string;
    icon?: string;
    status?: 'draft' | 'active' | 'archived' | 'deleted';
    parentId?: string | undefined;  // Added for RelationManager
    children?: string[];             // Added for RelationManager
    properties?: Record<string, any>;
    stats?: Record<string, number>;
    tags?: string[];
    metadata?: Record<string, any>;
}

/**
 * Entity Query Options
 */
export interface EntityQueryOptions {
    templateId?: string;
    ownerId?: string;
    status?: 'draft' | 'active' | 'archived' | 'deleted';
    tags?: string[];
    parentId?: string;
    limit?: number;
    offset?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
}

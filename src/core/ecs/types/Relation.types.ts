/**
 * Entity Relations Types
 * 
 * Defines parent-child relations, references, and cascade delete strategies
 * 
 * @module Relation.types
 */

/**
 * Entity Relation - Link between two entities
 * 
 * @example Parent-Child Relation
 * ```typescript
 * {
 *   sourceId: 'ent_parent',
 *   targetId: 'ent_child',
 *   type: 'parent-child',
 *   cascadeDelete: 'cascade'
 * }
 * ```
 */
export interface EntityRelation {
    /** Source entity ID (parent or referencer) */
    sourceId: string;
    
    /** Target entity ID (child or referenced) */
    targetId: string;
    
    /** Relation type */
    type: 'parent-child' | 'reference';
    
    /** Cascade delete strategy */
    cascadeDelete: 'cascade' | 'restrict' | 'set-null';
    
    /** Creation timestamp */
    $createdAt?: string;
}

/**
 * Relation Type
 */
export type RelationType = 'parent-child' | 'reference';

/**
 * Cascade Delete Rule
 * 
 * - **cascade**: Delete children when parent is deleted
 * - **restrict**: Prevent deletion if children exist
 * - **set-null**: Remove parent reference from children
 */
export type CascadeDeleteRule = 'cascade' | 'restrict' | 'set-null';

/**
 * Set Parent Input
 */
export interface SetParentInput {
    /** Child entity ID */
    childId: string;
    
    /** Parent entity ID */
    parentId: string;
    
    /** Cascade delete rule (default: 'restrict') */
    cascadeDelete?: CascadeDeleteRule;
}

/**
 * Add Reference Input
 */
export interface AddReferenceInput {
    /** Source entity ID */
    sourceId: string;
    
    /** Target entity ID */
    targetId: string;
    
    /** Cascade delete rule (default: 'set-null') */
    cascadeDelete?: CascadeDeleteRule;
}

/**
 * Remove Reference Input
 */
export interface RemoveReferenceInput {
    /** Source entity ID */
    sourceId: string;
    
    /** Target entity ID */
    targetId: string;
}

/**
 * Relation Query Options
 */
export interface RelationQueryOptions {
    /** Filter by source entity */
    sourceId?: string;
    
    /** Filter by target entity */
    targetId?: string;
    
    /** Filter by relation type */
    type?: RelationType;
    
    /** Pagination limit */
    limit?: number;
    
    /** Pagination offset */
    offset?: number;
}

/**
 * Cascade Delete Result
 */
export interface CascadeDeleteResult {
    /** Deleted entity IDs */
    deletedIds: string[];
    
    /** Updated entity IDs (set-null) */
    updatedIds: string[];
    
    /** Total affected entities */
    totalAffected: number;
}

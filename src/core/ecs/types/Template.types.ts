/**
 * Entity Template System Types
 * 
 * Templates define blueprints for entities (Characters, Items, Quests, etc.)
 * SuperAdmins create templates, Users create entities from templates
 * 
 * @module Template.types
 */

/**
 * Entity Template - Blueprint for creating entities
 * 
 * @example Character Template
 * ```typescript
 * {
 *   $id: 'tpl_character_warrior',
 *   name: 'Warrior',
 *   description: 'Strong melee fighter',
 *   category: 'character',
 *   icon: '⚔️',
 *   propertySchema: [
 *     {
 *       key: 'class',
 *       label: 'Class',
 *       type: 'string',
 *       required: true,
 *       validation: { enum: ['warrior', 'mage', 'rogue'] }
 *     }
 *   ],
 *   defaultProperties: { class: 'warrior' },
 *   statSchema: [
 *     { key: 'hp', label: 'Health', min: 0, max: 1000, defaultValue: 100, category: 'primary' }
 *   ],
 *   defaultStats: { hp: 100 },
 *   version: '1.0.0',
 *   author: 'user_123',
 *   tags: ['combat', 'melee']
 * }
 * ```
 */
export interface EntityTemplate {
    /** Unique template ID */
    $id: string;
    
    /** Appwrite collection ID (auto-generated) */
    $collectionId?: string;
    
    /** Appwrite database ID (auto-generated) */
    $databaseId?: string;
    
    /** Appwrite permissions (auto-generated) */
    $permissions?: string[];
    
    /** Template name (displayed in UI) */
    name: string;
    
    /** Detailed description */
    description: string;
    
    /** Template category */
    category: 'character' | 'item' | 'quest' | 'location' | 'custom';
    
    /** Icon emoji or URL */
    icon: string;
    
    // Property Schema
    /** Schema for entity properties */
    propertySchema: PropertyDefinition[];
    
    /** Default property values */
    defaultProperties: Record<string, any>;
    
    // Stat Schema
    /** Schema for entity stats */
    statSchema: StatDefinition[];
    
    /** Default stat values */
    defaultStats: Record<string, number>;
    
    // Inheritance
    /** Parent template ID (for inheritance) */
    extendsTemplateId?: string;
    
    // Metadata
    /** Template version (semver) */
    version: string;
    
    /** Author user ID */
    author: string;
    
    /** Search tags */
    tags: string[];
    
    /** Creation timestamp */
    $createdAt?: string;
    
    /** Last update timestamp */
    $updatedAt?: string;
}

/**
 * Property Definition - Schema for entity property
 */
export interface PropertyDefinition {
    /** Unique property key */
    key: string;
    
    /** Display label */
    label: string;
    
    /** Data type */
    type: 'string' | 'number' | 'boolean' | 'array' | 'object';
    
    /** Is property required? */
    required: boolean;
    
    /** Default value */
    defaultValue?: any;
    
    /** Validation rules */
    validation?: {
        /** Min value/length */
        min?: number;
        
        /** Max value/length */
        max?: number;
        
        /** Regex pattern (string only) */
        pattern?: string;
        
        /** Allowed values */
        enum?: any[];
    };
}

/**
 * Stat Definition - Schema for entity stat
 */
export interface StatDefinition {
    /** Unique stat key */
    key: string;
    
    /** Display label */
    label: string;
    
    /** Minimum value */
    min: number;
    
    /** Maximum value */
    max: number;
    
    /** Default value */
    defaultValue: number;
    
    /** Stat category */
    category: 'primary' | 'secondary' | 'derived';
}

/**
 * Create Template Input
 */
export interface CreateTemplateInput {
    /** Template name */
    name: string;
    
    /** Description */
    description: string;
    
    /** Category */
    category: 'character' | 'item' | 'quest' | 'location' | 'custom';
    
    /** Icon */
    icon: string;
    
    /** Property schema */
    propertySchema: PropertyDefinition[];
    
    /** Default properties */
    defaultProperties: Record<string, any>;
    
    /** Stat schema */
    statSchema: StatDefinition[];
    
    /** Default stats */
    defaultStats: Record<string, number>;
    
    /** Parent template ID (optional) */
    extendsTemplateId?: string;
    
    /** Version */
    version: string;
    
    /** Author user ID */
    author: string;
    
    /** Tags */
    tags: string[];
}

/**
 * Update Template Input
 */
export interface UpdateTemplateInput {
    /** Template name */
    name?: string;
    
    /** Description */
    description?: string;
    
    /** Icon */
    icon?: string;
    
    /** Property schema */
    propertySchema?: PropertyDefinition[];
    
    /** Default properties */
    defaultProperties?: Record<string, any>;
    
    /** Stat schema */
    statSchema?: StatDefinition[];
    
    /** Default stats */
    defaultStats?: Record<string, number>;
    
    /** Version */
    version?: string;
    
    /** Tags */
    tags?: string[];
}

/**
 * Template Query Options
 */
export interface TemplateQueryOptions {
    /** Filter by category */
    category?: 'character' | 'item' | 'quest' | 'location' | 'custom';
    
    /** Filter by author */
    author?: string;
    
    /** Filter by tag */
    tags?: string[];
    
    /** Search in name/description */
    search?: string;
    
    /** Pagination limit */
    limit?: number;
    
    /** Pagination offset */
    offset?: number;
}

/**
 * Validation Result
 */
export interface ValidationResult {
    /** Is entity valid? */
    valid: boolean;
    
    /** Validation errors */
    errors: ValidationError[];
}

/**
 * Validation Error
 */
export interface ValidationError {
    /** Field path (e.g., 'properties.class', 'stats.hp') */
    field: string;
    
    /** Error message */
    message: string;
    
    /** Error code */
    code: 'required' | 'type' | 'range' | 'pattern' | 'enum';
}

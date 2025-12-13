/**
 * Template Validator
 * 
 * Validates entities against template schema
 * Checks property types, required fields, stat ranges, etc.
 * 
 * @module TemplateValidator
 */

import type { Entity } from '../types/Entity.types';
import type {
    EntityTemplate,
    PropertyDefinition,
    StatDefinition,
    ValidationResult,
    ValidationError
} from '../types/Template.types';

/**
 * TemplateValidator - Validates entities against templates
 * 
 * @example
 * ```typescript
 * const result = TemplateValidator.validateEntity(entity, template);
 * if (!result.valid) {
 *   console.error('Validation errors:', result.errors);
 * }
 * ```
 */
export class TemplateValidator {
    /**
     * Validate entity against template
     * 
     * @param entity Entity to validate
     * @param template Template to validate against
     * @returns Validation result with errors
     */
    static validateEntity(entity: Entity, template: EntityTemplate): ValidationResult {
        const errors: ValidationError[] = [];
        
        // Validate properties against propertySchema
        errors.push(...this.validateProperties(entity, template));
        
        // Validate stats against statSchema
        errors.push(...this.validateStats(entity, template));
        
        return {
            valid: errors.length === 0,
            errors
        };
    }
    
    /**
     * Validate entity properties against template propertySchema
     */
    private static validateProperties(entity: Entity, template: EntityTemplate): ValidationError[] {
        const errors: ValidationError[] = [];
        const properties = entity.properties || {};
        
        // Check each property definition
        for (const propDef of template.propertySchema) {
            const value = properties[propDef.key];
            
            // Check required
            if (propDef.required && (value === undefined || value === null)) {
                errors.push({
                    field: `properties.${propDef.key}`,
                    message: `Property '${propDef.label}' is required`,
                    code: 'required'
                });
                continue;
            }
            
            // Skip further validation if value is undefined/null (and not required)
            if (value === undefined || value === null) {
                continue;
            }
            
            // Check type
            const typeError = this.validateType(propDef.key, value, propDef.type);
            if (typeError) {
                errors.push({
                    field: `properties.${propDef.key}`,
                    message: typeError,
                    code: 'type'
                });
                continue;
            }
            
            // Check validation rules
            if (propDef.validation) {
                errors.push(...this.validatePropertyRules(propDef.key, value, propDef));
            }
        }
        
        return errors;
    }
    
    /**
     * Validate entity stats against template statSchema
     */
    private static validateStats(entity: Entity, template: EntityTemplate): ValidationError[] {
        const errors: ValidationError[] = [];
        const stats = entity.stats || {};
        
        // Check each stat definition
        for (const statDef of template.statSchema) {
            const value = stats[statDef.key];
            
            // Stats are always required
            if (value === undefined || value === null) {
                errors.push({
                    field: `stats.${statDef.key}`,
                    message: `Stat '${statDef.label}' is required`,
                    code: 'required'
                });
                continue;
            }
            
            // Check type (must be number)
            if (typeof value !== 'number') {
                errors.push({
                    field: `stats.${statDef.key}`,
                    message: `Stat '${statDef.label}' must be a number`,
                    code: 'type'
                });
                continue;
            }
            
            // Check range
            if (value < statDef.min || value > statDef.max) {
                errors.push({
                    field: `stats.${statDef.key}`,
                    message: `Stat '${statDef.label}' must be between ${statDef.min} and ${statDef.max}`,
                    code: 'range'
                });
            }
        }
        
        return errors;
    }
    
    /**
     * Validate value type
     * 
     * @returns Error message or null if valid
     */
    private static validateType(key: string, value: any, expectedType: string): string | null {
        const actualType = Array.isArray(value) ? 'array' : typeof value;
        
        if (expectedType === 'object' && actualType === 'object' && value !== null) {
            return null;
        }
        
        if (actualType !== expectedType) {
            return `Property '${key}' must be of type '${expectedType}', got '${actualType}'`;
        }
        
        return null;
    }
    
    /**
     * Validate property against validation rules
     */
    private static validatePropertyRules(
        key: string,
        value: any,
        propDef: PropertyDefinition
    ): ValidationError[] {
        const errors: ValidationError[] = [];
        const rules = propDef.validation!;
        
        // Min/Max validation
        if (propDef.type === 'number') {
            if (rules.min !== undefined && value < rules.min) {
                errors.push({
                    field: `properties.${key}`,
                    message: `Property '${propDef.label}' must be at least ${rules.min}`,
                    code: 'range'
                });
            }
            if (rules.max !== undefined && value > rules.max) {
                errors.push({
                    field: `properties.${key}`,
                    message: `Property '${propDef.label}' must be at most ${rules.max}`,
                    code: 'range'
                });
            }
        }
        
        // String length validation
        if (propDef.type === 'string') {
            if (rules.min !== undefined && value.length < rules.min) {
                errors.push({
                    field: `properties.${key}`,
                    message: `Property '${propDef.label}' must be at least ${rules.min} characters`,
                    code: 'range'
                });
            }
            if (rules.max !== undefined && value.length > rules.max) {
                errors.push({
                    field: `properties.${key}`,
                    message: `Property '${propDef.label}' must be at most ${rules.max} characters`,
                    code: 'range'
                });
            }
        }
        
        // Array length validation
        if (propDef.type === 'array') {
            if (rules.min !== undefined && value.length < rules.min) {
                errors.push({
                    field: `properties.${key}`,
                    message: `Property '${propDef.label}' must have at least ${rules.min} items`,
                    code: 'range'
                });
            }
            if (rules.max !== undefined && value.length > rules.max) {
                errors.push({
                    field: `properties.${key}`,
                    message: `Property '${propDef.label}' must have at most ${rules.max} items`,
                    code: 'range'
                });
            }
        }
        
        // Pattern validation (string only)
        if (propDef.type === 'string' && rules.pattern) {
            const regex = new RegExp(rules.pattern);
            if (!regex.test(value)) {
                errors.push({
                    field: `properties.${key}`,
                    message: `Property '${propDef.label}' does not match pattern ${rules.pattern}`,
                    code: 'pattern'
                });
            }
        }
        
        // Enum validation
        if (rules.enum) {
            if (!rules.enum.includes(value)) {
                errors.push({
                    field: `properties.${key}`,
                    message: `Property '${propDef.label}' must be one of: ${rules.enum.join(', ')}`,
                    code: 'enum'
                });
            }
        }
        
        return errors;
    }
    
    /**
     * Validate template itself (check internal consistency)
     * 
     * @param template Template to validate
     * @returns Validation result
     */
    static validateTemplate(template: EntityTemplate): ValidationResult {
        const errors: ValidationError[] = [];
        
        // Check defaultProperties match propertySchema
        for (const propDef of template.propertySchema) {
            const defaultValue = template.defaultProperties[propDef.key];
            
            // Required properties must have default values
            if (propDef.required && (defaultValue === undefined || defaultValue === null)) {
                errors.push({
                    field: `defaultProperties.${propDef.key}`,
                    message: `Required property '${propDef.label}' must have a default value`,
                    code: 'required'
                });
                continue;
            }
            
            // Default values must match type
            if (defaultValue !== undefined && defaultValue !== null) {
                const typeError = this.validateType(propDef.key, defaultValue, propDef.type);
                if (typeError) {
                    errors.push({
                        field: `defaultProperties.${propDef.key}`,
                        message: typeError,
                        code: 'type'
                    });
                }
            }
        }
        
        // Check defaultStats match statSchema
        for (const statDef of template.statSchema) {
            const defaultValue = template.defaultStats[statDef.key];
            
            // All stats must have default values
            if (defaultValue === undefined || defaultValue === null) {
                errors.push({
                    field: `defaultStats.${statDef.key}`,
                    message: `Stat '${statDef.label}' must have a default value`,
                    code: 'required'
                });
                continue;
            }
            
            // Default values must be numbers
            if (typeof defaultValue !== 'number') {
                errors.push({
                    field: `defaultStats.${statDef.key}`,
                    message: `Default stat '${statDef.label}' must be a number`,
                    code: 'type'
                });
                continue;
            }
            
            // Default values must be in range
            if (defaultValue < statDef.min || defaultValue > statDef.max) {
                errors.push({
                    field: `defaultStats.${statDef.key}`,
                    message: `Default stat '${statDef.label}' must be between ${statDef.min} and ${statDef.max}`,
                    code: 'range'
                });
            }
        }
        
        return {
            valid: errors.length === 0,
            errors
        };
    }
}

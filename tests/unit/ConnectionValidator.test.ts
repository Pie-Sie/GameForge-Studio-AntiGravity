/**
 * ConnectionValidator Service Unit Tests
 * 
 * Tests port type compatibility validation for Logic Graph connections.
 * 
 * Test Coverage:
 * - Port type compatibility matrix (flow, number, string, boolean, any)
 * - Error message generation
 * - Compatible types lookup
 * - Node input compatibility check
 * - Full connection validation
 * - Edge cases (null types, self-connections, missing ports)
 * 
 * @author GameForge Studio
 * @date 2025-11-18
 */

import { ConnectionValidator, PortType, ValidationResult } from '../../src/core/services/ConnectionValidator';

describe('ConnectionValidator', () => {
    let validator: ConnectionValidator;

    beforeEach(() => {
        validator = ConnectionValidator.getInstance();
    });

    describe('canConnect()', () => {
        describe('Same type connections (Valid)', () => {
            it('should allow flow → flow connection', () => {
                const result = validator.canConnect('flow', 'flow');
                expect(result.valid).toBe(true);
                expect(result.error).toBeUndefined();
            });

            it('should allow number → number connection', () => {
                const result = validator.canConnect('number', 'number');
                expect(result.valid).toBe(true);
                expect(result.error).toBeUndefined();
            });

            it('should allow string → string connection', () => {
                const result = validator.canConnect('string', 'string');
                expect(result.valid).toBe(true);
                expect(result.error).toBeUndefined();
            });

            it('should allow boolean → boolean connection', () => {
                const result = validator.canConnect('boolean', 'boolean');
                expect(result.valid).toBe(true);
                expect(result.error).toBeUndefined();
            });

            it('should allow any → any connection', () => {
                const result = validator.canConnect('any', 'any');
                expect(result.valid).toBe(true);
                expect(result.error).toBeUndefined();
            });
        });

        describe('Wildcard connections with "any" type (Valid)', () => {
            it('should allow number → any connection', () => {
                const result = validator.canConnect('number', 'any');
                expect(result.valid).toBe(true);
            });

            it('should allow any → number connection', () => {
                const result = validator.canConnect('any', 'number');
                expect(result.valid).toBe(true);
            });

            it('should allow flow → any connection', () => {
                const result = validator.canConnect('flow', 'any');
                expect(result.valid).toBe(true);
            });

            it('should allow any → flow connection', () => {
                const result = validator.canConnect('any', 'flow');
                expect(result.valid).toBe(true);
            });

            it('should allow string → any connection', () => {
                const result = validator.canConnect('string', 'any');
                expect(result.valid).toBe(true);
            });

            it('should allow any → string connection', () => {
                const result = validator.canConnect('any', 'string');
                expect(result.valid).toBe(true);
            });

            it('should allow boolean → any connection', () => {
                const result = validator.canConnect('boolean', 'any');
                expect(result.valid).toBe(true);
            });

            it('should allow any → boolean connection', () => {
                const result = validator.canConnect('any', 'boolean');
                expect(result.valid).toBe(true);
            });
        });

        describe('Incompatible type connections (Invalid)', () => {
            it('should reject number → flow connection', () => {
                const result = validator.canConnect('number', 'flow');
                expect(result.valid).toBe(false);
                expect(result.error).toContain('Port types incompatible');
                expect(result.error).toContain('number → flow');
            });

            it('should reject flow → number connection', () => {
                const result = validator.canConnect('flow', 'number');
                expect(result.valid).toBe(false);
                expect(result.error).toContain('Port types incompatible');
            });

            it('should reject number → string connection', () => {
                const result = validator.canConnect('number', 'string');
                expect(result.valid).toBe(false);
                expect(result.error).toContain('incompatible');
            });

            it('should reject string → boolean connection', () => {
                const result = validator.canConnect('string', 'boolean');
                expect(result.valid).toBe(false);
                expect(result.error).toContain('incompatible');
            });

            it('should reject boolean → flow connection', () => {
                const result = validator.canConnect('boolean', 'flow');
                expect(result.valid).toBe(false);
                expect(result.error).toContain('incompatible');
            });
        });

        describe('Edge cases', () => {
            it('should reject null source type', () => {
                const result = validator.canConnect(null as any, 'number');
                expect(result.valid).toBe(false);
                expect(result.error).toContain('Missing port type');
            });

            it('should reject undefined target type', () => {
                const result = validator.canConnect('number', undefined as any);
                expect(result.valid).toBe(false);
                expect(result.error).toContain('Missing port type');
            });

            it('should reject unknown source type', () => {
                const result = validator.canConnect('invalid-type' as PortType, 'number');
                expect(result.valid).toBe(false);
                expect(result.error).toContain('Unknown source port type');
            });
        });
    });

    describe('getCompatibleTypes()', () => {
        it('should return compatible types for flow', () => {
            const types = validator.getCompatibleTypes('flow');
            expect(types).toEqual(['flow', 'any']);
        });

        it('should return compatible types for number', () => {
            const types = validator.getCompatibleTypes('number');
            expect(types).toEqual(['number', 'any']);
        });

        it('should return compatible types for string', () => {
            const types = validator.getCompatibleTypes('string');
            expect(types).toEqual(['string', 'any']);
        });

        it('should return compatible types for boolean', () => {
            const types = validator.getCompatibleTypes('boolean');
            expect(types).toEqual(['boolean', 'any']);
        });

        it('should return all types for any (wildcard)', () => {
            const types = validator.getCompatibleTypes('any');
            expect(types).toEqual(['flow', 'number', 'string', 'boolean', 'any']);
        });

        it('should return empty array for unknown type', () => {
            const types = validator.getCompatibleTypes('unknown' as PortType);
            expect(types).toEqual([]);
        });
    });

    describe('hasCompatibleInput()', () => {
        it('should return true when Node has compatible input', () => {
            const result = validator.hasCompatibleInput('number', ['number', 'string']);
            expect(result).toBe(true);
        });

        it('should return true when Node has "any" input', () => {
            const result = validator.hasCompatibleInput('number', ['any']);
            expect(result).toBe(true);
        });

        it('should return false when Node has no compatible inputs', () => {
            const result = validator.hasCompatibleInput('number', ['flow']);
            expect(result).toBe(false);
        });

        it('should return false when Node has no inputs', () => {
            const result = validator.hasCompatibleInput('number', []);
            expect(result).toBe(false);
        });

        it('should return true when any input matches', () => {
            const result = validator.hasCompatibleInput('number', ['flow', 'string', 'number']);
            expect(result).toBe(true);
        });
    });

    describe('getErrorMessage()', () => {
        it('should return specific error for flow → data type connection', () => {
            const error = validator.getErrorMessage('flow', 'number');
            expect(error).toContain('Execution flow requires flow ports');
        });

        it('should return specific error for data type → flow connection', () => {
            const error = validator.getErrorMessage('number', 'flow');
            expect(error).toContain('Execution ports only accept execution flow');
        });

        it('should return generic error for data type mismatch', () => {
            const error = validator.getErrorMessage('number', 'string');
            expect(error).toContain('Data types must match');
            expect(error).toContain("use 'any' type");
        });

        it('should return fallback error for any → incompatible', () => {
            // This shouldn't happen in practice (any is compatible with all)
            // But test the fallback logic
            const error = validator.getErrorMessage('any', 'any');
            expect(error).toBeDefined();
        });
    });

    describe('validateConnection()', () => {
        it('should validate valid connection', () => {
            const result = validator.validateConnection(
                'node-1', 'result', 'number',
                'node-2', 'input', 'number'
            );
            expect(result.valid).toBe(true);
        });

        it('should reject self-connection', () => {
            const result = validator.validateConnection(
                'node-1', 'output', 'number',
                'node-1', 'input', 'number'
            );
            expect(result.valid).toBe(false);
            expect(result.error).toContain('Cannot connect Node to itself');
        });

        it('should reject incompatible types', () => {
            const result = validator.validateConnection(
                'node-1', 'result', 'number',
                'node-2', 'exec', 'flow'
            );
            expect(result.valid).toBe(false);
            expect(result.error).toContain('Execution ports only accept execution flow');
        });

        it('should allow wildcard connections', () => {
            const result = validator.validateConnection(
                'node-1', 'value', 'any',
                'node-2', 'input', 'number'
            );
            expect(result.valid).toBe(true);
        });
    });

    describe('Singleton pattern', () => {
        it('should return same instance', () => {
            const instance1 = ConnectionValidator.getInstance();
            const instance2 = ConnectionValidator.getInstance();
            expect(instance1).toBe(instance2);
        });
    });

    describe('Port Type Compatibility Matrix (Complete Coverage)', () => {
        const allTypes: PortType[] = ['flow', 'number', 'string', 'boolean', 'any'];

        // Expected compatibility matrix
        const expectedMatrix: Record<PortType, PortType[]> = {
            flow: ['flow', 'any'],
            number: ['number', 'any'],
            string: ['string', 'any'],
            boolean: ['boolean', 'any'],
            any: ['flow', 'number', 'string', 'boolean', 'any'],
        };

        allTypes.forEach(sourceType => {
            allTypes.forEach(targetType => {
                const shouldBeValid = expectedMatrix[sourceType].includes(targetType);
                const testName = shouldBeValid 
                    ? `should allow ${sourceType} → ${targetType}`
                    : `should reject ${sourceType} → ${targetType}`;

                it(testName, () => {
                    const result = validator.canConnect(sourceType, targetType);
                    expect(result.valid).toBe(shouldBeValid);
                    if (!shouldBeValid) {
                        expect(result.error).toBeDefined();
                    }
                });
            });
        });
    });
});

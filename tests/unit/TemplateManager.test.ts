/**
 * TemplateManager Unit Tests
 * 
 * Tests all TemplateManager functionality:
 * - CRUD operations
 * - Cache behavior
 * - EventBus integration
 * - Template inheritance
 * - Entity validation
 */

import { TemplateManager } from '../../src/core/ecs/TemplateManager';
import { TemplateValidator } from '../../src/core/ecs/validators/TemplateValidator';
import { EventBus } from '../../src/core/ecs/EventBus';
import type { EntityTemplate, CreateTemplateInput } from '../../src/core/ecs/types/Template.types';
import type { Entity } from '../../src/core/ecs/types/Entity.types';

// Mock Appwrite
jest.mock('appwrite', () => ({
    Client: jest.fn().mockImplementation(() => ({
        setEndpoint: jest.fn().mockReturnThis(),
        setProject: jest.fn().mockReturnThis()
    })),
    Databases: jest.fn().mockImplementation(() => ({
        createDocument: jest.fn(),
        getDocument: jest.fn(),
        updateDocument: jest.fn(),
        deleteDocument: jest.fn(),
        listDocuments: jest.fn()
    })),
    Query: {
        equal: jest.fn((field, value) => `equal("${field}", "${value}")`),
        search: jest.fn((field, value) => `search("${field}", "${value}")`),
        limit: jest.fn((value) => `limit(${value})`),
        offset: jest.fn((value) => `offset(${value})`)
    },
    ID: {
        unique: jest.fn(() => `test_id_${Date.now()}`)
    }
}));

// Mock EventBus
jest.mock('../../src/core/ecs/EventBus', () => ({
    EventBus: {
        getInstance: jest.fn(() => ({
            publish: jest.fn()
        }))
    }
}));

describe('TemplateManager', () => {
    let manager: TemplateManager;
    let mockDatabase: any;
    let mockEventBusInstance: any;

    // Sample template data
    const sampleTemplateInput: CreateTemplateInput = {
        name: 'Warrior',
        description: 'Strong melee fighter',
        category: 'character',
        icon: '⚔️',
        propertySchema: [
            {
                key: 'class',
                label: 'Class',
                type: 'string',
                required: true,
                validation: { enum: ['warrior', 'mage', 'rogue'] }
            },
            {
                key: 'level',
                label: 'Level',
                type: 'number',
                required: true,
                validation: { min: 1, max: 100 }
            }
        ],
        defaultProperties: {
            class: 'warrior',
            level: 1
        },
        statSchema: [
            {
                key: 'hp',
                label: 'Health',
                min: 0,
                max: 1000,
                defaultValue: 100,
                category: 'primary'
            },
            {
                key: 'attack',
                label: 'Attack',
                min: 0,
                max: 500,
                defaultValue: 50,
                category: 'primary'
            }
        ],
        defaultStats: {
            hp: 100,
            attack: 50
        },
        version: '1.0.0',
        author: 'test_user',
        tags: ['combat', 'melee']
    };

    beforeEach(() => {
        // Clear singleton instance
        (TemplateManager as any).instance = null;
        
        // Create fresh mock for EventBus instance
        mockEventBusInstance = {
            publish: jest.fn()
        };
        (EventBus.getInstance as jest.Mock).mockReturnValue(mockEventBusInstance);
        
        manager = TemplateManager.getInstance();
        mockDatabase = (manager as any).database;
        
        // Clear cache
        manager.clearCache();
        
        // Clear mock call history
        jest.clearAllMocks();
    });

    describe('Singleton Pattern', () => {
        test('should return same instance', () => {
            const instance1 = TemplateManager.getInstance();
            const instance2 = TemplateManager.getInstance();
            expect(instance1).toBe(instance2);
        });
    });

    describe('createTemplate', () => {
        test('should create template successfully', async () => {
            const mockCreated: EntityTemplate = {
                $id: 'tpl_123',
                ...sampleTemplateInput,
                $createdAt: '2025-01-01',
                $updatedAt: '2025-01-01'
            };

            mockDatabase.createDocument.mockResolvedValue(mockCreated);

            const result = await manager.createTemplate(sampleTemplateInput);

            expect(result).toEqual(mockCreated);
            expect(mockDatabase.createDocument).toHaveBeenCalledWith(
                'gameforge-db',
                'entity_templates',
                expect.any(String),
                expect.objectContaining({
                    name: 'Warrior',
                    category: 'character'
                })
            );
            expect(mockEventBusInstance.publish).toHaveBeenCalledWith(
                'template:created',
                { template: mockCreated }
            );
        });

        test('should fail if template validation fails', async () => {
            const invalidInput: CreateTemplateInput = {
                ...sampleTemplateInput,
                defaultStats: { hp: 1500 } // Exceeds max (1000)
            };

            await expect(manager.createTemplate(invalidInput)).rejects.toThrow(
                'Template validation failed'
            );
        });

        test('should cache created template', async () => {
            const mockCreated: EntityTemplate = {
                $id: 'tpl_123',
                ...sampleTemplateInput,
                $createdAt: '2025-01-01',
                $updatedAt: '2025-01-01'
            };

            mockDatabase.createDocument.mockResolvedValue(mockCreated);

            await manager.createTemplate(sampleTemplateInput);

            expect(manager.getCacheSize()).toBe(1);
        });
    });

    describe('getTemplate', () => {
        test('should get template from cache', async () => {
            const mockTemplate: EntityTemplate = {
                $id: 'tpl_123',
                ...sampleTemplateInput,
                $createdAt: '2025-01-01',
                $updatedAt: '2025-01-01'
            };

            // Manually cache template
            (manager as any).cache.set('tpl_123', mockTemplate);

            const result = await manager.getTemplate('tpl_123');

            expect(result).toEqual(mockTemplate);
            expect(mockDatabase.getDocument).not.toHaveBeenCalled();
        });

        test('should fetch template from Appwrite if not cached', async () => {
            const mockTemplate: EntityTemplate = {
                $id: 'tpl_123',
                ...sampleTemplateInput,
                $createdAt: '2025-01-01',
                $updatedAt: '2025-01-01'
            };

            mockDatabase.getDocument.mockResolvedValue(mockTemplate);

            const result = await manager.getTemplate('tpl_123');

            expect(result).toEqual(mockTemplate);
            expect(mockDatabase.getDocument).toHaveBeenCalledWith(
                'gameforge-db',
                'entity_templates',
                'tpl_123'
            );
            expect(manager.getCacheSize()).toBe(1);
        });

        test('should return null if template not found', async () => {
            mockDatabase.getDocument.mockRejectedValue({ code: 404 });

            const result = await manager.getTemplate('nonexistent');

            expect(result).toBeNull();
        });
    });

    describe('updateTemplate', () => {
        test('should update template successfully', async () => {
            const mockExisting: EntityTemplate = {
                $id: 'tpl_123',
                ...sampleTemplateInput,
                $createdAt: '2025-01-01',
                $updatedAt: '2025-01-01'
            };

            const mockUpdated: EntityTemplate = {
                ...mockExisting,
                name: 'Elite Warrior',
                version: '1.1.0',
                $updatedAt: '2025-01-02'
            };

            mockDatabase.getDocument.mockResolvedValue(mockExisting);
            mockDatabase.updateDocument.mockResolvedValue(mockUpdated);

            const result = await manager.updateTemplate('tpl_123', {
                name: 'Elite Warrior',
                version: '1.1.0'
            });

            expect(result.name).toBe('Elite Warrior');
            expect(mockEventBusInstance.publish).toHaveBeenCalledWith(
                'template:updated',
                { template: mockUpdated }
            );
        });

        test('should fail if template not found', async () => {
            mockDatabase.getDocument.mockRejectedValue({ code: 404 });

            await expect(
                manager.updateTemplate('nonexistent', { name: 'New Name' })
            ).rejects.toThrow();
        });

        test('should fail if updated template is invalid', async () => {
            const mockExisting: EntityTemplate = {
                $id: 'tpl_123',
                ...sampleTemplateInput,
                $createdAt: '2025-01-01',
                $updatedAt: '2025-01-01'
            };

            mockDatabase.getDocument.mockResolvedValue(mockExisting);

            await expect(
                manager.updateTemplate('tpl_123', {
                    defaultStats: { hp: 2000 } // Exceeds max
                })
            ).rejects.toThrow('Template validation failed');
        });
    });

    describe('deleteTemplate', () => {
        test('should delete template successfully', async () => {
            mockDatabase.deleteDocument.mockResolvedValue({});

            await manager.deleteTemplate('tpl_123');

            expect(mockDatabase.deleteDocument).toHaveBeenCalledWith(
                'gameforge-db',
                'entity_templates',
                'tpl_123'
            );
            expect(mockEventBusInstance.publish).toHaveBeenCalledWith(
                'template:deleted',
                { templateId: 'tpl_123' }
            );
        });

        test('should remove template from cache', async () => {
            const mockTemplate: EntityTemplate = {
                $id: 'tpl_123',
                ...sampleTemplateInput
            };

            (manager as any).cache.set('tpl_123', mockTemplate);
            expect(manager.getCacheSize()).toBe(1);

            mockDatabase.deleteDocument.mockResolvedValue({});

            await manager.deleteTemplate('tpl_123');

            expect(manager.getCacheSize()).toBe(0);
        });
    });

    describe('queryTemplates', () => {
        test('should query by category', async () => {
            const mockTemplates = [
                { $id: 'tpl_1', ...sampleTemplateInput, name: 'Warrior' },
                { $id: 'tpl_2', ...sampleTemplateInput, name: 'Mage' }
            ];

            mockDatabase.listDocuments.mockResolvedValue({
                documents: mockTemplates
            });

            const result = await manager.queryTemplates({ category: 'character' });

            expect(result).toHaveLength(2);
            expect(mockDatabase.listDocuments).toHaveBeenCalled();
        });

        test('should query by author', async () => {
            mockDatabase.listDocuments.mockResolvedValue({
                documents: [{ $id: 'tpl_1', ...sampleTemplateInput }]
            });

            const result = await manager.queryTemplates({ author: 'test_user' });

            expect(result).toHaveLength(1);
        });

        test('should support pagination', async () => {
            mockDatabase.listDocuments.mockResolvedValue({
                documents: []
            });

            await manager.queryTemplates({ limit: 10, offset: 20 });

            expect(mockDatabase.listDocuments).toHaveBeenCalled();
        });
    });

    describe('validateEntity', () => {
        test('should validate entity successfully', async () => {
            const mockTemplate: EntityTemplate = {
                $id: 'tpl_123',
                ...sampleTemplateInput
            };

            const mockEntity: Entity = {
                $id: 'ent_123',
                $collectionId: 'entities',
                $databaseId: 'gameforge-db',
                $createdAt: '2025-01-01',
                $updatedAt: '2025-01-01',
                $permissions: [],
                templateId: 'tpl_123',
                name: 'Hero',
                status: 'active',
                ownerId: 'user_123',
                ownerType: 'user',
                properties: {
                    class: 'warrior',
                    level: 5
                },
                stats: {
                    hp: 150,
                    attack: 60
                },
                tags: [],
                metadata: {}
            };

            const result = await manager.validateEntity(mockEntity, mockTemplate);

            expect(result.valid).toBe(true);
            expect(result.errors).toHaveLength(0);
        });

        test('should detect missing required property', async () => {
            const mockTemplate: EntityTemplate = {
                $id: 'tpl_123',
                ...sampleTemplateInput
            };

            const mockEntity: Entity = {
                $id: 'ent_123',
                $collectionId: 'entities',
                $databaseId: 'gameforge-db',
                $createdAt: '2025-01-01',
                $updatedAt: '2025-01-01',
                $permissions: [],
                templateId: 'tpl_123',
                name: 'Hero',
                status: 'active',
                ownerId: 'user_123',
                ownerType: 'user',
                properties: {
                    // Missing 'class' and 'level'
                },
                stats: {
                    hp: 100,
                    attack: 50
                },
                tags: [],
                metadata: {}
            };

            const result = await manager.validateEntity(mockEntity, mockTemplate);

            expect(result.valid).toBe(false);
            expect(result.errors.length).toBeGreaterThan(0);
        });
    });

    describe('Template Inheritance', () => {
        test('should resolve template inheritance', async () => {
            const baseTemplate: EntityTemplate = {
                $id: 'tpl_base',
                name: 'Base Character',
                description: 'Base character template',
                category: 'character',
                icon: '👤',
                propertySchema: [
                    {
                        key: 'name',
                        label: 'Name',
                        type: 'string',
                        required: true
                    }
                ],
                defaultProperties: { name: 'Unknown' },
                statSchema: [
                    {
                        key: 'hp',
                        label: 'Health',
                        min: 0,
                        max: 100,
                        defaultValue: 50,
                        category: 'primary'
                    }
                ],
                defaultStats: { hp: 50 },
                version: '1.0.0',
                author: 'test_user',
                tags: ['base']
            };

            const childTemplate: EntityTemplate = {
                $id: 'tpl_warrior',
                name: 'Warrior',
                description: 'Warrior character',
                category: 'character',
                icon: '⚔️',
                extendsTemplateId: 'tpl_base',
                propertySchema: [
                    {
                        key: 'class',
                        label: 'Class',
                        type: 'string',
                        required: true
                    }
                ],
                defaultProperties: { class: 'warrior' },
                statSchema: [
                    {
                        key: 'attack',
                        label: 'Attack',
                        min: 0,
                        max: 100,
                        defaultValue: 20,
                        category: 'primary'
                    }
                ],
                defaultStats: { attack: 20 },
                version: '1.0.0',
                author: 'test_user',
                tags: ['combat']
            };

            mockDatabase.getDocument
                .mockResolvedValueOnce(childTemplate)
                .mockResolvedValueOnce(baseTemplate);

            const result = await manager.getTemplateWithInheritance('tpl_warrior');

            expect(result).not.toBeNull();
            expect(result!.propertySchema).toHaveLength(2);
            expect(result!.statSchema).toHaveLength(2);
            expect(result!.defaultProperties).toEqual({
                name: 'Unknown',
                class: 'warrior'
            });
            expect(result!.defaultStats).toEqual({
                hp: 50,
                attack: 20
            });
        });
    });

    describe('Cache Management', () => {
        test('should clear cache', () => {
            const mockTemplate: EntityTemplate = {
                $id: 'tpl_123',
                ...sampleTemplateInput
            };

            (manager as any).cache.set('tpl_123', mockTemplate);
            expect(manager.getCacheSize()).toBe(1);

            manager.clearCache();
            expect(manager.getCacheSize()).toBe(0);
        });

        test('should report cache size', () => {
            expect(manager.getCacheSize()).toBe(0);

            const mockTemplate1: EntityTemplate = {
                $id: 'tpl_1',
                ...sampleTemplateInput
            };
            const mockTemplate2: EntityTemplate = {
                $id: 'tpl_2',
                ...sampleTemplateInput
            };

            (manager as any).cache.set('tpl_1', mockTemplate1);
            (manager as any).cache.set('tpl_2', mockTemplate2);

            expect(manager.getCacheSize()).toBe(2);
        });
    });
});

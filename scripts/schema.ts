export const DATABASE_ID = 'gameforge-db';

export interface CollectionConfig {
    collectionId: string;
    name: string;
    attributes: any[]; // We use 'any' as the structure is defined inline
    indexes: any[];    // and varies for each attribute/index type.
}

export const collections: CollectionConfig[] = [
    {
        collectionId: 'users',
        name: 'Users',
        attributes: [
            { key: 'email', type: 'string', size: 255, required: true },
            { key: 'passwordHash', type: 'string', size: 1024, required: true },
            { key: 'labels', type: 'string', size: 55, required: false, array: true },
        ],
        indexes: [
            { key: 'by_email', type: 'key', attributes: ['email'], orders: ['ASC'] },
        ],
    },
    // users and roles are managed by Appwrite's built-in services, so we don't define them here.
    {
        collectionId: 'assets',
        name: 'Assets',
        attributes: [
            { key: 'name', type: 'string', size: 255, required: true },
            { key: 'description', type: 'string', size: 1000, required: false },
            { key: 'tags', type: 'string', size: 255, required: false, array: true },
            { key: 'ownerId', type: 'string', size: 255, required: true },
            // NOTE: Extended asset manifest fields are planned for future schema migration
            // For now, full manifest data is stored in localStorage by AssetManagerService
        ],
        indexes: [
            { key: 'by_owner', type: 'key', attributes: ['ownerId'], orders: ['ASC'] },
        ],
    },
    {
        collectionId: 'nodes',
        name: 'Nodes',
        attributes: [
            { key: 'name', type: 'string', size: 255, required: true },
            { key: 'description', type: 'string', size: 1000, required: false },
            { key: 'category', type: 'string', size: 255, required: false },
            { key: 'config', type: 'string', size: 20000, required: false }, // Storing inputPorts and outputPorts as a single JSON string
            { key: 'type', type: 'string', size: 255, required: false },
            { key: 'filePath', type: 'string', size: 1000, required: false },
        ],
        indexes: [
            { key: 'by_category', type: 'key', attributes: ['category'], orders: ['ASC'] },
        ],
    },
    {
        collectionId: 'widgets',
        name: 'Widgets',
        attributes: [
            { key: 'name', type: 'string', size: 255, required: true },
            { key: 'description', type: 'string', size: 1000, required: false },
            { key: 'category', type: 'string', size: 255, required: true },
            { key: 'functionId', type: 'string', size: 255, required: false },
            { key: 'asset', type: 'string', size: 255, required: false },
            { key: 'config', type: 'string', size: 20000, required: false }, // Legacy? Storing defaultProperties and defaultStyles
            { key: 'properties', type: 'string', size: 20000, required: false }, // JSON string of properties
            { key: 'styles', type: 'string', size: 20000, required: false }, // JSON string of styles
            { key: 'metadata', type: 'string', size: 20000, required: false }, // JSON string of metadata
            // --- Presentation Metadata (Superadmin editable) ---
            { key: 'tileTitle', type: 'string', size: 255, required: false },
            { key: 'listTitle', type: 'string', size: 255, required: false },
            { key: 'previewImageUrl', type: 'string', size: 1000, required: false },
            { key: 'detailText', type: 'string', size: 2000, required: false },
            { key: 'showPreviewImage', type: 'boolean', required: false },
            { key: 'showDetailText', type: 'boolean', required: false },
        ],
        indexes: [
            { key: 'by_category', type: 'key', attributes: ['category'], orders: ['ASC'] },
        ],
    },
    {
        collectionId: 'projects',
        name: 'Projects',
        attributes: [
            { key: 'name', type: 'string', size: 255, required: true },
            { key: 'assetId', type: 'string', size: 255, required: true },
            { key: 'ownerId', type: 'string', size: 255, required: true },
            { key: 'isLive', type: 'boolean', required: false, default: false }, // Template is published/active
            { key: 'isDefaultLauncher', type: 'boolean', required: false, default: false }, // Default launcher flag (unique true globally)
        ],
        indexes: [
            { key: 'by_owner', type: 'key', attributes: ['ownerId'], orders: ['ASC'] },
            { key: 'by_asset', type: 'key', attributes: ['assetId'], orders: ['ASC'] },
            { key: 'by_live', type: 'key', attributes: ['isLive'], orders: ['ASC'] },
            { key: 'by_default', type: 'key', attributes: ['isDefaultLauncher'], orders: ['ASC'] },
        ],
    },
    {
        collectionId: 'project_layouts',
        name: 'Project Layouts',
        attributes: [
            { key: 'projectId', type: 'string', size: 255, required: true },
            { key: 'name', type: 'string', size: 255, required: true },
            { key: 'layout', type: 'string', size: 1000000, required: true }, // Storing as JSON string
        ],
        indexes: [
            { key: 'by_project', type: 'key', attributes: ['projectId'], orders: ['ASC'] },
        ],
    },
    {
        collectionId: 'project_widget_configs',
        name: 'Project Widget Configs',
        attributes: [
            { key: 'projectId', type: 'string', size: 255, required: true },
            { key: 'widgetInstanceId', type: 'string', size: 255, required: true },
            { key: 'config', type: 'string', size: 20000, required: false }, // Storing properties and styles as a single JSON string
        ],
        indexes: [
            { key: 'by_project_and_widget', type: 'key', attributes: ['projectId', 'widgetInstanceId'], orders: ['ASC', 'ASC'] },
        ],
    },
    {
        collectionId: 'entityTemplates',
        name: 'Entity Templates',
        attributes: [
            { key: 'name', type: 'string', size: 255, required: true },
            { key: 'description', type: 'string', size: 1000, required: false },
        ],
        indexes: [
            { key: 'by_name', type: 'key', attributes: ['name'], orders: ['ASC'] },
        ],
    },
    {
        collectionId: 'components',
        name: 'Components',
        attributes: [
            { key: 'name', type: 'string', size: 255, required: true },
            { key: 'description', type: 'string', size: 1000, required: false },
            { key: 'properties', type: 'string', size: 10000, required: false }, // Storing as JSON string
        ],
        indexes: [],
    },
    {
        collectionId: 'modules',
        name: 'Modules',
        attributes: [
            { key: 'name', type: 'string', size: 255, required: true },
            { key: 'version', type: 'string', size: 50, required: false },
            { key: 'description', type: 'string', size: 1000, required: false },
            { key: 'isActive', type: 'boolean', required: false },
            { key: 'entryPoint', type: 'string', size: 255, required: false },
            { key: 'config', type: 'string', size: 10000, required: false }, // Store configSchema, providedServices, providedWidgets as JSON string
        ],
        indexes: [
            { key: 'by_name', type: 'key', attributes: ['name'], orders: ['ASC'] }
        ]
    },
    {
        collectionId: 'functions',
        name: 'Functions',
        attributes: [
            { key: 'name', type: 'string', size: 255, required: true },
            { key: 'description', type: 'string', size: 1000, required: false },
            { key: 'category', type: 'string', size: 255, required: false },
            { key: 'assetId', type: 'string', size: 255, required: true },
            { key: 'nodes', type: 'string', size: 100000, required: false }, // Storing as JSON string
            { key: 'styles', type: 'string', size: 5000, required: false }, // Visual/style settings as JSON string
        ],
        indexes: [
            { key: 'by_asset', type: 'key', attributes: ['assetId'], orders: ['ASC'] },
        ],
    },
    // ...existing code...
    {
        collectionId: 'tasks',
        name: 'Tasks',
        attributes: [
            { key: 'name', type: 'string', size: 255, required: true },
            { key: 'description', type: 'string', size: 1000, required: false },
            { key: 'status', type: 'string', size: 50, required: true, default: 'todo' },
            { key: 'projectId', type: 'string', size: 255, required: false },
            { key: 'ownerId', type: 'string', size: 255, required: true },
        ],
        indexes: [
            { key: 'by_owner', type: 'key', attributes: ['ownerId'], orders: ['ASC'] },
            { key: 'by_project', type: 'key', attributes: ['projectId'], orders: ['ASC'] },
            { key: 'by_status', type: 'key', attributes: ['status'], orders: ['ASC'] },
        ],
    },
    {
        collectionId: 'user_settings',
        name: 'User Settings',
        attributes: [
            { key: 'userId', type: 'string', size: 255, required: true },
            { key: 'autoSave', type: 'boolean', required: false },
            { key: 'showSaveNotifications', type: 'boolean', required: false },
            { key: 'automationInterval', type: 'integer', required: false },
            { key: 'backgroundColor', type: 'string', size: 50, required: false },
            { key: 'buttonColor', type: 'string', size: 50, required: false },
            { key: 'fontFamily', type: 'string', size: 100, required: false },
            // User Management: Default Templates & Blockierung
            { key: 'defaultTemplates', type: 'string', size: 10000, required: false }, // JSON array of template IDs
            { key: 'isBlocked', type: 'boolean', required: false, default: false },
            { key: 'blockUntil', type: 'datetime', required: false },
        ],
        indexes: [
            { key: 'by_user', type: 'unique', attributes: ['userId'], orders: ['ASC'] },
        ],
    },
    {
        collectionId: 'user_asset_assignments',
        name: 'User Asset Assignments',
        attributes: [
            { key: 'userId', type: 'string', size: 255, required: true },
            { key: 'moduleId', type: 'string', size: 255, required: true },
            { key: 'assignedAt', type: 'datetime', required: false },
            { key: 'assignedBy', type: 'string', size: 255, required: false },
            { key: 'isActive', type: 'boolean', required: true, default: true },
        ],
        indexes: [
            { key: 'by_user', type: 'key', attributes: ['userId'], orders: ['ASC'] },
            { key: 'by_module', type: 'key', attributes: ['moduleId'], orders: ['ASC'] },
            { key: 'by_user_module', type: 'unique', attributes: ['userId', 'moduleId'], orders: ['ASC', 'ASC'] },
            { key: 'by_active', type: 'key', attributes: ['isActive'], orders: ['ASC'] },
        ],
    },
    {
        collectionId: 'editor_library_config',
        name: 'Editor Library Config',
        attributes: [
            { key: 'categoryName', type: 'string', size: 255, required: true },
            { key: 'visibleInEditors', type: 'string', size: 50, required: true, array: true },
        ],
        indexes: [
            { key: 'by_category', type: 'key', attributes: ['categoryName'], orders: ['ASC'] },
        ],
    },
    {
        collectionId: 'ENTITY_STATS',
        name: 'Entity Stats',
        attributes: [
            { key: 'entityId', type: 'string', size: 255, required: true },
            { key: 'modId', type: 'string', size: 255, required: true },
            { key: 'statKey', type: 'string', size: 255, required: true },
            { key: 'value', type: 'double', required: true },
            { key: 'lastUpdated', type: 'datetime', required: true },
        ],
        indexes: [
            { key: 'by_entity', type: 'key', attributes: ['entityId', 'statKey'], orders: ['ASC', 'ASC'] },
        ],
    },
    {
        collectionId: 'CALCULATED_STATS',
        name: 'Calculated Stats',
        attributes: [
            { key: 'entityId', type: 'string', size: 255, required: true },
            { key: 'modId', type: 'string', size: 255, required: true },
            { key: 'statKey', type: 'string', size: 255, required: true },
            { key: 'value', type: 'double', required: true },
            { key: 'calculationNodeId', type: 'string', size: 255, required: true },
            { key: 'lastCalculated', type: 'datetime', required: true },
        ],
        indexes: [
            { key: 'by_entity', type: 'key', attributes: ['entityId', 'statKey'], orders: ['ASC', 'ASC'] },
        ],
    },
    {
        collectionId: 'STAT_SCHEMAS',
        name: 'Stat Schemas',
        attributes: [
            { key: 'modId', type: 'string', size: 255, required: true },
            { key: 'templateId', type: 'string', size: 255, required: true },
            { key: 'statKey', type: 'string', size: 255, required: true },
            { key: 'label', type: 'string', size: 255, required: true },
            { key: 'min', type: 'double', required: true },
            { key: 'max', type: 'double', required: true },
            { key: 'defaultValue', type: 'double', required: true },
            { key: 'category', type: 'string', size: 255, required: true },
        ],
        indexes: [
            { key: 'by_mod', type: 'key', attributes: ['modId', 'statKey'], orders: ['ASC', 'ASC'] },
        ],
    }
];

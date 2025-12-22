import { databases } from './appwrite-client';
import { ID, Permission, Role } from 'node-appwrite';

const DATABASE_ID = 'gameforge-db';
const COLLECTION_ID = 'widgets';

async function upsertWidget(docId: string, data: any) {
    const permissions = [
        Permission.read(Role.any()),
        Permission.update(Role.any()),
        Permission.delete(Role.any())
    ];

    try {
        // Try update first (document with fixed id)
        // Pass permissions to ensure they are set/updated
        await databases.updateDocument(DATABASE_ID, COLLECTION_ID, docId, data, permissions);
        console.log(`Updated widget: ${docId}`);
    } catch (err: any) {
        if (err?.code === 404) {
            // Create with fixed id if not exists
            await databases.createDocument(DATABASE_ID, COLLECTION_ID, docId, data, permissions);
            console.log(`Created widget: ${docId}`);
        } else {
            console.error(`Error upserting ${docId}:`, err);
        }
    }
}

const snakeBoardManifest = {
    id: 'snake-board',
    name: 'Snake Board',
    description: 'Renders the Snake game grid and handles game state visualization.',
    category: 'Game Components',
    properties: [
        { name: 'gridSize', type: 'number', label: 'Grid Size', defaultValue: 20, description: 'Number of cells in width and height.' },
        { name: 'cellSize', type: 'number', label: 'Cell Size (px)', defaultValue: 20, description: 'Size of each cell in pixels.' },
        { name: 'snakeColor', type: 'color', label: 'Snake Color', defaultValue: '#4CAF50', description: 'Color of the snake.' },
        { name: 'foodColor', type: 'color', label: 'Food Color', defaultValue: '#FF5722', description: 'Color of the food.' },
        { name: 'backgroundColor', type: 'color', label: 'Background Color', defaultValue: '#222222', description: 'Background color of the board.' }
    ],
    styles: {},
    version: '1.0.0',
    author: 'GameForge Studio'
};

const displayNodeValueManifest = {
    id: 'display-node-value',
    name: 'Display Node Value',
    description: 'Generic widget to display ANY numeric or string value from Logic Graph nodes. Use for stats, calculations, timers, quest progress, or any node output.',
    category: 'Layout',
    properties: [
        { name: 'nodeId', type: 'string', label: 'Node ID', defaultValue: '', description: 'ID of the Logic Graph node providing the value to display.' },
        { name: 'label', type: 'string', label: 'Label', defaultValue: 'Value', description: 'Label text displayed above the value (e.g., "Health", "Gold", "Progress").' },
        { name: 'unit', type: 'string', label: 'Unit', defaultValue: '', description: 'Unit displayed after the value (e.g., "HP", "%", "Gold", "sec").' },
        { name: 'showLabel', type: 'boolean', label: 'Show Label', defaultValue: true, description: 'Display the label text above the value.' },
        { name: 'showUnit', type: 'boolean', label: 'Show Unit', defaultValue: false, description: 'Display the unit text after the value.' },
        { name: 'decimalPlaces', type: 'number', label: 'Decimal Places', defaultValue: 0, description: 'Number of decimal places for numeric values (0 = integers only).' },
        { name: 'enableCollisionDetection', type: 'boolean', label: 'Collision Detection', category: 'Advanced', defaultValue: false, description: 'Verhindert Überlappung mit anderen Widgets beim Drag & Drop' }
    ],
    styles: {
        sizing: [
            { name: 'width', type: 'string', label: 'Width', defaultValue: 'auto', description: 'The width of the display container.' },
            { name: 'minWidth', type: 'string', label: 'Min Width', defaultValue: '120px', description: 'Minimum width of the container.' }
        ],
        colors: [
            { name: 'backgroundColor', type: 'color', label: 'Background Color', defaultValue: '#252526', description: 'Background color of the container.' },
            { name: 'textColor', type: 'color', label: 'Text Color', defaultValue: '#eeeeee', description: 'Color of the value text.' },
            { name: 'labelColor', type: 'color', label: 'Label Color', defaultValue: '#aaaaaa', description: 'Color of the label text.' }
        ],
        typography: [
            { name: 'fontSize', type: 'number', label: 'Value Font Size (px)', defaultValue: 24, description: 'Font size of the value.' },
            { name: 'fontWeight', type: 'select', label: 'Value Font Weight', defaultValue: 'bold', options: ['normal', 'bold', '600', '700', '800'], description: 'Font weight of the value.' },
            { name: 'labelFontSize', type: 'number', label: 'Label Font Size (px)', defaultValue: 14, description: 'Font size of the label.' }
        ]
    }
};

async function main() {
    const manifests = [snakeBoardManifest, displayNodeValueManifest];

    for (const w of manifests) {
        const payload: Record<string, any> = {
            name: w.name,
            description: w.description || '',
            category: w.category,
        };
        payload.config = JSON.stringify({ properties: w.properties ?? [], styles: w.styles ?? {} });

        await upsertWidget(w.id, payload);
    }

    console.log('Custom widget seeding finished.');
}

main().catch((e) => {
    console.error('Fatal error while syncing widgets:', e);
    process.exit(1);
});

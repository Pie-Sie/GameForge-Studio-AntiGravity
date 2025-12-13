/**
 * Script zum automatischen Hinzufügen von NODE_MANIFEST + NodeRegistry.register zu allen Nodes
 * Wird manuell ausgeführt, nicht automatisiert
 */

import * as fs from 'fs';
import * as path from 'path';

const NODES_DIR = path.join(process.cwd(), 'src', 'core', 'graph', 'nodes');

interface NodeManifestTemplate {
  type: string;
  name: string;
  category: 'Event' | 'Action' | 'Data' | 'Logic' | 'Math';
  description: string;
  ports: {
    inputs: Array<{ id: string; name: string; dataType: string }>;
    outputs: Array<{ id: string; name: string; dataType: string }>;
  };
}

const NODE_MANIFESTS: Record<string, NodeManifestTemplate> = {
  'CalculateStatNode': {
    type: 'CalculateStatNode',
    name: 'Calculate Stat',
    category: 'Data',
    description: 'Calculates stat values with base, modifier, and max values. Outputs current, max, percentage, and formatted text.',
    ports: {
      inputs: [
        { id: 'exec_in', name: 'Execute', dataType: 'flow' },
        { id: 'base_value', name: 'Base Value', dataType: 'number' },
        { id: 'max_value', name: 'Max Value', dataType: 'number' },
        { id: 'modifier', name: 'Modifier', dataType: 'number' }
      ],
      outputs: [
        { id: 'exec_out', name: 'Then', dataType: 'flow' },
        { id: 'current_value', name: 'Current Value', dataType: 'number' },
        { id: 'max_value_out', name: 'Max Value', dataType: 'number' },
        { id: 'percentage', name: 'Percentage', dataType: 'number' },
        { id: 'display_text', name: 'Display Text', dataType: 'string' }
      ]
    }
  },
  'CreateTaskNode': {
    type: 'CreateTaskNode',
    name: 'Create Task',
    category: 'Action',
    description: 'Creates a new task in the database with title, description, priority, and status.',
    ports: {
      inputs: [
        { id: 'exec_in', name: 'Execute', dataType: 'flow' },
        { id: 'title', name: 'Title', dataType: 'string' },
        { id: 'description', name: 'Description', dataType: 'string' },
        { id: 'priority', name: 'Priority', dataType: 'string' },
        { id: 'status', name: 'Status', dataType: 'string' }
      ],
      outputs: [
        { id: 'exec_out', name: 'Then', dataType: 'flow' },
        { id: 'task_id', name: 'Task ID', dataType: 'string' },
        { id: 'success', name: 'Success', dataType: 'boolean' },
        { id: 'error', name: 'Error', dataType: 'string' }
      ]
    }
  },
  'IfElseNode': {
    type: 'IfElseNode',
    name: 'If/Else',
    category: 'Logic',
    description: 'Control flow node that branches execution based on a boolean condition.',
    ports: {
      inputs: [
        { id: 'flow_in', name: 'Execute', dataType: 'flow' },
        { id: 'condition_in', name: 'Condition', dataType: 'boolean' }
      ],
      outputs: [
        { id: 'flow_true_out', name: 'True', dataType: 'flow' },
        { id: 'flow_false_out', name: 'False', dataType: 'flow' }
      ]
    }
  },
  'AddNode': {
    type: 'AddNode',
    name: 'Add',
    category: 'Math',
    description: 'Math node that performs addition on two number inputs.',
    ports: {
      inputs: [
        { id: 'a_in', name: 'A', dataType: 'number' },
        { id: 'b_in', name: 'B', dataType: 'number' }
      ],
      outputs: [
        { id: 'result_out', name: 'Result', dataType: 'number' }
      ]
    }
  },
  'LogoutNode': {
    type: 'LogoutNode',
    name: 'Logout',
    category: 'Action',
    description: 'Action node that logs out the current user via EventBus. SuperAdmin-only.',
    ports: {
      inputs: [
        { id: 'exec_in', name: 'Execute', dataType: 'flow' }
      ],
      outputs: [
        { id: 'exec_out', name: 'Then', dataType: 'flow' },
        { id: 'success_out', name: 'Success', dataType: 'boolean' },
        { id: 'error_out', name: 'Error', dataType: 'string' }
      ]
    }
  },
  'OnKeyPressEventNode': {
    type: 'OnKeyPressEventNode',
    name: 'On Key Press',
    category: 'Event',
    description: 'Event node that triggers when a specific keyboard key is pressed.',
    ports: {
      inputs: [
        { id: 'key_in', name: 'Key', dataType: 'string' }
      ],
      outputs: [
        { id: 'flow_out', name: 'On Press', dataType: 'flow' }
      ]
    }
  }
};

function generateManifestBlock(manifest: NodeManifestTemplate): string {
  return `
// ============================================================================
// NODE MANIFEST (Self-Manifest System)
// ============================================================================

export const NODE_MANIFEST: NodeManifest = {
    type: '${manifest.type}',
    name: '${manifest.name}',
    category: '${manifest.category}',
    description: '${manifest.description}',
    ports: {
        inputs: [
${manifest.ports.inputs.map(p => `            { id: '${p.id}', name: '${p.name}', dataType: '${p.dataType}' }`).join(',\n')}
        ],
        outputs: [
${manifest.ports.outputs.map(p => `            { id: '${p.id}', name: '${p.name}', dataType: '${p.dataType}' }`).join(',\n')}
        ]
    },
    version: '1.0.0',
    author: 'GameForge Studio'
};

// Auto-Register Node
NodeRegistry.register(NODE_MANIFEST, ${manifest.type});`;
}

function addImportsIfMissing(content: string): string {
  const hasNodeManifestImport = content.includes("import { NodeManifest }");
  const hasNodeRegistryImport = content.includes("import { NodeRegistry }");
  
  if (hasNodeManifestImport && hasNodeRegistryImport) {
    return content;
  }
  
  // Find last import line
  const lines = content.split('\n');
  let lastImportIndex = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim().startsWith('import ')) {
      lastImportIndex = i;
    }
  }
  
  // Insert imports after last import
  const imports = [];
  if (!hasNodeManifestImport) {
    imports.push("import { NodeManifest } from '../../types/SelfManifest';");
  }
  if (!hasNodeRegistryImport) {
    imports.push("import { NodeRegistry } from '../../services/NodeRegistry';");
  }
  
  lines.splice(lastImportIndex + 1, 0, ...imports);
  return lines.join('\n');
}

function processNodeFile(filename: string): void {
  const filepath = path.join(NODES_DIR, filename);
  const nodeName = filename.replace('.ts', '');
  
  // Skip CounterNode (already done)
  if (nodeName === 'CounterNode') {
    console.log(`⏭️  Skipping ${nodeName} (already has manifest)`);
    return;
  }
  
  const manifest = NODE_MANIFESTS[nodeName];
  if (!manifest) {
    console.log(`⚠️  No manifest template for ${nodeName}`);
    return;
  }
  
  let content = fs.readFileSync(filepath, 'utf8');
  
  // Check if manifest already exists
  if (content.includes('NODE_MANIFEST')) {
    console.log(`✅ ${nodeName} already has manifest`);
    return;
  }
  
  // Add imports
  content = addImportsIfMissing(content);
  
  // Add manifest at end
  const manifestBlock = generateManifestBlock(manifest);
  content = content.trimEnd() + '\n' + manifestBlock + '\n';
  
  fs.writeFileSync(filepath, content, 'utf8');
  console.log(`✅ Added manifest to ${nodeName}`);
}

function main() {
  console.log('🚀 Adding NODE_MANIFEST to all nodes...\n');
  
  const files = fs.readdirSync(NODES_DIR).filter(f => f.endsWith('.ts'));
  
  for (const file of files) {
    processNodeFile(file);
  }
  
  console.log('\n✅ Done!');
}

main();

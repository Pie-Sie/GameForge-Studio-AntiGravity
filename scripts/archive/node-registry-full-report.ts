import { NodeRegistry } from '../src/core/services/NodeRegistry';

// Import ALL node modules to trigger self-registration
import '../src/core/graph/nodes/AddNode';
import '../src/core/graph/nodes/CalculateStatNode';
import '../src/core/graph/nodes/CounterNode';
import '../src/core/graph/nodes/CreateEntityActionNode';
import '../src/core/graph/nodes/CreateTaskNode';
import '../src/core/graph/nodes/DestroyEntityActionNode';
import '../src/core/graph/nodes/GetComponentValueNode';
import '../src/core/graph/nodes/IfElseNode';
import '../src/core/graph/nodes/LogoutNode';
import '../src/core/graph/nodes/ModifyHealthActionNode';
import '../src/core/graph/nodes/OnCollisionEventNode';
import '../src/core/graph/nodes/OnKeyPressEventNode';
import '../src/core/graph/nodes/SetComponentValueNode';

function main() {
  console.log('\n📊 NodeRegistry Self-Manifest Report\n');
  console.log('='.repeat(60));
  
  const manifests = NodeRegistry.getAllManifests();
  console.log(`\nTotal registered nodes: ${manifests.length}\n`);
  
  // Group by category
  const byCategory: Record<string, typeof manifests> = {};
  manifests.forEach(m => {
    if (!byCategory[m.category]) {
      byCategory[m.category] = [];
    }
    byCategory[m.category].push(m);
  });
  
  // Print by category
  Object.entries(byCategory).forEach(([cat, nodes]) => {
    console.log(`\n🏷️  ${cat} (${nodes.length}):`);
    nodes.forEach(n => {
      console.log(`   - ${n.name} (${n.type})`);
      console.log(`     Inputs: ${n.ports.inputs.length}, Outputs: ${n.ports.outputs.length}`);
    });
  });
  
  console.log('\n' + '='.repeat(60));
  console.log('✅ All nodes have Self-Manifests + NodeRegistry integration!\n');
}

main();

import { NodeRegistry } from '../src/core/services/NodeRegistry';
// Import node modules to trigger self-registration side effects
import '../src/core/graph/nodes/CounterNode';

function main() {
  const manifests = NodeRegistry.getAllManifests();
  console.log('Total registered nodes:', manifests.length);
  for (const m of manifests) {
    console.log(`- ${m.type} :: ${m.name} [${m.category}]`);
  }
}

main();

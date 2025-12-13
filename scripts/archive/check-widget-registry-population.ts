import { WidgetRegistry } from '../src/core/services/WidgetRegistry';

// Import a representative subset of widgets to trigger self-registration
import '../src/core/ui/widgets/ProgressBarWidget';
import '../src/core/ui/widgets/PercentageDisplayWidget';
import '../src/core/ui/widgets/HeadingWidget';
import '../src/core/ui/widgets/ImageWidget';
import '../src/core/ui/widgets/SpacerWidget';

function printRegistry() {
  const entries = WidgetRegistry.getAll();
  console.log('=== WIDGET REGISTRY POPULATION CHECK ===');
  console.log(`Total registered widgets: ${entries.length}`);
  for (const e of entries) {
    console.log(`- ${e.manifest.id} | ${e.manifest.name} | category=${e.manifest.category}`);
  }
  console.log('=== END CHECK ===');
}

printRegistry();

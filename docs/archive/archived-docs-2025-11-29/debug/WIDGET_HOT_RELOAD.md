# Widget Hot-Reload System Documentation

## Overview

The Widget Hot-Reload System enables live widget development without full page refresh, dramatically improving the Template Admin development experience. The system preserves widget state during code changes and integrates with Vite's Hot Module Replacement (HMR) API.

## Architecture

### Core Components

#### 1. WidgetStateManager
- **Purpose**: Preserves widget state during hot-reload cycles
- **File**: `src/core/dev/WidgetStateManager.ts`
- **Features**:
  - Widget state caching with automatic cleanup
  - Memory management with 5-minute expiration
  - Statistics tracking for debugging
  - State serialization/deserialization

#### 2. HotReloadManager
- **Purpose**: Orchestrates widget hot-reload process
- **File**: `src/core/dev/HotReloadManager.ts`
- **Features**:
  - Widget watching and reload coordination
  - Callback system for reload events
  - Error recovery and fallback mechanisms
  - Integration with UIEditorPanel component registry

#### 3. ViteHMRIntegration
- **Purpose**: Bridges Vite's HMR API with our hot-reload system
- **File**: `src/core/dev/ViteHMRIntegration.ts`
- **Features**:
  - File pattern matching for widget files
  - HMR event handling and propagation
  - Development environment detection

## Integration Points

### UIEditorPanel Integration
The UIEditorPanel automatically enables hot-reload in development:

```typescript
// Hot-reload initialization in UIEditorPanel
useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
        const hotReloadManager = HotReloadManager.getInstance();
        hotReloadManager.enable();
        
        // Register callback for widget updates
        hotReloadManager.onReload((widgetId, component) => {
            updateWidgetComponent(widgetId, component);
            onLayoutChange(prevLayout => [...prevLayout]);
        });
        
        // Watch all existing widgets
        Object.keys(componentRegistry).forEach(widgetId => {
            hotReloadManager.watchWidget(widgetId, componentRegistry[widgetId]);
        });
    }
}, []);
```

### Application Initialization
Hot-reload is initialized in the main application:

```typescript
// In index.tsx
import { initViteHMR } from './src/core/dev/ViteHMRIntegration';

useEffect(() => {
    // Initialize Vite HMR for widget hot-reload
    initViteHMR();
}, []);
```

## Usage

### For Template Admin Developers

1. **Automatic Setup**: Hot-reload is automatically enabled in development mode
2. **Live Updates**: Save widget files to see instant updates without losing state
3. **Error Recovery**: Failed reloads automatically attempt recovery

### For System Developers

#### Watching Widgets
```typescript
const hotReloadManager = HotReloadManager.getInstance();
hotReloadManager.enable();

// Watch a widget for changes
hotReloadManager.watchWidget('my-widget', MyWidgetComponent);
```

#### State Preservation
```typescript
const stateManager = WidgetStateManager.getInstance();
stateManager.enable();

// Preserve widget state before reload
stateManager.preserveState('widget-instance-id', widgetState);

// Restore state after reload
const restoredState = stateManager.restoreState('widget-instance-id');
```

#### Reload Callbacks
```typescript
// Register for reload events
hotReloadManager.onReload((widgetId, newComponent) => {
    console.log(`Widget ${widgetId} reloaded`);
    updateComponentRegistry(widgetId, newComponent);
});

// Register for error events
hotReloadManager.onError((widgetId, error) => {
    console.error(`Widget ${widgetId} reload failed:`, error);
});
```

## Configuration

### Hot-Reload Config
```typescript
interface HotReloadConfig {
    enabled: boolean;           // Enable/disable hot-reload
    watchPatterns: string[];    // File patterns to watch
    reloadDelay: number;        // Delay before reload (ms)
    preserveState: boolean;     // Enable state preservation
    errorRecovery: boolean;     // Enable error recovery
}
```

### Vite HMR Config
```typescript
interface ViteHMRConfig {
    acceptPattern: string[];        // Patterns for HMR accept
    reloadPattern: string[];        // Patterns requiring full reload
    preserveLocalState: boolean;    // Preserve local component state
}
```

## DevTools Integration

The system exposes developer tools in the browser console:

```javascript
// Available in development mode
window.__GAMEFORGE_HOT_RELOAD__

// Commands
__GAMEFORGE_HOT_RELOAD__.enable()           // Enable hot-reload
__GAMEFORGE_HOT_RELOAD__.disable()          // Disable hot-reload
__GAMEFORGE_HOT_RELOAD__.reloadWidget(id)   // Manually reload widget
__GAMEFORGE_HOT_RELOAD__.getStats()         // Get performance stats
__GAMEFORGE_HOT_RELOAD__.getEvents()        // Get reload event history
__GAMEFORGE_HOT_RELOAD__.clearEvents()      // Clear event history
```

## Performance Characteristics

### Reload Performance
- **Target**: <500ms reload time for typical widgets
- **Measurement**: Automatic timing of reload operations
- **Optimization**: Minimal component tree updates

### Memory Management
- **State Cache**: 5-minute expiration for unused states
- **Event History**: Limited to 100 recent events
- **Cleanup**: Automatic cleanup on component unmount

### Statistics Tracking
```typescript
interface HotReloadStats {
    isEnabled: boolean;
    watchedWidgets: number;
    totalReloads: number;
    successfulReloads: number;
    failedReloads: number;
    averageReloadTime: number;
    stateManagerStats: any;
}
```

## Error Handling

### Error Recovery
1. **Automatic Recovery**: Failed reloads attempt fallback mechanisms
2. **State Preservation**: Previous working state is maintained on errors
3. **User Notification**: Error events are logged and exposed to callbacks

### Common Error Scenarios
- **Compilation Errors**: TypeScript/syntax errors in widget files
- **Runtime Errors**: Errors during component initialization
- **State Restoration Errors**: Invalid or corrupted state data

## File Structure

```
src/core/dev/
├── WidgetStateManager.ts      # State preservation system
├── HotReloadManager.ts        # Hot-reload orchestration
├── ViteHMRIntegration.ts      # Vite HMR bridge
└── tests.ts                   # Comprehensive test suite

src/core/ui/
├── UIEditorPanel.tsx          # UI integration point
└── widgets/                   # Hot-reloadable widgets
    ├── TaskListWidget.tsx
    ├── ClickCounterWidget.tsx
    └── ...

Tasks/
└── 247-widget-hot-reload.md   # Task specification

docs/debug/
└── WIDGET_HOT_RELOAD.md       # This documentation file
```

## Testing

The system includes comprehensive tests:

### Test Coverage
- Singleton pattern verification
- State preservation/restoration
- Widget watching and reload
- Callback system functionality
- Error handling and recovery
- Performance statistics

### Running Tests
```bash
# Run specific test
npm test -- 247-widget-hot-reload

# Run all development tests  
npm run test:dev
```

## Development Guidelines

### Widget Development
1. **State Structure**: Keep widget state serializable
2. **Side Effects**: Clean up side effects in useEffect cleanup
3. **Performance**: Minimize heavy computations in render

### Hot-Reload Best Practices
1. **State Design**: Design for state preservation
2. **Error Boundaries**: Use React error boundaries for graceful failures
3. **Testing**: Test widgets in both cold and hot-reload scenarios

## Troubleshooting

### Common Issues

#### Hot-reload not triggering
- Check development mode: `process.env.NODE_ENV === 'development'`
- Verify file patterns match watched patterns
- Check console for HMR registration messages

#### State not preserved
- Ensure widget implements state preservation hooks
- Check state serialization compatibility
- Verify widget instance ID consistency

#### Performance issues
- Monitor reload timing with DevTools stats
- Check for memory leaks in state cache
- Verify cleanup on widget unmount

### Debug Information
```javascript
// Check system status
console.log(window.__GAMEFORGE_HOT_RELOAD__.getStats());

// Monitor reload events
window.__GAMEFORGE_HOT_RELOAD__.getEvents().forEach(e => 
    console.log(`${e.timestamp}: ${e.type} - ${e.message}`)
);
```

## Future Enhancements

### Planned Features
1. **CSS Hot-Reload**: Live styling updates
2. **Asset Hot-Reload**: Image/resource updates without refresh
3. **Multi-Widget Reload**: Batch reload of related widgets
4. **Advanced State Diffing**: Intelligent state preservation

### Integration Opportunities
1. **Visual Studio Code Extension**: IDE integration for hot-reload
2. **Browser Extension**: Enhanced DevTools for widget development
3. **Performance Profiler**: Detailed reload performance analysis
4. **State Inspector**: Visual state debugging tools

## Conclusion

The Widget Hot-Reload System significantly improves Template Admin development workflow by enabling live widget updates with state preservation. The system is designed for reliability, performance, and ease of use, making it an essential tool for efficient widget development in the GameForge Studio environment.
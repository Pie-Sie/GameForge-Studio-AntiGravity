"""
Script to wrap all console.log calls with DEBUG flags
"""
import os
import re

files_to_clean = [
    'src/core/services/logicgraph/ServiceLifecycleManager.ts',
    'src/core/services/logicgraph/CanvasSessionService.ts',
    'src/core/services/LauncherAuthService.ts',
    'src/core/ui/logic-graph/hooks/useLogicGraphLifecycle.ts',
    'src/core/ui/logic-graph/LogicGraphNodePalette.tsx',
    'src/core/ui/logic-graph/LogicGraphContext.tsx',
    'src/core/ui/MainViewTabs.tsx',
    'src/core/graph/Graph.ts',
    'src/core/services/logicgraph/NodeCreationService.ts',
    'src/core/services/logicgraph/LayerLibraryService.ts',
]

def wrap_console_logs(file_path):
    """Wrap console.log with DEBUG() check"""
    if not os.path.exists(file_path):
        print(f'SKIP: {file_path} (not found)')
        return 0
    
    with open(file_path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Find DEBUG() function definition
    has_debug = 'const DEBUG = ()' in content or 'DEBUG()' in content
    
    if not has_debug:
        print(f'SKIP: {file_path} (no DEBUG function)')
        return 0
    
    # Count replacements
    count = 0
    lines = content.split('\n')
    new_lines = []
    
    for line in lines:
        # Check if line has console.log (not already wrapped)
        if 'console.log(' in line and 'if (DEBUG())' not in line and 'if(DEBUG())' not in line:
            # Get indentation
            indent = len(line) - len(line.lstrip())
            spaces = ' ' * indent
            
            # Wrap with DEBUG
            new_lines.append(f'{spaces}if (DEBUG()) {line.strip()}')
            count += 1
        else:
            new_lines.append(line)
    
    if count > 0:
        # Write back
        with open(file_path, 'w', encoding='utf-8') as f:
            f.write('\n'.join(new_lines))
        print(f'✅ {file_path}: {count} logs wrapped')
    else:
        print(f'OK: {file_path}: already clean')
    
    return count

total = 0
for file_path in files_to_clean:
    total += wrap_console_logs(file_path)

print(f'\n✅ Total: {total} console.log calls wrapped with DEBUG()')


import os
import re

def check_imports():
    root_dir = 'src'
    # Regex to find default imports: import Word from '...DatabaseConfigService' (no braces)
    # This also excludes 'import type' if structured correctly, but basic check is fine
    regex_config = re.compile(r'import\s+(?!Type)(?!\{)\w+\s+from\s+[\'"].*DatabaseConfigService[\'"]')
    
    print("Searching for invalid default imports...")
    
    for subdir, dirs, files in os.walk(root_dir):
        for file in files:
            if file.endswith('.ts') or file.endswith('.tsx'):
                path = os.path.join(subdir, file)
                try:
                    with open(path, 'r', encoding='utf-8') as f:
                        content = f.read()
                        
                        if regex_config.search(content):
                            print(f'FOUND (Config): {path}')
                            for line in content.splitlines():
                                if 'DatabaseConfigService' in line and 'import' in line and '{' not in line:
                                    print(f'  >> {line.strip()}')

                        if 'import DatabaseContextManager from' in content:
                             print(f'FOUND (Context): {path}')
                             for line in content.splitlines():
                                if 'DatabaseContextManager' in line and 'import' in line and '{' not in line:
                                    print(f'  >> {line.strip()}')

                except Exception as e:
                    print(f"Error reading {path}: {e}")

if __name__ == '__main__':
    check_imports()

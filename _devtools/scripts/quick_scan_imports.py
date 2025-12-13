
import os
import re

def check_imports():
    root_dir = 'src'
    # Pattern: import Word from '...DatabaseConfigService' (no braces)
    # Negative lookahead (?!.*\{) ensures no opening brace is on the line before 'from'
    # This is a simple line-based check which is faster and safer for this specific error
    
    print("Searching for invalid default imports...")
    
    target_services = ['DatabaseConfigService', 'DatabaseContextManager']
    
    for subdir, dirs, files in os.walk(root_dir):
        for file in files:
            if file.endswith('.ts') or file.endswith('.tsx'):
                path = os.path.join(subdir, file)
                try:
                    with open(path, 'r', encoding='utf-8') as f:
                        lines = f.readlines()
                        for i, line in enumerate(lines):
                            line = line.strip()
                            if line.startswith('import ') and 'from' in line:
                                for service in target_services:
                                    if service in line and '{' not in line and '*' not in line:
                                        print(f"FOUND: {file}:{i+1}")
                                        print(f"  Line: {line}")
                except Exception as e:
                    pass

if __name__ == '__main__':
    check_imports()

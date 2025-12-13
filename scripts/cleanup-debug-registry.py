#!/usr/bin/env python3
"""
Bereinigt DEBUG_TRIGGER_REGISTRY.json von Extra-Services die nicht im Code existieren
"""
import json
import sys

# Services die entfernt werden müssen (nicht im DataflowServiceRegistry.ts)
EXTRA_SERVICES = [
    'appwrite-user-service', 'auth-service-client', 'auth-service-server',
    'connection', 'db-service', 'ecs-game-loop', 'execution-context',
    'graph', 'graph-interpreter', 'graph-validator', 'modules-service',
    'node-base', 'node-factory', 'project-service', 'roles-service',
    'server-types', 'tasks-service', 'users-service'
]

def main():
    # Load JSON
    with open('docs/architecture/DEBUG_TRIGGER_REGISTRY_TEMP.json', 'r', encoding='utf-8') as f:
        data = json.load(f)
    
    # Track removals
    removed = []
    sections = data['debug_modules']['DataflowDebugging']
    
    # Remove extra services from all sections
    for section_name, section_data in sections.items():
        if section_name == 'flags' or not isinstance(section_data, dict):
            continue
        
        for service_id in EXTRA_SERVICES:
            if service_id in section_data:
                del section_data[service_id]
                removed.append(f"{section_name}.{service_id}")
                print(f"❌ Removed: {service_id} from {section_name}")
    
    # Count remaining services
    total_services = 0
    for section_name, section_data in sections.items():
        if section_name == 'flags' or not isinstance(section_data, dict):
            continue
        total_services += len(section_data)
    
    # Update statistics
    if 'statistics' not in data:
        data['statistics'] = {}
    
    data['statistics']['totalServices'] = total_services
    data['statistics']['totalDebugFlags'] = total_services
    
    print(f"\n📊 Total services now: {total_services}")
    
    # Save cleaned JSON
    with open('docs/architecture/DEBUG_TRIGGER_REGISTRY.json', 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    
    print(f"\n✅ Removed {len(removed)} extra services")
    print(f"✅ Saved to DEBUG_TRIGGER_REGISTRY.json")

if __name__ == '__main__':
    main()

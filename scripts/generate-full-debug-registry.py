#!/usr/bin/env python3
"""
Generiert vollständige DEBUG_TRIGGER_REGISTRY.json mit allen 116 Services
"""
import json
import re

def parse_service_definitions(ts_file_path):
    """Extrahiert alle Service-Definitionen aus DataflowServiceRegistry.ts"""
    with open(ts_file_path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Regex Pattern für Service-Einträge
    pattern = r"{\s*id:\s*'([^']+)',\s*name:\s*'([^']+)',\s*filePath:\s*'([^']+)',\s*category:\s*'([^']+)'[^}]*logPrefixes:\s*\['([^']+)'\]"
    
    services = {}
    for match in re.finditer(pattern, content):
        service_id = match.group(1)
        if service_id != '__default__':
            services[service_id] = {
                'name': match.group(2),
                'filePath': match.group(3),
                'category': match.group(4),
                'logPrefix': match.group(5)
            }
    
    return services

def categorize_services(services):
    """Gruppiert Services nach Section für JSON-Struktur"""
    sections = {
        'ecs_core_services': {},
        'graph_engine_services': {},
        'core_services': {},
        'ui_components': {},
        'debug_services': {},
        'data_services': {},
        'rendering_services': {},
        'library_services': {},
        'server_services': {},
        'react_hooks': {},
        'utility_services': {}
    }
    
    for service_id, service_data in services.items():
        category = service_data['category']
        name = service_data['name']
        log_prefix = service_data['logPrefix']
        file_path = service_data['filePath']
        
        # Erstelle Service-Entry
        entry = {
            'trigger_command': f"window.DataflowRegistry.triggerService('{service_id}')",
            'expected_log': f"{log_prefix} 🎯 One-shot triggered",
            'description': f"{name} - {file_path}"
        }
        
        # Zuordnung zu Sections basierend auf Category
        if category == 'ecs':
            sections['ecs_core_services'][service_id] = entry
        elif category == 'graph':
            sections['graph_engine_services'][service_id] = entry
        elif category == 'services':
            sections['core_services'][service_id] = entry
        elif category == 'ui':
            # Unterscheide zwischen Panels/Widgets und Hooks
            if service_id.startswith('hook-'):
                sections['react_hooks'][service_id] = entry
            else:
                sections['ui_components'][service_id] = entry
        elif category == 'debug':
            sections['debug_services'][service_id] = entry
        elif category == 'data':
            sections['data_services'][service_id] = entry
        elif category == 'rendering':
            sections['rendering_services'][service_id] = entry
        elif category == 'library':
            sections['library_services'][service_id] = entry
            entry['expected_log'] = f"{log_prefix} 🎯 MODULE-LEVEL TRIGGERED"
        elif category == 'server':
            sections['server_services'][service_id] = entry
        elif category == 'utils':
            sections['utility_services'][service_id] = entry
        elif category == 'runtime':
            sections['utility_services'][service_id] = entry
            entry['expected_log'] = f"{log_prefix} 🎯 MODULE-LEVEL TRIGGERED"
    
    return sections

def generate_debug_flags(services):
    """Generiert Debug-Flag-Liste"""
    flags = []
    for service_id, service_data in services.items():
        # Konvertiere id zu FLAG_NAME Format
        flag_name = '__DEBUG_' + service_id.upper().replace('-', '_') + '__'
        flags.append(flag_name)
    
    return sorted(flags)

def main():
    print("🔧 Generating complete DEBUG_TRIGGER_REGISTRY.json...")
    
    # Parse Services
    ts_file = 'src/core/ui/admin/dataflow-debugging/DataflowServiceRegistry.ts'
    services = parse_service_definitions(ts_file)
    print(f"   Extracted {len(services)} services")
    
    # Kategorisiere
    sections = categorize_services(services)
    
    # Zähle Services pro Section
    section_counts = {k: len(v) for k, v in sections.items() if v}
    total_services = sum(section_counts.values())
    
    # Generiere Flags
    flags = generate_debug_flags(services)
    
    # Erstelle finale JSON-Struktur
    registry = {
        "$schema": "DEBUG_TRIGGER_REGISTRY",
        "version": "2.2.0",
        "last_updated": "2025-12-02",
        "description": "Vollständige Liste aller Debug-Services und Commands für GameForge Studio (Phase 0.9.11 - Complete Consolidation mit allen 116 Services)",
        
        "statistics": {
            "totalServices": total_services,
            "totalDebugFlags": len(flags),
            "totalTriggerCommands": 4,
            "categories": section_counts
        },
        
        "debug_modules": {
            "DataflowDebugging": {
                "description": "Zentrale Registry aller Debug-Services mit Trigger-Support",
                **sections,
                "flags": flags
            }
        },
        
        "triggers": [
            {
                "id": "test-collapsed-group-duplicate",
                "name": "Test Collapsed Group Duplicate",
                "command": "window.GameForge.testCollapsedGroupDuplicate()",
                "description": "Testet ob Nodes beim Collapse/Expand dupliziert werden",
                "expected_log": "[TEST] Collapsed Group Duplicate Check: PASS/FAIL",
                "safe": True,
                "revertible": True,
                "category": "logic-graph-test"
            },
            {
                "id": "test-expand-bounds",
                "name": "Test Expand Bounds",
                "command": "window.GameForge.testExpandBounds()",
                "description": "Testet ob Group Bounds nach Expand korrekt wiederhergestellt werden",
                "expected_log": "[TEST] Expand Bounds Check: PASS/FAIL",
                "safe": True,
                "revertible": True,
                "category": "logic-graph-test"
            },
            {
                "id": "inspect-groups",
                "name": "Inspect All Groups",
                "command": "window.GameForge.groupService.getAllGroups()",
                "description": "Gibt alle aktuellen Groups zurück",
                "expected_log": "[Array of Group objects]",
                "safe": True,
                "revertible": False,
                "category": "inspection"
            },
            {
                "id": "entity-manager-get-active",
                "name": "Get Active Entities",
                "command": "window.__GAMEFORGE_ENTITY_MANAGER__.getActiveEntities()",
                "description": "Holt Liste aller aktiven Entities",
                "expected_log": "[EntityManager] Active entities: [...]",
                "safe": True,
                "revertible": False,
                "category": "inspection"
            }
        ]
    }
    
    # Speichere JSON
    output_file = 'docs/architecture/DEBUG_TRIGGER_REGISTRY.json'
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(registry, f, indent=2, ensure_ascii=False)
    
    print(f"\n✅ Generated {output_file}")
    print(f"   📊 Total Services: {total_services}")
    print(f"   📊 Total Flags: {len(flags)}")
    print(f"\n   Section Breakdown:")
    for section, count in section_counts.items():
        if count > 0:
            print(f"      {section}: {count}")

if __name__ == '__main__':
    main()

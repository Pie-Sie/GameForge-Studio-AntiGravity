/**
 * SELF-MANIFEST SYSTEM
 * 
 * Jedes Widget, Node, Function und Asset definiert sein eigenes Manifest.
 * KEINE zentrale Liste mehr (WidgetManifestService, node-manifest.json).
 * 
 * Vorteile:
 * - Name direkt im Widget-Code (Single Source of Truth)
 * - Externe Widgets können sich selbst registrieren
 * - Hot-Reload funktioniert automatisch
 * - Reduzierte Maintenance (keine Duplikate in DB/Service/Datei)
 */

import React from 'react';

// ============================================================================
// WIDGET MANIFEST
// ============================================================================

export interface WidgetProperty {
    name: string;
    type: 'string' | 'number' | 'boolean' | 'select' | 'color';
    label?: string;
    defaultValue: any;
    options?: string[];
    optionLabels?: string[];
    description?: string;
}

export interface WidgetStyleProperty {
    name: string;
    type: 'string' | 'number' | 'select' | 'color';
    label?: string;
    defaultValue: any;
    options?: string[];
    description?: string;
}

export interface WidgetStyles {
    sizing?: WidgetStyleProperty[];
    colors?: WidgetStyleProperty[];
    typography?: WidgetStyleProperty[];
    spacing?: WidgetStyleProperty[];
    borders?: WidgetStyleProperty[];
    alignment?: WidgetStyleProperty[];
    background?: WidgetStyleProperty[];
}

export interface WidgetManifest {
    id: string;
    name: string;
    description: string;
    category: 'Layout' | 'Functional' | 'Game Components' | 'Deprecated';
    properties: WidgetProperty[];
    styles?: WidgetStyles;
    version?: string;
    author?: string;
}

// ============================================================================
// NODE MANIFEST
// ============================================================================

export interface NodePort {
    id: string;
    name: string;
    dataType: 'flow' | 'string' | 'number' | 'boolean' | 'any' | 'entity' | 'array';
    defaultValue?: any;
}

export interface NodeManifest {
    type: string; // Node class name (e.g., 'CalculateStatNode')
    name: string; // Display name (e.g., 'Calculate Stat')
    category: 'Event' | 'Action' | 'Data' | 'Logic' | 'Math' | 'Control' | 'Asset' | 'Drop' | 'Value';
    description: string;
    ports: {
        inputs: NodePort[];
        outputs: NodePort[];
    };
    version?: string;
    author?: string;
}

// ============================================================================
// FUNCTION MANIFEST
// ============================================================================

export interface FunctionManifest {
    id: string;
    name: string;
    description: string;
    category: string;
    inputs: NodePort[];
    outputs: NodePort[];
    internalGraph?: {
        nodes: any[];
        connections: any[];
    };
    version?: string;
    author?: string;
}

// ============================================================================
// ASSET MANIFEST
// ============================================================================

export interface AssetManifest {
    id: string;
    name: string;
    description: string;
    type: 'widget' | 'node' | 'function' | 'bundle';
    price?: number;
    author: string;
    version: string;
    dependencies?: string[];
    tags?: string[];
}

// ============================================================================
// REGISTRY INTERFACES
// ============================================================================

export interface WidgetRegistryEntry {
    manifest: WidgetManifest;
    component: React.ComponentType<any>;
}

export interface NodeRegistryEntry {
    manifest: NodeManifest;
    class: any; // Node class constructor
}

export interface FunctionRegistryEntry {
    manifest: FunctionManifest;
    data: any; // Function graph data
}

export interface AssetRegistryEntry {
    manifest: AssetManifest;
    content: WidgetManifest | NodeManifest | FunctionManifest | any;
}

import React, { useEffect, useState } from 'react';
import { WidgetManifest } from '../../types/SelfManifest';
import { WidgetRegistry } from '../../services/WidgetRegistry';
import WindowDefinitionService from '../../services/WindowDefinitionService';
import UIEditorPanel, { SectionData } from '../UIEditorPanel';

export interface IEmptyFunctionProps {
    /** Persisted function design identifier */
    functionId?: string;
    /** Display title when no design present */
    title?: string;
    /** Internal widget id (self‑manifest system) */
    widgetId?: string;
    /** Active project identifier used for design lookup */
    projectId?: string;
}

/**
 * EmptyFunction - Placeholder for function/component templates designed in Windows Editor.
 * Actual content will be loaded from project-specific window definitions with displayMode='function'.
 */
const EmptyFunction: React.FC<IEmptyFunctionProps> = ({ functionId, title = 'Function Component', widgetId, projectId }) => {
    const [loading, setLoading] = useState<boolean>(false);
    const [designLayout, setDesignLayout] = useState<SectionData[] | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        // Only attempt load when both ids are present
        if (!functionId || !projectId) return;
        let mounted = true;
        setLoading(true);
        setError(null);
        WindowDefinitionService.getInstance()
            .get(projectId, functionId)
            .then(def => {
                if (!mounted) return;
                if (def && Array.isArray(def.layout)) {
                    setDesignLayout(def.layout);
                } else {
                    setDesignLayout(null);
                }
                setLoading(false);
            })
            .catch(e => {
                if (!mounted) return;
                console.error('[EmptyFunction] Failed to load design', e);
                setError('Design konnte nicht geladen werden');
                setLoading(false);
            });
        return () => { mounted = false; };
    }, [functionId, projectId]);

    // Loading state
    if (loading) {
        return (
            <div data-widget-id={widgetId} style={{
                width: '100%',
                padding: '2rem',
                textAlign: 'center',
                color: 'var(--text-muted)'
            }}>
                <p style={{ margin: 0, fontSize: '14px' }}>
                    ⏳ Lade Funktionsdesign...
                </p>
            </div>
        );
    }

    // Error or empty state
    if (!designLayout) {
        return (
            <div data-widget-id={widgetId} data-function-id={functionId} style={{
                width: '100%',
                padding: '2rem',
                textAlign: 'center',
                border: '2px dashed var(--border-color)',
                borderRadius: '0.5rem',
                backgroundColor: 'var(--bg-secondary)'
            }}>
                <p style={{ margin: 0, fontSize: '14px', fontWeight: 'bold' }}>
                    📦 Empty Function
                </p>
                <p style={{ margin: 0, fontSize: '12px', opacity: 0.7 }}>
                    {error ? error : 'Kein gespeichertes Design gefunden'}
                </p>
                <p style={{ margin: '0.5rem 0 0 0', fontSize: '11px', opacity: 0.5 }}>
                    Windows Editor: Speichere ein Design mit displayMode='function'
                </p>
            </div>
        );
    }

    // Render read‑only layout using UIEditorPanel (no change callbacks)
    return (
        <div data-widget-id={widgetId} data-function-id={functionId} style={{ width: '100%' }}>
            <UIEditorPanel layout={designLayout} onLayoutChange={() => { /* read-only */ }} activeMainView={'ui-editor'} />
        </div>
    );
};

export default EmptyFunction;

// ============================================================================
// WIDGET MANIFEST (Self-Manifest System)
// ============================================================================

export const WIDGET_MANIFEST: WidgetManifest = {
    id: 'empty-function',
    name: 'Empty Function',
    description: 'Blank function/component template (designed in Windows Editor with displayMode=function, stored per project).',
    category: 'Functional', // Internal category - will be mapped to "Funktionen (Visuale Komponenten)" in LibraryPanel
    properties: [
        { name: 'functionId', type: 'string', label: 'Function ID', defaultValue: '', description: 'Unique identifier for this function instance.' },
        { name: 'projectId', type: 'string', label: 'Project ID', defaultValue: '', description: 'Project identifier used to resolve stored function design.' },
        { name: 'title', type: 'string', label: 'Title', defaultValue: 'Function Component', description: 'Function display title.' },
        { name: 'enableCollisionDetection', type: 'boolean', label: 'Collision Detection', category: 'Advanced', defaultValue: false, description: 'Verhindert Überlappung mit anderen Widgets beim Drag & Drop' }
    ],
    styles: {},
    version: '1.0.0',
    author: 'GameForge Studio'
};

// Auto-Register Widget
WidgetRegistry.register(WIDGET_MANIFEST, EmptyFunction);

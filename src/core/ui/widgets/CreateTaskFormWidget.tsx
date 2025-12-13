import React, { useState } from 'react';
import { Task } from '../../data/types';
import { dataService } from '../../data/dataService';
import { EventBus } from '../../ecs/EventBus';
import { WidgetManifest } from '../../types/SelfManifest';
import { WidgetRegistry } from '../../services/WidgetRegistry';

interface CreateTaskFormWidgetProps {
    buttonText?: string;
    /** Optional: If provided, triggers CreateTaskNode instead of direct dataService call */
    targetNodeId?: string;
    widgetId?: string;
    styles?: Record<string, any>; // Styles from WindowDesign.layout
}

const CreateTaskFormWidget: React.FC<CreateTaskFormWidgetProps> = ({ 
    buttonText = "Create Task",
    targetNodeId,
    widgetId,
    styles: customStyles 
}) => {
    const [formState, setFormState] = useState({
        title: '',
        description: '',
        status: 'todo' as Task['status'],
        priority: 'none' as Task['priority'],
    });

    // Flatten style groups (typography, spacing, etc.) into single style object
    const flattenedStyles: React.CSSProperties = customStyles 
        ? Object.values(customStyles).reduce((acc, group) => {
            if (typeof group === 'object' && group !== null && !Array.isArray(group)) {
                Object.assign(acc, group);
            }
            return acc;
        }, {} as React.CSSProperties)
        : {};

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormState(prev => ({ ...prev, [name]: value }));
    };

    const handleCreateTask = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formState.title.trim()) {
            alert('Title is required.');
            return;
        }
        
        try {
            // If targetNodeId is provided, trigger CreateTaskNode via EventBus
            if (targetNodeId) {
                console.log(`[CreateTaskFormWidget] Triggering CreateTaskNode ${targetNodeId}`);
                EventBus.getInstance().publish(`node:trigger:${targetNodeId}`, {
                    title: formState.title,
                    description: formState.description,
                    priority: formState.priority,
                    status: formState.status
                });
                
                // Clear form after triggering node
                setFormState({ title: '', description: '', status: 'todo', priority: 'none' });
                return;
            }
            
            // Fallback: Direct dataService call (legacy mode)
            const newTaskData: Partial<Task> = {
                ...formState,
                isMilestone: false,
                assigneeIds: [],
                tagIds: [],
                dependencyIds: [],
                checklist: [],
            };
            await dataService.create<Task>('TASKS', newTaskData);
            setFormState({ title: '', description: '', status: 'todo', priority: 'none' });
            EventBus.getInstance().publish('tasks:updated');
        } catch (err) {
            alert((err as Error).message);
        }
    };

    return (
        <div style={{...inlineStyles.container, ...flattenedStyles}} data-widget-id={widgetId}>
             <h4>Create New Task</h4>
            <form onSubmit={handleCreateTask} style={inlineStyles.form}>
                <input name="title" value={formState.title} onChange={handleInputChange} placeholder="Task Title" style={inlineStyles.input} required />
                <input name="description" value={formState.description} onChange={handleInputChange} placeholder="Description" style={{...inlineStyles.input, flex: 2}} />
                <select name="status" value={formState.status} onChange={handleInputChange} style={inlineStyles.select}>
                    <option value="backlog">Backlog</option>
                    <option value="todo">To Do</option>
                    <option value="inprogress">In Progress</option>
                    <option value="done">Done</option>
                    <option value="canceled">Canceled</option>
                </select>
                <select name="priority" value={formState.priority} onChange={handleInputChange} style={inlineStyles.select}>
                    <option value="none">None</option>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                </select>
                <button type="submit" style={inlineStyles.button}>{buttonText}</button>
            </form>
        </div>
    );
};

const inlineStyles: { [key: string]: React.CSSProperties } = {
    container: { padding: '1rem', backgroundColor: '#252526', borderBottom: '1px solid #444' },
    form: { display: 'flex', gap: '1rem', alignItems: 'center', flexShrink: 0 },
    input: {
        flex: 1,
        backgroundColor: '#2a2a2a',
        color: '#eee',
        border: '1px solid #555',
        borderRadius: '3px',
        padding: '0.5rem',
    },
    select: {
        backgroundColor: '#2a2a2a',
        color: '#eee',
        border: '1px solid #555',
        borderRadius: '3px',
        padding: '0.5rem',
    },
    button: {
        backgroundColor: '#007acc',
        color: 'white',
        border: 'none',
        padding: '0.5rem 1rem',
        borderRadius: '4px',
        cursor: 'pointer',
    },
};

export default CreateTaskFormWidget;

// ============================================================================
// WIDGET MANIFEST (Self-Manifest System)
// ============================================================================

export const WIDGET_MANIFEST: WidgetManifest = {
    id: 'create-task-form',
    name: 'Create Task Form',
    description: 'A form to add new tasks. Can trigger CreateTaskNode via EventBus.',
    category: 'Layout',
    properties: [
        { name: 'buttonText', type: 'string', label: 'Button Label', defaultValue: 'Create Task', description: 'Text on the submit button' },
        { name: 'targetNodeId', type: 'string', label: 'Target Node ID', defaultValue: '', description: 'Optional: ID of CreateTaskNode to trigger.' },
        { name: 'enableCollisionDetection', type: 'boolean', label: 'Collision Detection', category: 'Advanced', defaultValue: false, description: 'Verhindert Überlappung mit anderen Widgets beim Drag & Drop' }
    ],
    styles: {
        sizing: [
            { name: 'width', type: 'string', label: 'Width', defaultValue: 'auto', description: 'The width of the widget container.' },
            { name: 'height', type: 'string', label: 'Height', defaultValue: 'auto', description: 'The explicit height of the widget container.' }
        ]
    },
    version: '1.0.0',
    author: 'GameForge Studio'
};

// Auto-Register Widget
WidgetRegistry.register(WIDGET_MANIFEST, CreateTaskFormWidget);

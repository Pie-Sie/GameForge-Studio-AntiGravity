import React, { useState, useEffect, useCallback } from 'react';
import { Task } from '../../data/types';
import { dataService } from '../../data/dataService';
import { EventBus } from '../../ecs/EventBus';
import styles from './TaskListWidget.module.css';
import { WidgetManifest } from '../../types/SelfManifest';
import { WidgetRegistry } from '../../services/WidgetRegistry';

interface TaskListWidgetProps {
    title?: string;
    widgetId?: string;
    styles?: Record<string, any>; // Styles from WindowDesign.layout
}

const TaskListWidget: React.FC<TaskListWidgetProps> = ({ 
    title = "Task List", 
    widgetId,
    styles: customStyles 
}) => {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Flatten style groups (typography, spacing, etc.) into single style object
    const flattenedStyles: React.CSSProperties = customStyles 
        ? Object.values(customStyles).reduce((acc, group) => {
            if (typeof group === 'object' && group !== null && !Array.isArray(group)) {
                Object.assign(acc, group);
            }
            return acc;
        }, {} as React.CSSProperties)
        : {};

    const fetchTasks = useCallback(async () => {
        setIsLoading(true);
        try {
            // FIX: Use uppercase constant for collection name as required by dataService.
            const taskList = await dataService.getAll<Task>('TASKS');
            setTasks(taskList);
        } catch (err) {
            setError('Failed to fetch tasks.');
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchTasks();
        
        const handleTasksUpdated = () => fetchTasks();
        EventBus.getInstance().subscribe('tasks:updated', handleTasksUpdated);

        return () => {
            EventBus.getInstance().unsubscribe('tasks:updated', handleTasksUpdated);
        };
    }, [fetchTasks]);

    const handleDeleteTask = async (id: string) => {
        try {
            // FIX: Use uppercase constant for collection name as required by dataService.
            await dataService.delete('TASKS', id);
            setTasks(prevTasks => prevTasks.filter(task => task.id !== id));
        } catch (error) {
            console.error(`Failed to delete task ${id}:`, error);
            alert('An error occurred while deleting the task.');
        }
    };

    return (
        <div className={styles.container} style={flattenedStyles} data-widget-id={widgetId}>
            <h4 className={styles.title}>{title}</h4>
            {isLoading && <p className={styles.loadingText}>Loading tasks...</p>}
            {error && <p className={styles.errorText}>{error}</p>}
            
            <div className={styles.tableContainer}>
                <table className={styles.table}>
                    <thead>
                        <tr>
                            <th className={styles.th}>Title</th>
                            <th className={styles.th}>Status</th>
                            <th className={styles.th}>Priority</th>
                            <th className={styles.th}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {tasks.map(task => (
                            <tr key={task.id} className={styles.tr}>
                                <td className={styles.td}>{task.title}</td>
                                <td className={styles.td}>{task.status}</td>
                                <td className={styles.td}>{task.priority}</td>
                                <td className={styles.td}>
                                    <button 
                                        onClick={() => handleDeleteTask(task.id)} 
                                        className={`${styles.actionButton} ${styles.deleteButton}`}
                                    >
                                        Delete
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default TaskListWidget;

// ============================================================================
// WIDGET MANIFEST (Self-Manifest System)
// ============================================================================

export const WIDGET_MANIFEST: WidgetManifest = {
    id: 'task-list',
    name: 'Task List',
    description: 'Displays a table of all tasks.',
    category: 'Layout',
    properties: [
        { name: 'title', type: 'string', label: 'Title', defaultValue: 'Task List', description: 'Title of the task list' },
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
WidgetRegistry.register(WIDGET_MANIFEST, TaskListWidget);

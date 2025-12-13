/**
 * GroupContextMenuService
 * Zentralisierter Service für Gruppen-Context-Menüs im Logic Graph Canvas
 * 
 * Features:
 * - Single Responsibility: Nur Gruppen-Context-Menüs
 * - ESC-Key Support
 * - Click-Outside-to-Close
 * - Event-basierte Kommunikation
 */

import { EventBus } from '../../ecs/EventBus';
import { DataflowServiceRegistry } from '../../ui/admin/dataflow-debugging/DataflowServiceRegistry';

export interface GroupContextMenuItem {
    label: string;
    icon?: string;
    action: 'delete-canvas' | 'delete-panel' | 'duplicate' | 'ungroup' | 'rename' | 'deselect';
    onClick: () => void;
}

export class GroupContextMenuService {
    private static instance: GroupContextMenuService;
    private currentMenu: HTMLElement | null = null;
    private eventBus: EventBus;
    private escapeHandler: ((e: KeyboardEvent) => void) | null = null;
    private clickOutsideHandler: ((e: MouseEvent) => void) | null = null;

    private constructor() {
        this.eventBus = EventBus.getInstance();

        // PHASE 0.10.6: Dataflow Debug Callback Registration
        DataflowServiceRegistry.registerTriggerCallback('group-context-menu', () => {
            console.log('[GroupContextMenu] 🎯 TRIGGERED - State:', {
                hasCurrentMenu: !!this.currentMenu,
                hasEventBus: !!this.eventBus
            });
        });
    }

    public static getInstance(): GroupContextMenuService {
        if (!GroupContextMenuService.instance) {
            GroupContextMenuService.instance = new GroupContextMenuService();
        }
        return GroupContextMenuService.instance;
    }

    /**
     * Zeigt Context-Menu für eine Gruppe an
     */
    public show(x: number, y: number, groupId: string, isLoaded: boolean): void {
        this.close(); // Schließe vorheriges Menu

        const menu = document.createElement('div');
        menu.style.cssText = `
            position: fixed;
            left: ${x}px;
            top: ${y}px;
            background-color: #2d2d30;
            border: 1px solid #555;
            border-radius: 6px;
            padding: 4px 0;
            z-index: 10000;
            min-width: 200px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
        `;

        const items: GroupContextMenuItem[] = [
            {
                label: '📦 Unload from Canvas (Keep in Library)',
                action: 'delete-canvas',
                onClick: () => {
                    this.eventBus.publish('logicgraph:group-unload', { groupId });
                    this.close();
                }
            },
            {
                label: '🗑️ PERMANENT Delete from Library',
                action: 'delete-panel',
                onClick: () => {
                    if (confirm(`Gruppe "${groupId}" permanent löschen? Dies kann nicht rückgängig gemacht werden!`)) {
                        this.eventBus.publish('logicgraph:group-delete-permanent', { groupId });
                        this.close();
                    }
                }
            },
            {
                label: '📋 Duplicate Group',
                action: 'duplicate',
                onClick: () => {
                    this.eventBus.publish('logicgraph:group-duplicate', { groupId });
                    this.close();
                }
            },
            {
                label: '🔓 Ungroup (Keep Nodes)',
                action: 'ungroup',
                onClick: () => {
                    this.eventBus.publish('logicgraph:group-ungroup', { groupId });
                    this.close();
                }
            },
            {
                label: '✏️ Rename',
                action: 'rename',
                onClick: () => {
                    // BUGFIX PHASE 5 (2025-11-27): Trigger Canvas Inline-Edit statt Dialog
                    this.eventBus.publish('logicgraph:group-start-rename', { groupId });
                    this.close();
                }
            },
            {
                label: '✖️ Clear Selection',
                action: 'deselect',
                onClick: () => {
                    this.eventBus.publish('canvas:clear-selection', {});
                    this.close();
                }
            }
        ];

        items.forEach(item => {
            const button = document.createElement('button');
            button.textContent = item.label;
            button.style.cssText = `
                display: block;
                width: 100%;
                padding: 10px 16px;
                background: transparent;
                color: #ccc;
                border: none;
                text-align: left;
                cursor: pointer;
                font-size: 13px;
                transition: background-color 0.15s;
            `;
            
            button.onmouseover = () => { button.style.backgroundColor = '#094771'; };
            button.onmouseout = () => { button.style.backgroundColor = 'transparent'; };
            button.onclick = item.onClick;

            menu.appendChild(button);
        });

        document.body.appendChild(menu);
        this.currentMenu = menu;

        // ESC-Key Handler
        this.escapeHandler = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                this.close();
            }
        };
        document.addEventListener('keydown', this.escapeHandler);

        // Click-Outside Handler
        this.clickOutsideHandler = (e: MouseEvent) => {
            if (this.currentMenu && !this.currentMenu.contains(e.target as Node)) {
                this.close();
            }
        };
        setTimeout(() => {
            if (this.clickOutsideHandler) {
                document.addEventListener('click', this.clickOutsideHandler);
            }
        }, 100);
    }

    /**
     * Schließt das aktuelle Context-Menu
     */
    public close(): void {
        if (this.currentMenu && document.body.contains(this.currentMenu)) {
            document.body.removeChild(this.currentMenu);
        }
        this.currentMenu = null;

        if (this.escapeHandler) {
            document.removeEventListener('keydown', this.escapeHandler);
            this.escapeHandler = null;
        }

        if (this.clickOutsideHandler) {
            document.removeEventListener('click', this.clickOutsideHandler);
            this.clickOutsideHandler = null;
        }
    }

    /**
     * Prüft ob ein Menu aktuell offen ist
     */
    public isOpen(): boolean {
        return this.currentMenu !== null;
    }
}

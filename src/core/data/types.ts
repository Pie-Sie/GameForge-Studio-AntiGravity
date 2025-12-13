import { SectionData } from '../ui/UIEditorPanel';
import { FrameConfig } from '../rendering/Renderer';

export type EditorContext = 'scene' | 'ui-editor' | 'logic-graph' | 'layers' | 'windows';
export type UserRole = 'SuperAdmin' | 'Admin' | 'User' | 'Moderator';

export type ContainerStyle = {
    fontSize?: string;
    color?: string;
    backgroundColor?: string;
    fontFamily?: string;
    padding?: string;
};

export type AppSettings = {
    // Saving & Automation
    autoSave?: boolean;
    showSaveNotifications?: boolean;
    automationInterval?: number;
    // UI Layout > Generell
    backgroundColor?: string;  // App-wide background color
    buttonColor?: string;      // App-wide button/accent color
    fontFamily?: string;       // Global font family from Google Fonts
    fontSize?: number;         // Global font size in pixels
    // UI Layout > Div Container Defaults
    defaultSectionPadding?: string;
    defaultSectionMargin?: string;
    defaultSectionBackgroundColor?: string;
    defaultColumnPadding?: string;
    defaultColumnGap?: number;
};

export interface SettingsProfile {
    id: string;
    userId: number;
    name: string;
    settings: AppSettings;
}

export interface Project {
    id: string;
    $id?: string; // Appwrite document ID
    name: string;
    ownerId?: string;
    ownerName?: string;
    createdAt?: string;
    $createdAt?: string; // Appwrite creation timestamp
    isLive?: boolean; // Template is active/published
    /**
     * Asset identifier this template belongs to (module/category grouping).
     * Used for enforcing that only one template per (ownerId, assetId) can be Live.
     * Added during BUG-230.2 fix.
     */
    assetId?: string;
    /**
     * Marks this template as the default launcher for new users.
     * Only one project can have this flag set to true at a time.
     * When a new user is created, this template will be automatically assigned to their defaultTemplates.
     */
    isDefaultLauncher?: boolean;
    /**
     * Optional launcher preview image used by visual template widgets.
     * Added for Task 232 (Template Display Visual Widget).
     */
    launcherImage?: string;
    /**
     * Lock status prevents deletion from Template Manager.
     * Used to protect system templates or important configurations.
     */
    isLocked?: boolean;
    editorContext?: EditorContext[];
    accessRole?: UserRole[];
}

export interface Layout {
    id: string;
    projectId: string;
    name: 'default' | 'desktop' | 'tablet' | 'mobile';
    uiState: SectionData[];
    editorContext?: EditorContext[];
    accessRole?: UserRole[];
}

export interface WindowDesign {
    id: string;
    projectId: string;
    name: string;
    layout: SectionData[];
    frameConfig: FrameConfig;
    editorContext?: EditorContext[];
    accessRole?: UserRole[];
}

export interface Popup {
    id: string;
    projectId: string;
    name: string;
    type: 'modal' | 'tooltip' | 'popover';
    layout: SectionData[];
    editorContext?: EditorContext[];
    accessRole?: UserRole[];
}

export interface EntityTemplate {
    id: string;
    name: string;
    description: string;
    editorContext?: EditorContext[];
    accessRole?: UserRole[];
}

export interface Node {
    id: string;
    name: string;
    description: string;
    editorContext?: EditorContext[];
    accessRole?: UserRole[];
}

export interface Form {
    id: string;
    projectId: string;
    name: string;
    fields: {
        id: string;
        name: string;
        type: 'text' | 'number' | 'boolean';
        label: string;
    }[];
    editorContext?: EditorContext[];
    accessRole?: UserRole[];
}

// --- Types migrated from deleted src/server/types.ts ---

export interface User {
    // FIX: Changed ID from number to string to match Appwrite's document IDs.
    id: string;
    email: string;
    password?: string;
    roles: string[]; // Array of role names
}

export interface Role {
    // FIX: Changed ID from number to string to match Appwrite's document IDs.
    id: string;
    name: string;
    permissions: string[]; // Array of permission actions
}

export interface Module {
    id: string; // Changed to string to align with dataService UUIDs
    name: string; // unique
    version: string;
    description: string;
    isActive: boolean;
    configSchema: Record<string, any> | string; // JSON schema as object or JSON string
}

export interface Task {
    id: string; // Changed to string to align with dataService UUIDs
    title: string;
    description?: string;
    status: 'backlog' | 'todo' | 'inprogress' | 'done' | 'canceled';
    priority: 'none' | 'low' | 'medium' | 'high';
    isMilestone: boolean;
    
    parentId?: string | null;
    
    assigneeIds: number[];
    tagIds: number[];
    dependencyIds: string[];
    
    checklist: { text: string; completed: boolean }[];
    recurrenceRule?: string | null;

    startDate?: string | null;
    dueDate?: string | null;
}

export interface UserAssetAssignment {
    id: string;
    userId: string; // Appwrite Auth User ID
    moduleId: string; // Reference to Module (Asset) ID
    assignedAt?: string; // ISO datetime string
    assignedBy?: string; // User ID who assigned
    isActive: boolean; // Whether assignment is currently active
}

/**
 * Widget Style Override per Project (Mod-specific design)
 * Stores custom styles for widgets within a specific project context.
 * Each mod can have completely different styling for the same widget type.
 * 
 * Example: Task-List Widget has blue theme in Mod A, red theme in Mod B
 * 
 * Storage Location (Future): Appwrite Collection 'widget_style_overrides'
 * Index: (projectId + widgetType) for fast lookup
 */

export interface WidgetStyleOverride {
    id: string;
    projectId: string; // Which mod/project this style belongs to
    widgetType: string; // Widget type identifier (e.g., 'task-list', 'button')
    widgetId?: string; // Optional: specific widget instance ID (for per-instance styling)
    styles: Record<string, any>; // Key-value pairs of style properties (matches hook interface)
    createdAt?: string;
    updatedAt?: string;
}

/**
 * Editor Library Config (Task 235)
 * Controls visibility of widget/node categories in different editors.
 * Allows SuperAdmin to configure which categories appear in Scene Editor, UI Editor, etc.
 * 
 * Storage Location: Appwrite Collection 'editor_library_config'
 * Index: by categoryName
 * 
 * Example: "Layout" category visible in UI Editor + Windows Editor but not in Logic Graph
 */
export interface IEditorLibraryConfig {
    id: string;
    categoryName: string; // Category identifier (e.g., "Layout", "Math", "Event")
    visibleInEditors: EditorContext[]; // Array of editor types where this category is visible
    createdAt?: string;
    updatedAt?: string;
}
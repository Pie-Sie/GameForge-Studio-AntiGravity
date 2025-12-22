import { World } from '../ecs/World';
import { Graph } from '../graph/Graph';
import { IProject, LayoutState, WindowDesign, ProjectData } from './IProject';
import { EventBus } from '../ecs/EventBus';
import { SectionData } from '../ui/UIEditorPanel';
import { dataService, Query } from '../data/dataService';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';
import { DatabaseConfigService } from '../services/DatabaseConfigService';

const CURRENT_PROJECT_VERSION = "1.2.0";
const AUTO_SAVE_KEY = 'gameforge-autosave';

/**
 * @class ProjectManager
 * @description A singleton class to manage the overall project state, including saving,
 * loading, versioning, and auto-saving. It now supports multiple layouts per project.
 */
export class ProjectManager {
    private static instance: ProjectManager;
    private world: World | null = null;
    private graph: Graph | null = null;

    // Promise to signal when init(world, graph) finished
    private initReady: Promise<void>;
    private resolveInit?: () => void;

    private currentProject: ProjectData;
    private activeLayoutKey: string = 'default';

    private constructor() {
        this.currentProject = this.createEmptyProject();

        // Init readiness promise
        this.initReady = new Promise<void>((resolve) => {
            this.resolveInit = resolve;
        });

        // PHASE 0.10.4: Dataflow Debug Callback Registration
        DataflowServiceRegistry.registerTriggerCallback('project-manager', () => {
            console.log('[ProjectManager] 🎯 TRIGGERED - State:', {
                projectId: this.currentProject?.id,
                projectName: this.currentProject?.metadata?.projectName,
                activeLayoutKey: this.activeLayoutKey,
                hasWorld: !!this.world,
                hasGraph: !!this.graph
            });
        });
    }

    private createEmptyProject(): ProjectData {
        const emptyLayout: LayoutState = {
            ecsState: { entities: [], components: {} },
            uiState: []
        };
        return {
            id: 'new-project-id', // Temporary ID for a new, unsaved project
            metadata: {
                projectName: 'New GameForge Project',
                version: CURRENT_PROJECT_VERSION,
                activeLayoutKey: 'default',
                isLive: false,
            },
            layouts: {
                default: { ...emptyLayout }
            },
            logicGraphState: { nodes: [], connections: [] },
            windowDesigns: {},
        };
    }

    public static getInstance(): ProjectManager {
        if (!ProjectManager.instance) {
            ProjectManager.instance = new ProjectManager();
        }
        return ProjectManager.instance;
    }

    /**
     * Resets Project Manager State.
     * BUGFIX: Re-create initReady promise so waitUntilInitialized() waits for new init() call!
     */
    public reset(): void {
        this.currentProject = this.createEmptyProject();
        this.world = null; // Will need re-init
        this.graph = null; // Will need re-init
        this.activeLayoutKey = 'default';
        
        // CRITICAL: Re-create init promise since world/graph are now null
        // Without this, waitUntilInitialized() returns immediately (old promise resolved)
        // but isInitialized() returns false -> leads to "ProjectManager not initialized" error
        this.initReady = new Promise<void>((resolve) => {
            this.resolveInit = resolve;
        });
        
        console.log('[ProjectManager] 🔄 State Reset Complete.');
    }

    /**
     * Initializes the ProjectManager with necessary dependencies.
     * @param {World} world - The ECS World instance.
     * @param {Graph} graph - The Logic Graph instance.
     */
    public init(world: World, graph: Graph): void {
        this.world = world;
        this.graph = graph;
        this.graph.deserialize(this.currentProject.logicGraphState);
        this.world.loadProjectState(this.currentProject.layouts.default.ecsState);
        if (this.resolveInit) {
            this.resolveInit();
        }
    }

    /**
     * Returns true once world & graph have been injected via init().
     */
    public isInitialized(): boolean {
        return !!this.world && !!this.graph;
    }

    /** Wait until init(world, graph) has been executed by the App shell. */
    public async waitUntilInitialized(): Promise<void> {
        if (this.isInitialized()) return;
        await this.initReady;
    }

    /**
     * Retrieves all projects from the database via dataService.
     * @returns Array of project metadata objects.
     */
    public async getProjects(): Promise<Array<{
        id: string;
        name: string;
        ownerId: string;
        assetId: string;
        createdAt: string;
        updatedAt: string;
        isLive: boolean;
    }>> {
        try {
            const documents = await dataService.find<any>('PROJECTS', []);
            return documents.map((doc: any) => ({
                id: doc.id || doc.$id,
                name: doc.name,
                ownerId: doc.ownerId,
                assetId: doc.assetId,
                createdAt: doc.$createdAt || doc.createdAt || new Date().toISOString(),
                updatedAt: doc.$updatedAt || doc.updatedAt || new Date().toISOString(),
                isLive: doc.isLive || false
            }));
        } catch (error) {
            console.error('[ProjectManager] Error getting projects:', error);
            return [];
        }
    }

    /**
     * Atomically saves the state of the layout being left, switches the active layout key,
     * and returns the state of the new layout to be loaded.
     * @param projectId The ID of the current project.
     * @param leavingLayoutKey The key of the layout being switched from.
     * @param leavingUiLayout The UI state of the layout being switched from.
     * @param leavingEcsState The ECS state of the layout being switched from.
     * @param newLayoutKey The key of the new layout to switch to.
     * @returns The state of the new layout.
     */
    public async switchActiveLayout(
        projectId: string,
        leavingLayoutKey: string,
        leavingUiLayout: SectionData[],
        leavingEcsState: any,
        newLayoutKey: string
    ): Promise<{ ecsState: any, uiState: SectionData[] }> {
        if (!this.world || newLayoutKey === leavingLayoutKey) {
            return { ecsState: leavingEcsState, uiState: leavingUiLayout };
        }

        // 1. Fetch the latest complete project state to avoid race conditions.
        // FIX: Use uppercase constant for collection name as required by dataService.
        const project = await dataService.getById<ProjectData>('PROJECTS', projectId);

        // 2. Save the state of the layout we are leaving into the fetched object.
        (project.layouts as any)[leavingLayoutKey] = {
            ecsState: leavingEcsState,
            uiState: leavingUiLayout,
        };

        // 3. Update the metadata to point to the new active layout.
        project.metadata.activeLayoutKey = newLayoutKey;

        // 4. Persist the entire updated project object back to the database.
        // FIX: Use uppercase constant for collection name as required by dataService.
        const updatedProject = await dataService.update<ProjectData>('PROJECTS', projectId, project);
        this.currentProject = updatedProject;
        this.activeLayoutKey = newLayoutKey;

        // 5. Get the state for the new layout, creating it if it doesn't exist.
        if (!(updatedProject.layouts as any)[newLayoutKey]) {
            (updatedProject.layouts as any)[newLayoutKey] = {
                ecsState: { entities: [], components: {} },
                uiState: []
            };
        }

        const newLayoutState: LayoutState = (updatedProject.layouts as any)[newLayoutKey];

        return {
            ecsState: newLayoutState.ecsState,
            uiState: newLayoutState.uiState
        };
    }

    private slugify(text: string): string {
        return text.toString().toLowerCase()
            .replace(/\s+/g, '-')           // Replace spaces with -
            .replace(/[^\w\-]+/g, '')       // Remove all non-word chars
            .replace(/\-\-+/g, '-')         // Replace multiple - with single -
            .replace(/^-+/, '')             // Trim - from start of text
            .replace(/-+$/, '');            // Trim - from end of text
    }

    public async saveProject(
        currentProjectId: string | null,
        uiLayout: SectionData[],
        projectName: string,
        isLive: boolean,
        windowDesigns: Record<string, WindowDesign>,
        activeLayoutKey: string,
        options?: { ownerId?: string; assetId?: string }
    ): Promise<string> {
        if (!this.world || !this.graph) {
            throw new Error('Cannot save: ProjectManager not fully initialized.');
        }

        // FIX: Ensure we use the ACTIVE database context for saving, not default
        const activeConfig = DatabaseConfigService.getInstance().getActiveConfig();
        const databaseId = activeConfig?.credentials?.databaseId;

        console.log('[ProjectManager.saveProject] currentProjectId:', currentProjectId);
        console.log('[ProjectManager.saveProject] projectName:', projectName);
        console.log('[ProjectManager.saveProject] Target Database:', databaseId || 'default');

        // CREATE path for new projects
        if (!currentProjectId || currentProjectId === 'new-project-id') {
            console.log('[ProjectManager.saveProject] Creating NEW project...');
            // Create minimal project doc that matches Appwrite schema
            const projectDoc = await dataService.create<any>('PROJECTS', {
                name: projectName,
                ownerId: options?.ownerId || '1',
                assetId: options?.assetId || 'default-asset',
            }, databaseId); // Pass databaseId

            console.log('[ProjectManager.saveProject] Created project with ID:', projectDoc.id);

            // Persist active layout/state into project_layouts as JSON string
            const layoutPayload = {
                projectName,
                isLive,
                activeLayoutKey,
                ecsState: this.world.getProjectState(),
                uiState: uiLayout,
                logicGraphState: this.graph.serialize(),
                windowDesigns,
            };
            await this.upsertProjectLayout(projectDoc.id, activeLayoutKey, layoutPayload, databaseId);

            this.activeLayoutKey = activeLayoutKey;
            return projectDoc.id;
        }

        // UPDATE path for existing projects
        console.log('[ProjectManager.saveProject] Updating EXISTING project:', currentProjectId);
        // Update the project name only (keep schema minimal)
        await dataService.update<any>('PROJECTS', currentProjectId, { name: projectName }, databaseId); // Pass databaseId

        // Upsert layout JSON in project_layouts
        const layoutPayload = {
            projectName,
            isLive,
            activeLayoutKey,
            ecsState: this.world.getProjectState(),
            uiState: uiLayout,
            logicGraphState: this.graph.serialize(),
            windowDesigns,
        };
        await this.upsertProjectLayout(currentProjectId, activeLayoutKey, layoutPayload, databaseId);
        return currentProjectId;
    }

    public async loadProject(projectId: string): Promise<{
        activeLayoutKey: string;
        uiState: SectionData[];
        isLive: boolean;
        projectName: string;
        windowDesigns: Record<string, WindowDesign>;
    }> {
        if (!this.world || !this.graph) {
            throw new Error('Cannot load: ProjectManager not fully initialized.');
        }

        // Load project metadata from PROJECTS collection for accurate name
        // FIX: Ensure we use the correct database context (active from wizard) when loading
        const activeConfig = DatabaseConfigService.getInstance().getActiveConfig();
        const databaseId = activeConfig?.credentials?.databaseId;

        let projectDoc: any = null;
        try {
            projectDoc = await dataService.getById<any>('PROJECTS', projectId, databaseId);
        } catch (error: any) {
            // Fallback: Try default DB if not found in active (e.g. if config wasn't saved yet)
            if (databaseId) {
                console.warn(`[ProjectManager] Project ${projectId} not found in ${databaseId}, checking default wrapper...`);
                try {
                    projectDoc = await dataService.getById<any>('PROJECTS', projectId);
                } catch (e2) {
                    throw new Error(`Failed to load project metadata: ${error?.message || 'Project not found'}`);
                }
            } else {
                throw new Error(`Failed to load project metadata: ${error?.message || 'Project not found'}`);
            }
        }

        const projectNameFromDB = projectDoc?.name || 'Unnamed Project';

        // RESTORE DATABASE CONFIG from Project Metadata
        if (projectDoc?.config) {
            try {
                const storedConfig = JSON.parse(projectDoc.config);
                if (storedConfig && storedConfig.id && storedConfig.credentials) {
                    console.log('[ProjectManager] 🔄 Restoring Database Config from Project:', storedConfig.name);

                    // Activate ONLY if not already active (to avoid connection churn)
                    const active = DatabaseConfigService.getInstance().getActiveConfig();
                    if (!active || active.id !== storedConfig.id) {
                        await DatabaseConfigService.getInstance().saveConfig(storedConfig);
                        await DatabaseConfigService.getInstance().setActiveConfig(storedConfig.id);
                        console.log('[ProjectManager] ✅ Database Context Restored.');
                    }
                }
            } catch (e) {
                console.warn('[ProjectManager] Failed to restore DB config from project:', e);
            }
        }

        // Load layout JSON from project_layouts (prefer 'default')
        let layouts: any[] = [];
        try {
            layouts = await dataService.find<any>('PROJECT_LAYOUTS', [
                // fetch all layouts for project; we may filter by projectId only
                Query.equal('projectId', projectId)
            ] as any);
        } catch (error: any) {
            console.warn('[ProjectManager] Failed to load layouts:', error);
            // Continue with empty layouts - we'll create default state below
        }

        // Choose 'default' layout if exists, else first one
        let selected = layouts.find(l => l.name === 'default') || layouts[0];
        if (!selected) {
            // No layout found, initialize empty state
            const empty: LayoutState = { ecsState: { entities: [], components: {} }, uiState: [] };
            this.world.loadProjectState(empty.ecsState);
            this.graph.deserialize({ nodes: [], connections: [] } as any);
            return { activeLayoutKey: 'default', uiState: [], isLive: false, projectName: projectNameFromDB, windowDesigns: {} };
        }

        let payload: any = {};
        try { payload = JSON.parse(selected.layout); } catch { payload = {}; }

        const activeKey = payload.activeLayoutKey || selected.name || 'default';
        const ecsState = payload.ecsState || { entities: [], components: {} };
        const uiState = payload.uiState || [];
        const logic = payload.logicGraphState || { nodes: [], connections: [] };
        const windowDesigns = payload.windowDesigns || {};
        const isLive = !!payload.isLive;

        this.world.loadProjectState(ecsState);
        this.graph.deserialize(logic);

        return {
            activeLayoutKey: activeKey,
            uiState,
            isLive,
            projectName: projectNameFromDB,
            windowDesigns,
        };
    }

    private async upsertProjectLayout(projectId: string, layoutName: string, payload: any, databaseId?: string): Promise<void> {
        // Try to find existing layout doc
        const existing = await dataService.find<any>('PROJECT_LAYOUTS', [
            Query.equal('projectId', projectId),
            Query.equal('name', layoutName)
        ] as any, databaseId); // Pass databaseId

        const body = { projectId, name: layoutName, layout: JSON.stringify(payload) } as any;
        if (existing && existing.length > 0) {
            await dataService.update<any>('PROJECT_LAYOUTS', existing[0].id, body, databaseId); // Pass databaseId
        } else {
            await dataService.create<any>('PROJECT_LAYOUTS', body, databaseId); // Pass databaseId
        }
    }

    private _generateStandaloneHTML(isPreview: boolean, uiLayout: SectionData[], windowDesigns: Record<string, WindowDesign>): string | null {
        if (!this.world || !this.graph || !this.currentProject) {
            alert('Cannot generate HTML: ProjectManager not fully initialized.');
            return null;
        }

        try {
            // Ensure current layout is saved before generating
            (this.currentProject.layouts as any)[this.activeLayoutKey] = {
                ecsState: this.world.getProjectState(),
                uiState: uiLayout
            };
            this.currentProject.logicGraphState = this.graph.serialize();
            this.currentProject.windowDesigns = windowDesigns;

            const projectStateString = JSON.stringify(this.currentProject);

            const title = isPreview ? 'GameForge Project Preview' : 'GameForge Project';
            const bodyContent = isPreview
                ? `<div class="container"><h1>Live Preview</h1><p>Game runner not yet implemented.</p></div>`
                : `<div id="game-container"></div>`;

            const runnerScript = `
                console.log('Game Runner Initialized.');
                const projectData = JSON.parse(document.getElementById('project-data').textContent);
                console.log('Project Data Loaded:', projectData);
            `;

            return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8"><title>${title}</title>
    <style>body{margin:0;background:#1a1a1a;color:#eee;font-family:sans-serif;display:flex;justify-content:center;align-items:center;height:100vh;}.container{text-align:center;padding:2rem;border:1px solid #444;border-radius:8px;background:#2a2a2a;}</style>
</head>
<body>
    ${bodyContent}
    <script type="application/json" id="project-data">${projectStateString}</script>
    <script>${runnerScript}</script>
</body>
</html>`;
        } catch (error) {
            console.error('[ProjectManager] Failed to generate standalone HTML:', error);
            alert('An error occurred during HTML generation.');
            return null;
        }
    }

    public previewProject(uiLayout: SectionData[], windowDesigns: Record<string, WindowDesign>): void {
        const htmlContent = this._generateStandaloneHTML(true, uiLayout, windowDesigns);
        if (htmlContent) {
            const blob = new Blob([htmlContent], { type: 'text/html' });
            const url = URL.createObjectURL(blob);
            window.open(url, '_blank');
        }
    }

    public exportToStandaloneHTML(uiLayout: SectionData[], windowDesigns: Record<string, WindowDesign>): void {
        const htmlContent = this._generateStandaloneHTML(false, uiLayout, windowDesigns);
        if (htmlContent) {
            const blob = new Blob([htmlContent], { type: 'text/html' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'gameforge-export.html';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }
    }
}

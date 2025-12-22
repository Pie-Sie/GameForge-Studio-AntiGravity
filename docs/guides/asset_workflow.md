# Asset Workflow & Architecture Guide

This guide establishes the **Source of Truth** for the Asset Management System in GameForge Studio. It defines how assets are created, managed, and executed, addressing the strict separation of concerns between UI and Scene execution.

## 1. Roles & Permissions

### SuperAdmin & Admin
*   **Creation**: have exclusive rights to create new **Assets**.
*   **Management**: Can load, edit, and save Assets directly.
*   **Database Integrity**: Assets created by these roles are stored in the **Master DB**. These definitions are **Immutable** to other roles.
*   **Verification**: Responsible for ensuring an Asset is fully functional (Logic + UI) before publishing.

### Template Admin / User
*   **Usage**: Can instantiate Templates *derived* from Assets.
*   **Modification**: When a Template is created from an Asset, it inherits the Asset's structure but operates in a **Isolated Database Context**. They generally do *not* modify the Master Asset definition.
*   **ReadOnly**: The link to the Master Asset in the Database Editor is **ReadOnly**. Modifications to the logic flow of the Master Asset are not permitted unless they are "detaching" to create a wholly new custom implementation (which becomes a new local object).

---

## 2. Editor Philosophy: UI vs. Scene

To support complex applications (Games, Tools) alongside simple UI skins, the editors have distinct responsibilities:

### The Scene Editor (Logic & Execution)
*   **Primary Function**: The "Application Runtime".
*   **Content**: Contains the *Game Loop*, *Logic Graphs*, *Physics*, *Entities*, and *Non-Clickable Visuals* (e.g., the Snake, the Map, 3D Objects).
*   **Interaction**: Handles keyboard input, game state, and core mechanics.
*   **Output**: Renders the state of the application.

### The UI Editor (Overlay & Resolution)
*   **Primary Function**: The "User Interface Overlay".
*   **Content**: Clickable Elements (Buttons, HUDs, Menus, Score-Displays).
*   **Layering**: Strictly sits **ABOVE** the Scene.
*   **Responsibility**:
    *   **Resolution Master**: Defines the screen size / specific device resolution for the Template.
    *   **Visual Context**: MUST include a **Background Layer** that renders the Scene (live or preview) so the UI can be positioned relative to game elements.
    *   **Communication**: UI Widgets bind to logic nodes (e.g., `DisplayNodeValueWidget` listening to `Score` variable), but they do *not* run the game loop.

---

## 3. Live Preview & Execution

### "Launcher Simulation"
The **Live Preview** must simulate the exact experience of a user launching the Template/Mod from the Launcher.

*   **New Tab Requirement**: Live Preview **MUST** always open in a new browser tab/window.
*   **Clean Environment**: The new tab must load the application in "Run Mode," not "Edit Mode".
*   **Resolution Enforced**: It must respect the resolution defined in the UI Editor.
*   **Auto-Start**: The logic (Game Loop) should start automatically (or upon the `OnStart` event) without requiring debug intervention.

---

## 4. The Snake Asset: Reference Implementation

The "Snake Asset" is the canonical example of a fully functional Asset. It must demonstrate:

1.  **Full Functionality**: It is NOT just a UI skin. It is a playable game.
2.  **UI Integration**: It has a HUD (Score, Restart Button) created in the **UI Editor**.
3.  **Logic Integration**: It has the Game Loop and Input Logic created in the **Scene/Logic Editor**.
4.  **Data Persistence**: High scores or game state are saved to the isolated database instance for that session/user.

### Missing UI Information (Correction)
If the Snake Asset appears to lack UI information in the repo, it is an **ERROR**. A functional asset MUST explicitly define:
*   `ui.json`: The layout overlay.
*   `logic.json`: The behavior graph.
*   `manifest.json`: The allowlist of widgets/nodes.

---

## 5. Workflow: Starting an Asset

To "Start" (Development/Run) an Asset correctly:

1.  **Login** as SuperAdmin/Admin.
2.  **Load Asset** from the Master Registry.
3.  **Edit**:
    *   Go to **Scene Editor** to modify `logic.json` (The "Brain").
    *   Go to **UI Editor** to modify `ui.json` (The "Face").
4.  **Save**: Persists changes to Master DB.
5.  **Live Preview**:
    *   Click "Live Preview".
    *   **Action**: Opens `http://localhost:3000/preview?assetId=...` (or similar) in a **NEW TAB**.
    *   **Expectation**: The Game Loop runs immediately. UI Overlay is visible. Inputs work.

---

**Policy ID**: GRAVITY-DOC-ASSET-001
**Enforcement**: Strict. All future features must check against this guide.

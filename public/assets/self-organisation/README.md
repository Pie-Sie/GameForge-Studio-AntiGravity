# Self Organisation Asset

**Version:** 1.0.0  
**Category:** Productivity  
**Author:** GameForge Studio  
**License:** MIT

## 📋 Description

Complete productivity suite with task management, kanban board, and status tracking widgets. Includes workflow nodes for task automation.

## ✨ Features

### Nodes (Logic Graph)

1. **TaskCreateNode** - Create new tasks with title, description, priority, and status
2. **TaskQueryNode** - Query tasks by status, priority, or date range
3. **TaskUpdateNode** - Update task status, priority, or completion state

### Widgets (UI Components)

1. **Task List** - Displays filterable task list with status indicators
2. **Kanban Board** - Drag-and-drop kanban board for task workflow management
3. **Task Status Display** - Shows task completion metrics and statistics

### Functions (Utilities)

1. **calculateTaskProgress** - Calculates completion percentage from task list
2. **sortTasksByPriority** - Sorts tasks by priority (high > medium > low)

## 🗄️ Database Schema

### Collections

#### `tasks`
- `title` (string, required, 255)
- `description` (string, optional, 5000)
- `status` (string, required, 50, default: "todo")
- `priority` (string, required, 20, default: "medium")
- `completed` (boolean, required, default: false)
- `dueDate` (datetime, optional)
- `ownerId` (string, required, 50)

**Indexes:** status, ownerId, priority

#### `task_categories`
- `name` (string, required, 100)
- `color` (string, required, 7, default: "#3b82f6")
- `ownerId` (string, required, 50)

**Index:** ownerId

## 🚀 Installation

### 1. Load Asset via UI

1. Open GameForge Studio
2. Navigate to **Datei** → **Load Asset Template** (Admin/SuperAdmin only)
3. Select **Self Organisation** from the asset list
4. Click **Load Asset**

### 2. Seed Sample Data (Optional)

Run the seed script to populate sample tasks and categories:

```bash
npx tsx scripts/seed-self-organisation-asset.ts
```

### 3. Configure Database (If collections don't exist)

Create the following collections in Appwrite Console:

**Collection: `tasks`**
- Attributes: title, description, status, priority, completed, dueDate, ownerId
- Indexes: status, ownerId, priority
- Permissions: Read (Any), Write (User)

**Collection: `task_categories`**
- Attributes: name, color, ownerId
- Index: ownerId
- Permissions: Read (Any), Write (User)

## 📖 Usage

### Creating Tasks via Nodes

1. Add **TaskCreateNode** to Logic Graph
2. Connect input ports: title, description, priority
3. Trigger the node to create a task
4. Output: task ID and created event

### Displaying Tasks via Widgets

1. Add **Task List** widget to UI Editor
2. Configure filter status (all/todo/in-progress/done)
3. Set sort order (priority/date/title)
4. Widget auto-updates when tasks change

### Kanban Workflow

1. Add **Kanban Board** widget
2. Configure columns (default: To Do, In Progress, Done)
3. Drag tasks between columns to update status
4. Changes sync to database automatically

## 🔧 Configuration

### Widget Properties

**Task List:**
- `filterStatus`: Filter by status (all/todo/in-progress/done)
- `sortBy`: Sort order (priority/date/title)
- `showCompleted`: Show or hide completed tasks

**Kanban Board:**
- `columns`: Array of column names
- `cardColor`: Card background color (hex)

**Task Status Display:**
- `displayMode`: compact/detailed
- `showPercentage`: Show completion percentage

## 🐛 Troubleshooting

### Asset not loading?

1. Check console for errors: `_devtools/logger/console.log`
2. Verify Appwrite database connection
3. Ensure collections exist (run seed script)

### Widgets not displaying?

1. Verify asset is loaded: Check AssetManagerService state
2. Refresh browser (Ctrl+F5)
3. Check widget manifest registration

### Nodes not appearing?

1. Verify node files exist in `src/core/logic-graph/nodes/productivity/`
2. Check NodeRegistry for registration
3. Restart development server

## 📊 Statistics

- **Purchasers:** 127
- **Last Updated:** 2025-12-03
- **Rating:** ⭐⭐⭐⭐⭐ (4.8/5.0)

## 🤝 Contributing

This asset is part of GameForge Studio core assets. To contribute:

1. Fork the repository
2. Create a feature branch
3. Submit a pull request

## 📄 License

MIT License - Free to use and modify.

## 🔗 Related Assets

- **Project Planner** - Advanced project management
- **Time Tracker** - Time logging and reporting
- **Team Collaboration** - Shared workspace features

---

**Need help?** Contact support@gameforge-studio.com

```markdown
# GameForge DB - Schema Definition

This document defines the database schema for the `gameforge-db` in Appwrite. It outlines all collections, their attributes, and the relationships between them.

## Collection: `users`

Stores user account information.

| Attribute | Type | Required | Description |
|---|---|---|---|
| `userId` | `string` | yes | The user's unique ID (Appwrite's internal ID). |
| `email` | `string` | yes | The user's email address. |
| `name` | `string` | yes | The user's display name. |
| `roles` | `string[]` | no | An array of `roleId` strings, establishing a many-to-many relationship with the `roles` collection. |

## Collection: `roles`

Defines user roles and their permissions.

| Attribute | Type | Required | Description |
|---|---|---|---|
| `roleId` | `string` | yes | The role's unique ID. |
| `name` | `string` | yes | The name of the role (e.g., `Superadmin`, `Template Admin`). |
| `permissions` | `string[]` | no | An array of permission strings that define the role's capabilities. |

## Collection: `assets`

Represents a foundational, reusable application module (e.g., a game, a productivity tool).

| Attribute | Type | Required | Description |
|---|---|---|---|
| `assetId` | `string` | yes | The asset's unique ID. |
| `name` | `string` | yes | The name of the asset. |
| `description` | `string` | no | A brief description of the asset. |
| `tags` | `string[]` | no | Tags for categorization. |
| `ownerId` | `string` | yes | ID of the `user` (Super Moderator) who created the asset. |

## Collection: `nodes`

Atomic, reusable blocks of logic or data.

| Attribute | Type | Required | Description |
|---|---|---|---|
| `nodeId` | `string` | yes | The node's unique ID. |
| `name` | `string` | yes | The name of the node (e.g., `Add`, `OnCollision`). |
| `description` | `string` | no | A description of what the node does. |
| `category` | `string` | no | The category for the node library (e.g., `Math`, `Event`). |
| `inputPorts` | `json` | no | JSON object defining the input ports. |
| `outputPorts` | `json` | no | JSON object defining the output ports. |
| `implementationFile` | `string` | no | Path to the file containing the node's logic (for reference). |

## Collection: `functions`

A composition of nodes that represents a specific feature within an Asset.

| Attribute | Type | Required | Description |
|---|---|---|---|
| `functionId` | `string` | yes | The function's unique ID. |
| `name` | `string` | yes | The name of the function (e.g., `Health System`). |
| `description` | `string` | no | A description of the function. |
| `assetId` | `string` | yes | The ID of the parent `asset`. **(Relation)** |
| `nodes` | `json` | no | A JSON representation of the nodes and their connections within this function's graph. |

## Collection: `widgets`

Visual UI components for the editor.

| Attribute | Type | Required | Description |
|---|---|---|---|
| `widgetId` | `string` | yes | The widget's unique ID. |
| `name` | `string` | yes | The display name of the widget. |
| `description` | `string` | no | A description for the widget library. |
| `category` | `string` | yes | The widget category (`Layout` or `Function`). |
| `functionId` | `string` | no | If category is `Function`, the ID of the associated `function`. **(Relation)** |
| `defaultProperties` | `json` | no | A JSON object defining the default configurable properties. |
| `defaultStyles` | `json` | no | A JSON object defining the default configurable styles. |

## Collection: `projects`

A Template Admin's customized and configured instance of an Asset.

| Attribute | Type | Required | Description |
|---|---|---|---|
| `projectId` | `string` | yes | The project's unique ID. |
| `name` | `string` | yes | The name of the project. |
| `assetId` | `string` | yes | The ID of the base `asset`. **(Relation)** |
| `ownerId` | `string` | yes | The ID of the `user` (Template Admin) who owns this project. **(Relation)** |
| `createdAt` | `datetime` | yes | Timestamp of creation. |
| `updatedAt` | `datetime` | yes | Timestamp of the last update. |

## Collection: `project_layouts`

Stores the specific UI design of a project for a given context (e.g., Desktop, Mobile).

| Attribute | Type | Required | Description |
|---|---|---|---|
| `layoutId` | `string` | yes | The layout's unique ID. |
| `projectId` | `string` | yes | The ID of the parent `project`. **(Relation)** |
| `name` | `string` | yes | The name of the layout (e.g., `Desktop`, `Mobile`). |
| `layout` | `json` | yes | The JSON structure of the widget instances in this layout. |

## Collection: `project_widget_configs`

Stores the user-defined overrides for a specific widget instance within a project.

| Attribute | Type | Required | Description |
|---|---|---|---|
| `configId` | `string` | yes | The config's unique ID. |
| `projectId` | `string` | yes | The ID of the parent `project`. **(Relation)** |
| `widgetInstanceId` | `string` | yes | The unique ID of the widget instance within the `project_layout`. |
| `properties` | `json` | no | Overridden properties for this instance. |
| `styles` | `json` | no | Overridden styles for this instance. |

```
# UI Naming Convention Guidelines

## Context Menu Options (Standard Names)

### Global Context Menu Labels
Use these EXACT labels throughout the application for consistency:

| Option | Label | Icon | Applies To | Action |
| --- | --- | --- | --- | --- |
| Load | `▶ Load` | ▶ | Unloaded Items | Add to canvas |
| Unload | `⏏ Unload` | ⏏ | Loaded Items | Remove from canvas (keep in library) |
| Delete | `🗑️ Delete` | 🗑️ | Any Item | Remove from library (permanent) |
| Rename | `✏️ Rename` | ✏️ | Any Item | Edit name |
| Ungroup | `📤 Ungroup` | 📤 | Groups only | Dissolve group, keep nodes |
| Deselect | `✖️ Deselect` | ✖️ | Selected Items | Clear selection |

---

## Context Menu Visibility Rules

### For Ungrouped Nodes (Standalone Nodes)
**Available Options:**
- Load (if unloaded) OR Unload (if loaded)
- Delete
- Rename
- Deselect (if selected)

**NOT Available:**
- Ungroup (nodes can't have ungroup action)
- Group (ungrouped nodes are already standalone)

### For Grouped Nodes (Nodes in a Group)
**Available Options:**
- Load (if unloaded) OR Unload (if loaded)
- Delete
- Rename
- Ungroup from "{GroupName}"
- Deselect (if selected)

### For Groups
**Available Options:**
- Load (if unloaded) OR Unload (if loaded)
- Delete
- Rename
- Ungroup (dissolve, keep nodes)
- Deselect (if selected)

### For Unloaded Items
**Available Options:**
- Load
- Delete
- Rename
- Deselect (if selected)

---

## Implementation Notes

1. **All context menus must be conditionally rendered** based on item type and state
2. **No duplicate separators** - only use separators between logical groups
3. **Keep order consistent** across all context menus:
   - Load/Unload first
   - Rename second
   - Group-specific operations third
   - Delete last
   - Deselect at bottom (if available)

---

## Code Pattern Example

```typescript
const contextMenuItems = [
  // Load/Unload Section
  ...(isLoaded 
    ? [{ label: '⏏ Unload', action: 'unload' }]
    : [{ label: '▶ Load', action: 'load' }]
  ),
  
  // Rename Section
  { label: '✏️ Rename', action: 'rename' },
  
  // Group-specific Section
  ...(itemType === 'group' 
    ? [{ label: '📤 Ungroup', action: 'ungroup' }]
    : []
  ),
  
  // Parent Group Section (for grouped nodes)
  ...(parentGroup
    ? [{ label: `📤 Ungroup from "${parentGroup.name}"`, action: 'ungroup-from-parent' }]
    : []
  ),
  
  // Delete Section
  { label: '🗑️ Delete', action: 'delete' },
  
  // Selection Section
  ...(isSelected
    ? [{ label: '✖️ Deselect', action: 'deselect' }]
    : []
  ),
];
```

---

**Version:** 1.0  
**Last Updated:** 2025-12-09

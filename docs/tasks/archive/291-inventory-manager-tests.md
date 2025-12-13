# Task 291: InventoryManager Tests

**Phase:** 1.3 Inventory System  
**Priority:** 🔴 CRITICAL  
**Geschätzte Zeit:** 8-10 Stunden  
**Abhängigkeiten:** Task 290

## 🧪 Test-Suiten (28 Tests wie in Task 290 definiert)

### Inventory CRUD (6)
- Create inventory
- Get inventory
- Delete inventory
- Duplicate inventory error
- Invalid entity error
- Configure inventory

### Item Templates (4)
- Register template
- Create from template
- Invalid template error
- Template defaults applied

### Add Item (8)
- Add to empty slot
- Add to specific slot
- Auto-stack stackable items
- Weight limit exceeded
- Volume limit exceeded
- Item type not allowed
- Inventory full (static)
- Dynamic expand

### Remove Item (4)
- Remove from slot
- Locked slot fails
- Empty slot returns null
- Weight/Volume updates

### Move/Swap (6)
- Move to empty
- Stack merge on move
- Slot type mismatch
- Swap items
- Swap slot type check
- Locked slots prevent

---

## ✅ DoD
- [ ] Alle 28 Tests bestehen
- [ ] Coverage 95%+
- [ ] Edge Cases abgedeckt

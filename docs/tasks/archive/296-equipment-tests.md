# Task 296: Equipment System Tests

**Phase:** 1.3 Inventory System  
**Priority:** 🔴 CRITICAL  
**Geschätzte Zeit:** 6-7 Stunden  
**Abhängigkeiten:** Task 295

## 🧪 Tests (16 wie in Task 295)
- Equip weapon to weapon slot
- Equip armor to armor slot
- Unequip item back to inventory
- Equip replaces previous item
- Stat modifiers activated on equip
- Stat modifiers removed on unequip
- Level requirement check
- Stat requirement check
- Requirements not met (equip fails)
- Inventory full (unequip fails)
- Damage durability
- Item breaks at 0 durability (auto-unequip)
- Repair durability
- Wrong slot type (equip fails)
- Multiple equipment slots (weapon + armor)
- EventBus events emitted

---

## ✅ DoD
- [ ] Alle 16 Tests bestehen
- [ ] Coverage 95%+
- [ ] Integration Tests (StatManager)

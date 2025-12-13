# FEHLENDE ATOMARE SCHRITTE - Phase 0.9 Nacharbeit

## STATUS: Was wurde TATSÄCHLICH gemacht vs. was GEPLANT war

### ✅ ERLEDIGT (durch Phase 0.10 DataflowDebugging):
- 0.9.2: Graph Engine ✅ 
- 0.9.4: LogicGraph Services ✅
- 0.9.5: Core Services ✅
- 0.9.6: UI Services & Hooks ✅
- 0.9.7: Debug & Dev Systems ✅
- 0.9.8: Library Components ✅ (Module-level triggers)
- 0.9.9: Utilities ✅ (Module-level triggers)
- 0.9.10: Server & Auth ✅ (Documentation-only)
- 0.9.11: Consolidation ✅

### ❌ FEHLEND - MUS NACHGEHOLT WERDEN:

#### 0.9.1: ECS Core - EXECUTION FLOWS fehlen teilweise
- [x] 0.9.1.1-5: World, EntityManager, ComponentManager, StatManager, EventBus ✅ (haben Flows)
- [ ] **0.9.1.6: Restliche 7 Dateien - KEINE FLOWS:**
  - SystemManager.ts
  - TemplateManager.ts  
  - RelationManager.ts
  - GameLoop.ts
  - Component.ts
  - ISystem.ts
  - types.ts

#### 0.9.3: Graph Nodes - KEINE EXECUTION FLOWS
- [ ] **0.9.3.1: Event Nodes (2)**
  - OnKeyPressEventNode.ts
  - OnCollisionEventNode.ts
- [ ] **0.9.3.2: Action Nodes (5)**
  - SetComponentValueNode.ts
  - ModifyHealthActionNode.ts
  - DestroyEntityActionNode.ts
  - CreateEntityActionNode.ts
- [ ] **0.9.3.3: Logic Nodes (4)**
  - IfElseNode.ts
  - CheckCollisionNode.ts
  - CalculateStatNode.ts
- [ ] **0.9.3.4: Value Nodes (3)**
  - SingleValueNode.ts
  - SetStatNode.ts
  - MultiValueNode.ts
  - AddNode.ts
  - CounterNode.ts
- [ ] **0.9.3.5: Data Nodes (2)**
  - GetMaxHealthNode.ts
  - GetCurrentHealthNode.ts
  - GetComponentValueNode.ts

#### 0.9.8: Library Components - KEINE EXECUTION FLOWS
- [ ] **0.9.8.1: Components (10)**
  - PositionComponent.ts
  - VelocityComponent.ts
  - SpriteComponent.ts
  - HealthComponent.ts
  - PlayerInputComponent.ts
  - PhysicsBodyComponent.ts
  - ColliderComponent.ts
  - ScoreComponent.ts
  - AIPatrolComponent.ts
  - ComponentBase.ts
- [ ] **0.9.8.2: Systems (8)**
  - MovementSystem.ts
  - PhysicsSystem.ts
  - PlayerInputSystem.ts
  - HealthSystem.ts
  - AIPatrolSystem.ts
  - LogicSystem.ts
  - ScoringSystem.ts
  - SystemBase.ts
- [ ] **0.9.8.3: Managers (1)**
  - ComponentValidator.ts

#### 0.9.9: Utilities - KEINE EXECUTION FLOWS
- [ ] **0.9.9.1: Graph Utils (4)**
  - graphValidation.ts
  - portPositioning.ts
  - nodeGeometry.ts
  - connectionPaths.ts
- [ ] **0.9.9.2: UI Utils (3)**
  - viewportUtils.ts
  - selectionUtils.ts
  - groupBoundsCalculator.ts
- [ ] **0.9.9.3: Rendering (2)**
  - Renderer.ts
  - Renderer_fix.ts
- [ ] **0.9.9.4: Runtime + Stats (2)**
  - RuntimeContext.ts
  - DerivedStatCalculator.ts
- [ ] **0.9.9.5: Style Management (2)**
  - styleManager.ts
  - googleFonts.ts

---

## ZUSAMMENFASSUNG:
- **GESAMT FEHLEND:** ~91 Dateien ohne EXECUTION FLOW
- **KATEGORIEN:**
  - ECS Core: 7 Dateien
  - Graph Nodes: 17 Dateien
  - Library: 19 Dateien
  - Utilities: 13 Dateien
  - Logic Graph Services: 12 Dateien
  - Core Services: 17 Dateien
  - Debug Services: 11 Dateien (haben Flows aus Phase 0.10)
  - Data Services: 5 Dateien (haben teilweise Flows)

---

## NACHARBEIT-PLAN:

### Priorität 1: Kritische Services (MUSS)
1. **ECS Core restliche 7 Dateien** (SystemManager, TemplateManager, RelationManager, GameLoop + Interfaces)
2. **Graph Nodes alle 17 Dateien** (Execution ist komplex, braucht Flows)

### Priorität 2: Wichtige Services (SOLLTE)
3. **Logic Graph Services 12 Dateien** (Group, Drag, Zoom, etc.)
4. **Core Services 17 Dateien** (AssetRegistry, Property Services, etc.)

### Priorität 3: Utility Services (KANN)
5. **Library Components 19 Dateien** (ECS Systems & Components)
6. **Utilities 13 Dateien** (Helper functions)
7. **Data/Rendering Services 8 Dateien**

---

## VORGEHEN:
1. ✅ User-Bestätigung einholen
2. ⏳ Chronologisch abarbeiten (0.9.1.6 → 0.9.3.1 → ... → 0.9.9.5)
3. ⏳ Pro Datei: EXECUTION FLOW als ASCII-Art im File-Header einfügen
4. ⏳ Batch-weise committen (pro Sub-Task)

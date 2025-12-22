/**
 * INTERFACE_CONTRACTS.d.ts
 * 
 * Zentrale Interface-Definitionen für Service-Kommunikation.
 * 
 * ZWECK: Die LLM versteht sofort wie JSON-Objekte aussehen,
 * ohne den Parser-Code in jedem Service lesen zu müssen.
 * 
 * @version 3.4.0
 * @date 2025-12-06
 * @source Extracted from actual src/ TypeScript files
 * @changes Added StatPersistenceService, StatCache, StatCalculator interfaces (Phase 1.3)
 *          Added Asset Management System interfaces (Phase 1.5.6)
 *          Added Database Configuration System interfaces (Phase 1.5.9)
 *          Added Schema Analyzer System interfaces (Phase 1.5.10)
 * 
 * INHALTSVERZEICHNIS:
 * ====================
 * 1.  GRAPH TYPES (Line ~50)        - NodeId, Ports, Connections
 * 2.  LAYER LIBRARY TYPES (~150)    - LayerItem, LayerLibrary, Metadata
 * 3.  GROUP TYPES (~250)            - Group, NodeOffset
 * 4.  ECS CORE TYPES (~320)         - Entity, ComponentClass, SystemRegistration
 * 5.  ENTITY TYPES (~380)           - Entity Document, CRUD Inputs
 * 6.  TEMPLATE TYPES (~480)         - EntityTemplate, PropertyDefinition, StatDefinition
 * 7.  STAT TYPES (~620)             - Stat, StatModifier, StatChangeEvent, FormulaContext
 * 8.  RELATION TYPES (~780)         - EntityRelation, CascadeDeleteRule
 * 9.  INVENTORY TYPES (~860)        - Inventory, Item, ItemTemplate, InventorySlot
 * 10. EQUIPMENT TYPES (~1000)       - EquipmentSlot, EquippableItem, SetBonus
 * 11. PROJECT & DATA TYPES (~1100)  - Project, Layout, WindowDesign, AppSettings
 * 12. USER & AUTH TYPES (~1250)     - User, Role, Permission, Module, Task
 * 13. WIDGET MANIFEST TYPES (~1350) - WidgetManifest, WidgetProperty, WidgetStyles
 * 14. NODE MANIFEST TYPES (~1450)   - NodeManifest, NodePort
 * 15. FUNCTION MANIFEST TYPES (~1500) - FunctionManifest, FunctionInterface, WidgetBinding
 * 15a. ASSET MANAGEMENT TYPES (~1550) - AssetManifest, AssetSummary, AssetEvents (Phase 1.5.6)
 * 15b. DATABASE CONFIGURATION TYPES (~1600) - DatabaseConfig, IDatabaseAdapter, ConnectionTestResult (Phase 1.5.9)
 * 15c. SCHEMA ANALYZER TYPES (~1700) - NodeRef, FieldUsage, CollectionUsage, SerializedGraph (Phase 1.5.10)
 * 16. EXECUTION TYPES (~1750)       - ExecutionContext, ExecutionResult, IExecutable
 * 17. EVENT PAYLOADS (~1750)        - EventPayload Type-Map (alle Events)
 * 18. SERVICE INTERFACES (~1950)    - Service Stubs für Type-Referenz
 * 19. DEBUG TYPES (~2100)           - DebugTrigger, DebugLogEntry
 * 20. EXPORTS (~2150)               - All exported types
 */

// ============================================================================
// 1. GRAPH TYPES
// Source: src/core/graph/types.ts, src/core/graph/Connection.ts
// ============================================================================

/**
 * Unique identifier for a node within a graph.
 */
type NodeId = string;

/**
 * Port data types for node connections.
 * 'flow' represents execution flow, while others represent data types.
 */
type PortDataType = 'flow' | 'number' | 'string' | 'boolean' | 'any';

/**
 * Extended port types (used in some contexts)
 */
type PortType = 'trigger' | 'number' | 'string' | 'boolean' | 'any' | 'array' | 'object' | 'entity';

/**
 * Base interface for a port on a node (either input or output).
 */
interface IPort {
  id: string;
  name: string;
  dataType: PortDataType;
}

/**
 * Represents an input port on a node.
 */
interface INodeInput extends IPort {
  defaultValue?: unknown;
  required?: boolean;
}

/**
 * Represents an output port on a node.
 */
interface INodeOutput extends IPort {}

/**
 * Serializable connection between nodes.
 * Source: src/core/graph/Connection.ts
 */
interface SerializableConnection {
  id: string;
  fromNodeId: NodeId;
  fromPortId: string;
  toNodeId: NodeId;
  toPortId: string;
}

/**
 * Serializable node for persistence.
 * Source: src/core/graph/NodeBase.ts
 */
interface SerializableNode {
  id: NodeId;
  type: string;
  x: number;
  y: number;
}

/**
 * Serialized graph state containing nodes and connections.
 * Source: src/core/graph/Graph.ts
 */
interface SerializedGraph {
  nodes: SerializableNode[];
  connections: SerializableConnection[];
}

/**
 * Graph validation result.
 * Source: src/core/graph/GraphValidator.ts, src/core/services/ConnectionValidator.ts
 */
interface ValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Extended validation result with additional context.
 * Source: src/core/services/logicgraph/LogicGraphConnectionValidator.ts
 */
interface ExtendedValidationResult extends ValidationResult {
  errorType?: 'TYPE_MISMATCH' | 'DUPLICATE_CONNECTION' | 'CYCLE_DETECTED' | 'PORT_NOT_FOUND' | 'NODE_NOT_FOUND';
  context?: {
    fromNodeId?: string;
    toNodeId?: string;
    fromPortId?: string;
    toPortId?: string;
    cycleNodes?: string[];
  };
}

/**
 * Connection validation result
 */
interface ConnectionValidationResult {
  valid: boolean;
  error?: string;
}

// ============================================================================
// 2. LAYER LIBRARY TYPES
// Source: src/core/services/logicgraph/types/LayerLibrary.types.ts
// ============================================================================

/**
 * Canvas Status für Layer Items
 * - loaded: Aktuell auf Canvas sichtbar
 * - unloaded: In Library gespeichert, nicht auf Canvas
 */
type CanvasStatus = 'loaded' | 'unloaded';

/**
 * Layer Item Type
 */
type LayerItemType = 'node' | 'group';

/**
 * Metadata für Node Layer Items
 */
interface NodeMetadata {
  nodeType: string;
  properties: Record<string, unknown>;
}

/**
 * Metadata für Group Layer Items
 */
interface GroupMetadata {
  groupData: {
    x: number;
    y: number;
    nodeIds: string[];
    width: number;
    height: number;
    note?: string;
    hidden?: boolean;
    locked?: boolean;
    collapsed?: boolean;
    originalWidth?: number;
    originalHeight?: number;
    originalY?: number;
    color?: string;
    parentId?: string;
  };
}

/**
 * Layer Item - Einzelnes Element in der Layer Library
 * 
 * Repräsentiert eine persistente Node- oder Group-Definition.
 * Kann in Canvas geladen/entladen werden ohne die Library-Definition zu verlieren.
 */
interface LayerItem {
  /** Unique ID (layer-node-xxx oder layer-group-xxx) */
  id: string;
  
  /** Item Type */
  type: LayerItemType;
  
  /** Display Name */
  name: string;
  
  /** Creation Timestamp */
  createdAt: number;
  
  /** Type-specific Metadata */
  metadata: NodeMetadata | GroupMetadata;
  
  /** Aktueller Canvas-Status */
  canvasStatus: CanvasStatus;
}

/**
 * Layer Library - Complete Library für ein Projekt
 * Persistiert in LocalStorage: layerLibrary_{projectId}
 */
interface LayerLibrary {
  projectId: string;
  version: string;
  items: LayerItem[];
  lastModified: number;
}

// ============================================================================
// 3. GROUP TYPES
// ============================================================================

/**
 * Group - Visual grouping of nodes on canvas
 */
interface Group {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  name: string;
  note?: string;
  hidden?: boolean;
  locked?: boolean;
  collapsed?: boolean;
  originalWidth?: number;
  originalHeight?: number;
  originalY?: number;
  originalX?: number;
  nodeOffsets?: Record<string, NodeOffset>;
  parentId?: string;
  nodeIds?: string[];
  color?: string;
}

/**
 * NodeOffset - Relative position of node within group
 */
interface NodeOffset {
  dx: number;
  dy: number;
  width?: number;
  height?: number;
  absX?: number;
  absY?: number;
}

/**
 * ViewBox - SVG viewport dimensions
 */
interface ViewBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

// ============================================================================
// 4. ECS CORE TYPES
// Source: src/core/ecs/types.ts, src/core/ecs/Component.ts, src/core/ecs/ISystem.ts
// ============================================================================

/**
 * Represents a unique entity in the game world as a numerical ID.
 * Used at runtime in the ECS system.
 */
type EntityRuntimeId = number;

/**
 * Represents the constructor of a component class.
 */
type ComponentClass<T extends IComponent> = new (...args: unknown[]) => T;

/**
 * Base interface for all ECS components.
 */
interface IComponent {
  readonly type: string;
}

/**
 * Base interface for all ECS systems.
 */
interface ISystem {
  readonly name: string;
  update(deltaTime: number): void;
}

/**
 * Represents the registration of a system in the SystemManager.
 */
interface SystemRegistration {
  system: ISystem;
  priority: number;
  isActive: boolean;
}

// ============================================================================
// 5. ENTITY TYPES (Appwrite Documents)
// Source: src/core/ecs/types/Entity.types.ts
// ============================================================================

/**
 * Entity - Persistierte Entität in der Datenbank
 */
interface Entity {
  $id: string;
  $collectionId: string;
  $databaseId: string;
  $createdAt: string;
  $updatedAt: string;
  $permissions: string[];
  
  templateId: string;
  name: string;
  description?: string;
  icon?: string;
  
  status: 'draft' | 'active' | 'archived' | 'deleted';
  
  ownerId: string;
  ownerType: 'user' | 'project' | 'system';
  
  parentId?: string;
  children?: string[];
  
  properties: Record<string, unknown>;
  stats: Record<string, number>;
  
  tags?: string[];
  metadata?: Record<string, unknown>;
}

/**
 * Entity Creation Input
 */
interface CreateEntityInput {
  templateId: string;
  name: string;
  description?: string;
  ownerId: string;
  ownerType: 'user' | 'project' | 'system';
  parentId?: string;
  properties?: Record<string, unknown>;
  stats?: Record<string, number>;
  tags?: string[];
}

/**
 * Entity Update Input
 */
interface UpdateEntityInput {
  name?: string;
  description?: string;
  icon?: string;
  status?: 'draft' | 'active' | 'archived' | 'deleted';
  parentId?: string | undefined;
  children?: string[];
  properties?: Record<string, unknown>;
  stats?: Record<string, number>;
  tags?: string[];
  metadata?: Record<string, unknown>;
}

/**
 * Entity Query Options
 */
interface EntityQueryOptions {
  templateId?: string;
  ownerId?: string;
  status?: 'draft' | 'active' | 'archived' | 'deleted';
  tags?: string[];
  parentId?: string;
  limit?: number;
  offset?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

// ============================================================================
// 6. TEMPLATE TYPES
// Source: src/core/ecs/types/Template.types.ts
// ============================================================================

/**
 * Property Definition - Schema for entity property
 */
interface PropertyDefinition {
  key: string;
  label: string;
  type: 'string' | 'number' | 'boolean' | 'array' | 'object';
  required: boolean;
  defaultValue?: unknown;
  validation?: {
    min?: number;
    max?: number;
    pattern?: string;
    enum?: unknown[];
  };
}

/**
 * Stat Definition - Schema for entity stat
 */
interface StatDefinition {
  key: string;
  label: string;
  min: number;
  max: number;
  defaultValue: number;
  category: 'primary' | 'secondary' | 'derived';
  displayName?: string;
  description?: string;
  icon?: string;
  isDerived?: boolean;
  formula?: string;
}

/**
 * Entity Template - Blueprint for creating entities
 * 
 * @example
 * {
 *   $id: 'tpl_character_warrior',
 *   name: 'Warrior',
 *   category: 'character',
 *   propertySchema: [...],
 *   statSchema: [...]
 * }
 */
interface EntityTemplate {
  $id: string;
  $collectionId?: string;
  $databaseId?: string;
  $permissions?: string[];
  
  name: string;
  description: string;
  category: 'character' | 'item' | 'quest' | 'location' | 'custom';
  icon: string;
  
  propertySchema: PropertyDefinition[];
  defaultProperties: Record<string, unknown>;
  
  statSchema: StatDefinition[];
  defaultStats: Record<string, number>;
  
  extendsTemplateId?: string;
  
  version: string;
  author: string;
  tags: string[];
  
  $createdAt?: string;
  $updatedAt?: string;
}

/**
 * Create Template Input
 */
interface CreateTemplateInput {
  name: string;
  description: string;
  category: 'character' | 'item' | 'quest' | 'location' | 'custom';
  icon: string;
  propertySchema: PropertyDefinition[];
  defaultProperties: Record<string, unknown>;
  statSchema: StatDefinition[];
  defaultStats: Record<string, number>;
  extendsTemplateId?: string;
  version: string;
  author: string;
  tags: string[];
}

/**
 * Template Query Options
 */
interface TemplateQueryOptions {
  category?: 'character' | 'item' | 'quest' | 'location' | 'custom';
  author?: string;
  tags?: string[];
  search?: string;
  limit?: number;
  offset?: number;
}

/**
 * Template Validation Error
 */
interface TemplateValidationError {
  field: string;
  message: string;
  code: 'required' | 'type' | 'range' | 'pattern' | 'enum';
}

/**
 * Template Validation Result
 */
interface TemplateValidationResult {
  valid: boolean;
  errors: TemplateValidationError[];
}

// ============================================================================
// 7. STAT TYPES
// Source: src/core/ecs/types/Stat.types.ts
// ============================================================================

/**
 * Stat - Represents a single stat on an entity
 * 
 * @example
 * {
 *   entityId: 'character-123',
 *   key: 'health',
 *   baseValue: 100,
 *   finalValue: 150,
 *   modifiers: [{...}]
 * }
 */
interface Stat {
  entityId: string;
  key: string;
  baseValue: number;
  finalValue: number;
  min?: number;
  max?: number;
  isDerived: boolean;
  derivedFormula?: string;
  modifiers: StatModifier[];
  lastCalculated: Date;
}

/**
 * StatModifier - Temporary or permanent change to a stat
 * 
 * Types:
 * - flat: Add/subtract fixed value (+10 strength)
 * - percentage: Add percentage of base value (+20% health)
 * - multiplicative: Multiply final value (×1.5 damage)
 * 
 * Priority Order (1-100):
 * - Flat: 1-33
 * - Percentage: 34-66
 * - Multiplicative: 67-100
 */
interface StatModifier {
  id: string;
  source: string;
  type: 'flat' | 'percentage' | 'multiplicative';
  value: number;
  priority: number;
  expiresAt?: Date | null;
}

/**
 * StatDefinition für Runtime (erweitert)
 */
interface RuntimeStatDefinition {
  key: string;
  displayName: string;
  description: string;
  defaultValue: number;
  min?: number;
  max?: number;
  isDerived: boolean;
  derivedFormula?: string;
  category: 'combat' | 'resource' | 'attribute' | 'custom';
  icon?: string;
}

/**
 * StatChangeEvent - EventBus payload for stat changes
 */
interface StatChangeEvent {
  entityId: string;
  statKey: string;
  oldValue: number;
  newValue: number;
  source: string;
  timestamp: Date;
}

/**
 * StatCalculationResult - Detailed calculation info
 */
interface StatCalculationResult {
  baseValue: number;
  finalValue: number;
  modifiers: StatModifier[];
  calculationSteps: string[];
}

/**
 * FormulaContext - Context for derived stat formula evaluation
 */
interface FormulaContext {
  stats: Record<string, number>;
  functions: Record<string, Function>;
}

/**
 * SetStatInput
 */
interface SetStatInput {
  entityId: string;
  statKey: string;
  value: number;
  source?: string;
}

/**
 * AddModifierInput
 */
interface AddModifierInput {
  entityId: string;
  statKey: string;
  modifier: StatModifier;
}

/**
 * DerivedStatDefinition - Extended for derived stats
 */
interface DerivedStatDefinition extends RuntimeStatDefinition {
  isDerived: true;
  formula: string;
  dependencies: string[];
}

// ============================================================================
// 7b. STAT SERVICE INTERFACES (Phase 1.3 Extraction)
// Source: src/core/ecs/services/StatPersistenceService.ts, 
//         src/core/ecs/cache/StatCache.ts,
//         src/core/ecs/logic/StatCalculator.ts
// ============================================================================

/**
 * StatPersistenceService - Database persistence layer for stats
 * Handles all Appwrite DB operations for the Stat System
 */
interface IStatPersistenceService {
  readonly isReady: boolean;
  readonly modId: string | null;
  loadSchema(templateId: string): Promise<Map<string, StatDefinition>>;
  saveSchema(templateId: string, definition: StatDefinition): Promise<void>;
  createEntityStats(entityId: string, templateId: string): Promise<void>;
  writeStat(entityId: string, statKey: string, value: number): Promise<void>;
  readStat(entityId: string, statKey: string): Promise<number | null>;
  deleteEntityStats(entityId: string): Promise<void>;
}

/**
 * StatCache - LRU cache for stat values
 * Performance optimization for frequently accessed stats
 */
interface IStatCache {
  readonly size: number;
  readonly maxSize: number;
  get(key: string): Stat | undefined;
  set(key: string, stat: Stat): void;
  has(key: string): boolean;
  delete(key: string): boolean;
  clear(): void;
  getStats(): { size: number; maxSize: number; hitRate: number };
}

/**
 * StatCalculator - Pure function class for stat calculations
 * Stateless, deterministic calculations
 */
interface IStatCalculator {
  // Static methods only - no instance
}

/**
 * StatCalculator static methods
 */
declare namespace StatCalculator {
  function calculate(
    baseValue: number,
    modifiers: StatModifier[],
    limits?: { min?: number; max?: number }
  ): StatCalculationResult;
  
  function getCalculationDetails(
    baseValue: number,
    modifiers: StatModifier[],
    limits?: { min?: number; max?: number }
  ): StatCalculationResult;
}

// ============================================================================
// 8. RELATION TYPES
// Source: src/core/ecs/types/Relation.types.ts
// ============================================================================

/**
 * Relation Type
 */
type RelationType = 'parent-child' | 'reference';

/**
 * Cascade Delete Rule
 * - cascade: Delete children when parent is deleted
 * - restrict: Prevent deletion if children exist
 * - set-null: Remove parent reference from children
 */
type CascadeDeleteRule = 'cascade' | 'restrict' | 'set-null';

/**
 * EntityRelation - Link between two entities
 */
interface EntityRelation {
  sourceId: string;
  targetId: string;
  type: RelationType;
  cascadeDelete: CascadeDeleteRule;
  $createdAt?: string;
}

/**
 * SetParentInput
 */
interface SetParentInput {
  childId: string;
  parentId: string;
  cascadeDelete?: CascadeDeleteRule;
}

/**
 * RelationQueryOptions
 */
interface RelationQueryOptions {
  sourceId?: string;
  targetId?: string;
  type?: RelationType;
  limit?: number;
  offset?: number;
}

/**
 * CascadeDeleteResult
 */
interface CascadeDeleteResult {
  deletedIds: string[];
  updatedIds: string[];
  totalAffected: number;
}

// ============================================================================
// 9. INVENTORY TYPES
// Source: src/types/Inventory.types.ts
// ============================================================================

/**
 * Item Rarity Levels
 */
type ItemRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

/**
 * Inventory Configuration
 */
interface InventoryConfig {
  maxSlots: number;
  isDynamic?: boolean;
  weightLimit?: number;
  volumeLimit?: number;
  allowedItemTypes?: string[];
  slotTypes?: Array<{
    index: number;
    type: string;
    acceptedTypes?: string[];
  }>;
}

/**
 * Inventory Slot
 */
interface InventorySlot {
  index: number;
  item: Item | null;
  type?: string;
  locked: boolean;
  acceptedTypes?: string[];
}

/**
 * Inventory Container
 */
interface Inventory {
  entityId: string;
  slots: InventorySlot[];
  maxSlots: number;
  isDynamic: boolean;
  weightLimit?: number;
  volumeLimit?: number;
  currentWeight: number;
  currentVolume: number;
  allowedItemTypes?: string[];
  metadata?: Record<string, unknown>;
}

/**
 * Item Instance
 */
interface Item {
  id: string;
  templateId: string;
  displayName: string;
  description: string;
  icon?: string;
  type: string;
  stackable: boolean;
  maxStackSize: number;
  currentStack: number;
  weight: number;
  volume: number;
  rarity: ItemRarity;
  stats?: Record<string, number>;
  durability?: number;
  metadata?: Record<string, unknown>;
}

/**
 * Item Template Definition
 */
interface ItemTemplate {
  id: string;
  displayName: string;
  description: string;
  icon?: string;
  type: string;
  stackable: boolean;
  maxStackSize: number;
  weight: number;
  volume: number;
  rarity: ItemRarity;
  defaultStats?: Record<string, number>;
  defaultDurability?: number;
  metadata?: Record<string, unknown>;
}

/**
 * AddItemResult
 */
interface AddItemResult {
  success: boolean;
  item?: Item;
  slotIndex?: number;
  error?: string;
  reason?: 'inventory_full' | 'weight_exceeded' | 'volume_exceeded' | 'item_type_not_allowed' | 'slot_type_mismatch';
}

/**
 * Inventory Events
 */
interface InventoryEvents {
  'inventory:created': { entityId: string; inventory: Inventory };
  'inventory:deleted': { entityId: string };
  'inventory:updated': { entityId: string; inventory: Inventory };
  'inventory:full': { entityId: string };
  'item:added': { entityId: string; item: Item; slotIndex: number };
  'item:removed': { entityId: string; item: Item; slotIndex: number };
  'item:moved': { entityId: string; fromSlot: number; toSlot: number };
  'item:swapped': { entityId: string; slotA: number; slotB: number };
}

// ============================================================================
// 10. EQUIPMENT TYPES
// Source: src/types/Equipment.types.ts
// ============================================================================

/**
 * Equipment slot types for different body parts/positions
 */
type EquipmentSlotType = 
  | 'weapon' | 'offhand' | 'helmet' | 'chest' | 'legs' 
  | 'boots' | 'gloves' | 'accessory1' | 'accessory2' | 'accessory3';

/**
 * Equipment stat modifier
 */
interface EquipmentStatModifier {
  statKey: string;
  type: 'flat' | 'percentage' | 'multiplicative';
  value: number;
  priority: number;
}

/**
 * Equipment slot in character's equipment panel
 */
interface EquipmentSlot {
  type: EquipmentSlotType;
  equippedItem: EquippableItem | null;
  locked: boolean;
  required: boolean;
}

/**
 * Item that can be equipped
 */
interface EquippableItem extends Item {
  isEquippable: true;
  equipmentSlot: EquipmentSlotType;
  statModifiers: EquipmentStatModifier[];
  requirements?: EquipmentRequirements;
  durability: number;
  maxDurability: number;
  repairCost?: number;
  equipmentSet?: string;
}

/**
 * Requirements to equip an item
 */
interface EquipmentRequirements {
  level?: number;
  stats?: Record<string, number>;
  class?: string;
  race?: string;
}

/**
 * Equipment Configuration
 */
interface EquipmentConfig {
  slots: Array<{
    type: EquipmentSlotType;
    required?: boolean;
    locked?: boolean;
  }>;
  allowDuplicateTypes?: boolean;
}

/**
 * Equipment Operation Result
 */
interface EquipmentResult {
  success: boolean;
  error?: string;
  reason?: 'requirements_not_met' | 'wrong_slot_type' | 'inventory_full' | 
           'item_not_equippable' | 'slot_locked' | 'item_broken';
  previousItem?: EquippableItem;
}

/**
 * Equipment Set Bonus
 */
interface EquipmentSetBonus {
  setId: string;
  setName: string;
  pieces: string[];
  bonuses: Array<{
    requiredPieces: number;
    statModifiers: EquipmentStatModifier[];
    description: string;
  }>;
}

/**
 * Equipment Events
 */
interface EquipmentEvents {
  'equipment:equipped': { entityId: string; equipmentSlot: EquipmentSlotType; item: EquippableItem; previousItem?: EquippableItem };
  'equipment:unequipped': { entityId: string; equipmentSlot: EquipmentSlotType; item: EquippableItem };
  'equipment:broken': { entityId: string; equipmentSlot: EquipmentSlotType; item: EquippableItem };
  'equipment:repaired': { entityId: string; equipmentSlot: EquipmentSlotType; item: EquippableItem; amount: number };
  'equipment:set_bonus_activated': { entityId: string; setId: string; bonus: EquipmentStatModifier[] };
  'equipment:set_bonus_deactivated': { entityId: string; setId: string };
}

// ============================================================================
// 11. PROJECT & DATA TYPES
// Source: src/core/data/types.ts
// ============================================================================

/**
 * Editor Context - Which editor is active
 */
type EditorContext = 'scene' | 'ui-editor' | 'logic-graph' | 'layers' | 'windows';

/**
 * User Role
 */
type UserRole = 'SuperAdmin' | 'Admin' | 'User' | 'Moderator';

/**
 * App Settings
 */
interface AppSettings {
  autoSave?: boolean;
  showSaveNotifications?: boolean;
  automationInterval?: number;
  backgroundColor?: string;
  buttonColor?: string;
  fontFamily?: string;
  fontSize?: number;
  defaultSectionPadding?: string;
  defaultSectionMargin?: string;
  defaultSectionBackgroundColor?: string;
  defaultColumnPadding?: string;
  defaultColumnGap?: number;
}

/**
 * Project
 */
interface Project {
  id: string;
  $id?: string;
  name: string;
  ownerId?: string;
  ownerName?: string;
  createdAt?: string;
  $createdAt?: string;
  isLive?: boolean;
  assetId?: string;
  isDefaultLauncher?: boolean;
  launcherImage?: string;
  isLocked?: boolean;
  editorContext?: EditorContext[];
  accessRole?: UserRole[];
}

/**
 * Layout
 */
interface Layout {
  id: string;
  projectId: string;
  name: 'default' | 'desktop' | 'tablet' | 'mobile';
  uiState: SectionData[];
  editorContext?: EditorContext[];
  accessRole?: UserRole[];
}

/**
 * SectionData - UI Editor section
 */
interface SectionData {
  id: string;
  columns: ColumnData[];
  style?: Record<string, unknown>;
}

/**
 * ColumnData - UI Editor column
 */
interface ColumnData {
  id: string;
  widgets: WidgetData[];
  width?: number;
  style?: Record<string, unknown>;
}

/**
 * WidgetData - Widget instance in UI
 */
interface WidgetData {
  id: string;
  type: string;
  props: Record<string, unknown>;
  style?: Record<string, unknown>;
}

/**
 * FrameConfig - Window frame configuration
 */
interface FrameConfig {
  width: number;
  height: number;
  backgroundColor?: string;
  borderRadius?: number;
  borderColor?: string;
  borderWidth?: number;
}

/**
 * WindowDesign
 */
interface WindowDesign {
  id: string;
  projectId: string;
  name: string;
  layout: SectionData[];
  frameConfig: FrameConfig;
  editorContext?: EditorContext[];
  accessRole?: UserRole[];
}

/**
 * Widget Style Override per Project
 */
interface WidgetStyleOverride {
  id: string;
  projectId: string;
  widgetType: string;
  widgetId?: string;
  styles: Record<string, unknown>;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Editor Library Config
 */
interface EditorLibraryConfig {
  id: string;
  categoryName: string;
  visibleInEditors: EditorContext[];
  createdAt?: string;
  updatedAt?: string;
}

// ============================================================================
// 12. USER & AUTH TYPES
// Source: src/core/data/types.ts, src/server/types.ts
// ============================================================================

/**
 * User
 */
interface User {
  id: string;
  email: string;
  password?: string;
  roles: string[];
}

/**
 * Role
 */
interface Role {
  id: string;
  name: string;
  permissions: string[];
}

/**
 * Permission
 */
interface Permission {
  id: number;
  action: string;
  subject: string;
}

/**
 * Module (Asset)
 */
interface Module {
  id: string;
  name: string;
  version: string;
  description: string;
  isActive: boolean;
  configSchema: Record<string, unknown> | string;
}

/**
 * Task
 */
interface Task {
  id: string;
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

/**
 * UserAssetAssignment
 */
interface UserAssetAssignment {
  id: string;
  userId: string;
  moduleId: string;
  assignedAt?: string;
  assignedBy?: string;
  isActive: boolean;
}

// ============================================================================
// 13. WIDGET MANIFEST TYPES
// Source: src/core/types/SelfManifest.ts
// ============================================================================

/**
 * Widget Property Definition
 */
interface WidgetProperty {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'select' | 'color';
  label?: string;
  defaultValue: unknown;
  options?: string[];
  optionLabels?: string[];
  description?: string;
}

/**
 * Widget Style Property
 */
interface WidgetStyleProperty {
  name: string;
  type: 'string' | 'number' | 'select' | 'color';
  label?: string;
  defaultValue: unknown;
  options?: string[];
  description?: string;
}

/**
 * Widget Styles
 */
interface WidgetStyles {
  sizing?: WidgetStyleProperty[];
  colors?: WidgetStyleProperty[];
  typography?: WidgetStyleProperty[];
  spacing?: WidgetStyleProperty[];
  borders?: WidgetStyleProperty[];
  alignment?: WidgetStyleProperty[];
  background?: WidgetStyleProperty[];
}

/**
 * Widget Manifest
 */
interface WidgetManifest {
  id: string;
  name: string;
  description: string;
  category: 'Layout' | 'Functional' | 'Deprecated';
  properties: WidgetProperty[];
  styles?: WidgetStyles;
  version?: string;
  author?: string;
}

// ============================================================================
// 14. NODE MANIFEST TYPES
// Source: src/core/types/SelfManifest.ts
// ============================================================================

/**
 * Node Port Definition
 */
interface NodePort {
  id: string;
  name: string;
  dataType: 'flow' | 'string' | 'number' | 'boolean' | 'any' | 'entity';
}

/**
 * Node Manifest
 */
interface NodeManifest {
  type: string;
  name: string;
  category: 'Event' | 'Action' | 'Data' | 'Logic' | 'Math';
  description: string;
  ports: {
    inputs: NodePort[];
    outputs: NodePort[];
  };
  version?: string;
  author?: string;
}

// ============================================================================
// 15. FUNCTION MANIFEST TYPES
// Source: src/core/types/FunctionManifest.ts
// ============================================================================

/**
 * Serialized Port for Function storage
 */
interface SerializedPort {
  id: string;
  name: string;
  type: string;
  value?: unknown;
}

/**
 * Serialized Node for Function storage
 */
interface FunctionSerializedNode {
  id: string;
  type: string;
  x: number;
  y: number;
  inputs: SerializedPort[];
  outputs: SerializedPort[];
  config?: Record<string, unknown>;
  operation?: string;
  initialValue?: number | string | boolean;
  label?: string;
}

/**
 * Serialized Group for Function storage
 */
interface SerializedGroup {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  nodeIds: string[];
  note?: string;
  parentId?: string;
}

/**
 * Function Port (exposed interface)
 */
interface FunctionPort {
  nodeId: string;
  portId: string;
  portName: string;
  portType: string;
  description?: string;
  defaultValue?: unknown;
}

/**
 * Function Interface Definition
 */
interface FunctionInterface {
  inputs: FunctionPort[];
  outputs: FunctionPort[];
}

/**
 * Widget Node Binding
 */
interface WidgetNodeBinding {
  nodeId: string;
  portId: string;
  widgetProperty: string;
  direction: 'input' | 'output' | 'bidirectional';
}

/**
 * Function Widget Binding
 */
interface FunctionWidgetBinding {
  widgetType: string;
  widgetConfig: Record<string, unknown>;
  nodeBindings: WidgetNodeBinding[];
  position?: { x: number; y: number; width?: number; height?: number };
  instanceName?: string;
}

/**
 * Function Metadata
 */
interface FunctionMetadata {
  name: string;
  description: string;
  asset: string;
  version: string;
  isFunction: true;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  tags?: string[];
  icon?: string;
}

/**
 * Complete Function Manifest
 */
interface FunctionManifest {
  id: string;
  metadata: FunctionMetadata;
  interface: FunctionInterface;
  nodes: FunctionSerializedNode[];
  connections: SerializableConnection[];
  groups: SerializedGroup[];
  widgetBindings: FunctionWidgetBinding[];
  exportedAt: string;
}

// ============================================================================
// 15a. ASSET MANAGEMENT TYPES (Phase 1.5.6)
// Source: src/core/services/AssetManagerService.ts
// ============================================================================

/**
 * Reference to a node included in an asset package.
 * Nodes are registered with NodeRegistry when asset is loaded.
 */
interface AssetNodeRef {
  /** Node type ID (e.g., 'self-org-create-task') */
  nodeId: string;
  /** Display name for the node */
  name: string;
  /** Category for node library placement */
  category: string;
  /** Path to node definition JSON file (relative to asset folder) */
  definitionFile: string;
}

/**
 * Reference to a widget included in an asset package.
 * Widgets are registered with WidgetRegistryService when asset is loaded.
 */
interface AssetWidgetRef {
  /** Widget type ID (e.g., 'self-org-feature-panel') */
  widgetId: string;
  /** Display name for the widget */
  name: string;
  /** Category for widget library placement */
  category: string;
  /** Path to widget definition JSON file (relative to asset folder) */
  definitionFile: string;
}

/**
 * Reference to a function included in an asset package.
 * Functions are reusable logic graph subgraphs.
 */
interface AssetFunctionRef {
  /** Function ID (e.g., 'self-org-kanban-logic') */
  functionId: string;
  /** Display name for the function */
  name: string;
  /** Description of what the function does */
  description: string;
  /** Path to function definition JSON file (relative to asset folder) */
  definitionFile: string;
}

/**
 * Complete Asset Manifest defining all contents of an asset package.
 * Located at: /assets/{assetId}/manifest.json
 */
interface AssetManifest {
  /** Unique asset identifier */
  id: string;
  /** Display name */
  name: string;
  /** Detailed description */
  description: string;
  /** SemVer version string */
  version: string;
  /** Author name or organization */
  author: string;
  /** Asset category for filtering */
  category: 'productivity' | 'game-system' | 'ui-kit' | 'utility' | 'custom';
  /** Associated tags for search */
  tags: string[];
  /** Preview image URL (optional) */
  thumbnail?: string;
  /** When the asset was created */
  createdAt: string;
  /** Last modification date */
  updatedAt: string;
  /** Minimum GameForge version required */
  minGameForgeVersion?: string;
  /** Node references included in this asset */
  nodes: AssetNodeRef[];
  /** Widget references included in this asset */
  widgets: AssetWidgetRef[];
  /** Function references included in this asset */
  functions: AssetFunctionRef[];
  /** Asset dependencies (other asset IDs) */
  dependencies?: string[];
}

/**
 * Summary of an asset for display in lists/dialogs.
 * Returned by AssetManagerService.getAvailableAssets()
 */
interface AssetSummary {
  /** Unique asset identifier */
  id: string;
  /** Display name */
  name: string;
  /** Short description */
  description: string;
  /** Asset category */
  category: string;
  /** Preview thumbnail URL */
  thumbnail?: string;
  /** Whether this asset is currently loaded */
  isLoaded: boolean;
  /** Count of nodes in this asset */
  nodeCount: number;
  /** Count of widgets in this asset */
  widgetCount: number;
  /** Count of functions in this asset */
  functionCount: number;
}

/**
 * Event payload when an asset is loaded.
 */
interface AssetLoadedEvent {
  /** The loaded asset's ID */
  assetId: string;
  /** Full manifest of the loaded asset */
  manifest: AssetManifest;
  /** Timestamp when loaded */
  loadedAt: number;
}

/**
 * Event payload when an asset is saved (SuperAdmin only).
 */
interface AssetSavedEvent {
  /** The saved asset's ID */
  assetId: string;
  /** Full manifest of the saved asset */
  manifest: AssetManifest;
  /** User ID who saved it */
  author: string;
  /** Timestamp when saved */
  savedAt: number;
}

/**
 * Event payload when an asset is unloaded.
 */
interface AssetUnloadedEvent {
  /** The unloaded asset's ID */
  assetId: string;
  /** Timestamp when unloaded */
  unloadedAt: number;
}

/**
 * AssetManagerService state snapshot (for debugging).
 */
interface AssetManagerState {
  /** Number of currently loaded assets */
  loadedCount: number;
  /** Number of available assets (not loaded) */
  availableCount: number;
  /** IDs of loaded assets */
  loadedAssetIds: string[];
  /** Debug mode enabled */
  debugEnabled: boolean;
}

/**
 * Progress event for Asset Instantiation process.
 * Published via EventBus on 'instantiation:progress' channel.
 * Source: src/core/services/AssetInstantiationService.ts
 * 
 * @version 2.0.0 (2025-12-17) - Added UI_LOADING and FINAL_COMPLETE stages
 * 
 * STAGE FLOW:
 *   INIT (0%) → SCHEMA_CHECK (10%) → CREATING_COLLECTIONS (20-50%) → 
 *   CREATING_FIELDS (50-60%) → INDEXING (60-70%) → DATA_SEEDING (70%) → 
 *   COMPLETE (80%) → UI_LOADING (85%) → FINAL_COMPLETE (100%)
 * 
 * BUGFIX: Modal closes only on FINAL_COMPLETE/ERROR, not on COMPLETE!
 */
interface InstantiationProgressEvent {
  /** Current stage of the instantiation process */
  stage: 'INIT' | 'SCHEMA_CHECK' | 'CREATING_COLLECTIONS' | 'CREATING_FIELDS' | 'INDEXING' | 'DATA_SEEDING' | 'COMPLETE' | 'UI_LOADING' | 'FINAL_COMPLETE' | 'ERROR';
  /** Human-readable message about current progress */
  message: string;
  /** Completion percentage (0-100) */
  percent: number;
}

// ============================================================================
// 15b. DATABASE CONFIGURATION TYPES (Phase 1.5.9)
// Source: src/core/services/DatabaseConfigService.ts,
//         src/core/data/adapters/*.ts
// ============================================================================

/**
 * Supported database types for Template Admin multi-database system
 */
type DatabaseType = 'appwrite' | 'firebase' | 'mongodb' | 'supabase';

/**
 * Database configuration for Template Admin
 * Stores connection information for external databases
 */
interface DatabaseConfig {
  /** Unique identifier (UUID) */
  id: string;
  
  /** Database type */
  type: DatabaseType;
  
  /** Display name for UI */
  name: string;
  
  /** Connection endpoint/URL */
  endpoint?: string;
  
  /** Project/Database ID */
  projectId?: string;
  
  /** API Key / Token */
  apiKey?: string;
  
  /** Database ID (for Appwrite) */
  databaseId?: string;
  
  /** Storage Bucket ID (for Appwrite) */
  bucketId?: string;
  
  /** Firebase-specific config */
  firebaseConfig?: {
    apiKey?: string;
    projectId?: string;
    storageBucket?: string;
  };
  
  /** MongoDB connection string */
  mongoConnectionString?: string;
  
  /** Supabase-specific config */
  supabaseUrl?: string;
  supabaseKey?: string;
  
  /** Creation timestamp */
  createdAt: number;
  
  /** Last tested timestamp */
  lastTested?: number;
  
  /** Last test result */
  testStatus?: 'success' | 'failed';
}

/**
 * Connection test result
 */
interface ConnectionTestResult {
  /** Whether connection was successful */
  success: boolean;
  
  /** Human-readable message */
  message: string;
  
  /** Error details (if failed) */
  error?: string;
  
  /** Timestamp of test */
  timestamp: number;
}

/**
 * Database Adapter Interface - Unified API for all database backends
 */
interface IDatabaseAdapter {
  /** Connect to database */
  connect(): Promise<boolean>;
  
  /** Disconnect from database */
  disconnect(): Promise<void>;
  
  /** Create a new document/record */
  create<T>(collection: string, data: T): Promise<T & { id: string }>;
  
  /** Read a document/record by ID */
  getById<T>(collection: string, id: string): Promise<(T & { id: string }) | null>;
  
  /** Read all documents/records from a collection */
  getAll<T>(collection: string): Promise<(T & { id: string })[]>;
  
  /** Update a document/record */
  update<T>(collection: string, id: string, data: Partial<T>): Promise<T & { id: string }>;
  
  /** Delete a document/record */
  delete(collection: string, id: string): Promise<void>;
  
  /** Query with filters */
  query<T>(
    collection: string,
    queries: Array<{ field: string; operator: string; value: any }>
  ): Promise<(T & { id: string })[]>;
  
  /** Batch operations */
  batchCreate<T>(collection: string, items: T[]): Promise<(T & { id: string })[]>;
}

/**
 * DatabaseConfigService state snapshot (for debugging)
 */
interface DatabaseConfigServiceState {
  /** Number of configured databases */
  configCount: number;
  
  /** IDs of all configured databases */
  configIds: string[];
  
  /** Database types in use */
  typesInUse: DatabaseType[];
  
  /** Debug mode enabled */
  debugEnabled: boolean;
}

/**
 * DatabaseContextManager snapshot (Dataflow trigger)
 */
interface DatabaseContextSnapshot {
  /** Active configuration ID or null when default */
  activeConfigId: string | null;
  /** Human readable config name */
  activeName: string;
  /** Database type (appwrite/firebase/mongodb/supabase) */
  activeType: DatabaseType;
  /** Resolved databaseId for CRUD operations */
  databaseId: string;
  /** Total number of saved configs */
  totalConfigs: number;
}

// ============================================================================
// 15c. LAUNCHER AUTH TYPES (Phase 1.5.11)
// Source: src/core/types/launcher.types.ts,
//         src/core/services/LauncherAuthService.ts,
//         src/core/auth/LauncherContextProvider.tsx
// ============================================================================

/**
 * Launch Token Structure
 * 
 * JWT Payload for Launcher-Auth (signed by GameForge Launcher)
 */
interface LaunchToken {
  /** User ID of the Template Admin */
  userId: string;
  
  /** Template ID (unique identifier) */
  templateId: string;
  
  /** Device ID for hardware binding (optional) */
  deviceId: string;
  
  /** Permissions for this template */
  permissions: ('read' | 'write' | 'admin')[];
  
  /** Timestamp of the launch event (Unix ms) */
  launchTimestamp: number;
  
  /** Token expiration (Unix ms) */
  expiresAt: number;
  
  /** Session nonce (prevents token replay) */
  sessionNonce: string;
}

/**
 * JWT Claims Structure
 * 
 * Extends LaunchToken with standard JWT claims
 */
interface LaunchTokenClaims extends LaunchToken {
  /** Issuer: always 'gameforge-launcher' */
  iss: 'gameforge-launcher';
  
  /** Audience: Template ID */
  aud: string;
  
  /** Issued At (Unix seconds) */
  iat?: number;
  
  /** Expiration Time (Unix seconds) */
  exp?: number;
}

/**
 * Launcher Context Error Codes
 */
type LauncherContextErrorCode = 
  | 'NOT_LAUNCHER'       // Template was started directly (no window.opener)
  | 'TOKEN_EXPIRED'      // JWT Token expired
  | 'TOKEN_INVALID'      // JWT Signature invalid
  | 'TOKEN_MISSING'      // No token in URL query string
  | 'TOKEN_REVOKED'      // Token revoked by server (blacklist)
  | 'NETWORK_ERROR';     // Server unreachable (validation failed)

/**
 * Launcher Auth State
 * 
 * React Context State for LauncherContextProvider
 */
interface LauncherAuthState {
  /** Is user authenticated via Launcher? */
  isAuthenticated: boolean;
  
  /** Decoded Launch Token (if authenticated) */
  token: LaunchToken | null;
  
  /** Auth Error (if not authenticated) */
  error: LauncherContextError | null;
  
  /** Loading state during token validation */
  isLoading: boolean;
}

/**
 * Connection Test Result (for Layer 1 Check)
 */
interface LauncherContextCheck {
  /** Has window.opener? */
  hasWindowOpener: boolean;
  
  /** Has launchToken query parameter? */
  hasLaunchToken: boolean;
  
  /** Is Launcher Context present? (OR of both) */
  isLauncherContext: boolean;
  
  /** Timestamp of the check */
  timestamp: number;
}

/**
 * Token Validation Result (for Layer 2 Check)
 */
interface TokenValidationResult {
  /** Is token valid? */
  valid: boolean;
  
  /** Decoded Claims (if valid) */
  claims: LaunchTokenClaims | null;
  
  /** Error Message (if invalid) */
  error: string | null;
  
  /** Error Code (if invalid) */
  errorCode: LauncherContextErrorCode | null;
}

/**
 * Token Refresh Request
 */
interface TokenRefreshRequest {
  /** Current Token (expired) */
  currentToken: string;
  
  /** Session Nonce */
  sessionNonce: string;
}

/**
 * Token Refresh Response
 */
interface TokenRefreshResponse {
  /** New Token */
  token: string;
  
  /** New Expiration Date (Unix ms) */
  expiresAt: number;
}

/**
 * Event payload when launcher auth initializes
 */
interface LauncherAuthInitializedEvent {
  /** Has launch token? */
  hasToken: boolean;
  
  /** Timestamp */
  timestamp: number;
}

/**
 * Event payload when launcher auth succeeds
 */
interface LauncherAuthSuccessEvent {
  /** User ID */
  userId: string;
  
  /** Template ID */
  templateId: string;
  
  /** Timestamp */
  timestamp: number;
}

/**
 * Event payload when launcher auth fails
 */
interface LauncherAuthFailedEvent {
  /** Error code */
  errorCode: LauncherContextErrorCode;
  
  /** Timestamp */
  timestamp: number;
}

/**
 * Event payload when launcher token expires
 */
interface LauncherAuthExpiredEvent {
  /** Timestamp */
  timestamp: number;
}

// ============================================================================
// 15d. SCHEMA ANALYZER TYPES (Phase 1.5.10)
// Source: src/core/services/SchemaAnalyzerService.ts,
//         src/core/ui/editors/DatabaseEditor.tsx
// ============================================================================

/**
 * Reference to a Node in the Logic Graph that uses a database field
 */
interface NodeRef {
  /** Unique node identifier */
  nodeId: string;
  
  /** Node type (e.g., 'TaskCreateNode', 'UserQueryNode') */
  nodeType: string;
  
  /** Display name of the node */
  nodeName: string;
  
  /** Port ID if specific port uses the field */
  portId?: string;
}

/**
 * Usage information for a specific database field
 * Tracks which nodes create, read, update, or delete this field
 */
interface FieldUsage {
  /** Collection name */
  collection: string;
  
  /** Field name */
  field: string;
  
  /** Nodes that create this field */
  creates: NodeRef[];
  
  /** Nodes that read this field */
  reads: NodeRef[];
  
  /** Nodes that update this field */
  updates: NodeRef[];
  
  /** Nodes that delete this field */
  deletes: NodeRef[];
}

/**
 * Usage information for an entire collection
 * Aggregates field usage across the collection
 */
interface CollectionUsage {
  /** Collection name */
  collection: string;
  
  /** Map of field names to their usage information */
  fields: Map<string, FieldUsage>;
  
  /** Total number of nodes referencing this collection */
  totalNodes: number;
}

/**
 * Serialized node structure for analysis
 */
interface SerializedNode {
  /** Node ID */
  id: string;
  
  /** Node type */
  type: string;
  
  /** Optional display name */
  name?: string;
  
  /** Node data (collection, fields, etc.) */
  data?: any;
  
  /** Input ports */
  inputs?: Record<string, any>;
  
  /** Output ports */
  outputs?: Record<string, any>;
}

/**
 * Serialized graph structure for analysis
 */
interface SerializedGraph {
  /** All nodes in the graph */
  nodes: SerializedNode[];
  
  /** All connections between nodes */
  connections: any[];
}

// ============================================================================
// 16. EXECUTION TYPES
// Source: src/core/graph/IExecutable.ts
// ============================================================================

/**
 * Execution Context - passed to node during execution
 */
interface ExecutionContext {
  timestamp: number;
  mode: 'full' | 'incremental' | 'debug';
  triggeredBy?: NodeId;
  debug?: boolean;
}

/**
 * Execution Result
 */
interface ExecutionResult {
  outputs: Record<string, unknown>;
  executionTimeMs?: number;
  error?: {
    message: string;
    portId?: string;
    recoverable: boolean;
  };
}

/**
 * IExecutable - Core interface for all executable nodes
 */
interface IExecutable {
  readonly id: NodeId;
  execute(
    inputs: Record<string, unknown>,
    context: ExecutionContext
  ): Promise<ExecutionResult>;
}

// ============================================================================
// 17. EVENT PAYLOADS
// ============================================================================

/**
 * EventPayload Type-Map
 * 
 * Ermöglicht typisierte Event-Subscriptions:
 * eventBus.subscribe<EventPayload['layer:item-added']>('layer:item-added', handler)
 */
interface EventPayload {
  // ========== Layer Events ==========
  'layer:item-added': { item: LayerItem };
  'layer:item-removed': { itemId: string };
  'layer:item-updated': { item: LayerItem };
  
  // ========== Canvas Events ==========
  'canvas:item-loaded': { layerItemId: string; canvasId: string };
  'canvas:item-unloaded': { layerItemId: string };
  'canvas:selection-changed': { nodes: Set<string>; groups: Set<string> };
  'canvas:viewbox-changed': { viewBox: ViewBox };
  'canvas:nodes-moved': { nodeIds: string[]; positions: Array<{ x: number; y: number }> };
  'canvas:drag-ended': { nodeIds: string[] };
  'canvas:group-selected': { groupId: string; ctrlKey?: boolean; shiftKey?: boolean };
  
  // ========== Layer Panel Events ==========
  'layer:node-selected': { nodeId: string; ctrlKey?: boolean };
  'layer:group-selected': { groupId: string; ctrlKey?: boolean };
  'layer:clear-selection': void;
  
  // ========== Logic Graph Events ==========
  'logicgraph:group:created': { group: Group };
  'logicgraph:group:deleted': { groupId: string };
  'logicgraph:group:updated': { group: Group };
  'logicgraph:group:collapsed': { groupId: string };
  'logicgraph:group:expanded': { groupId: string };
  'logicgraph:connection:created': { connection: SerializableConnection };
  'logicgraph:connection:removed': { connectionId: string };
  'logicgraph:node:created': { nodeId: string; nodeType: string };
  'logicgraph:node:removed': { nodeId: string };
  
  // ========== UI Editor Events ==========
  'ui:widget-added': { widgetId: string; position: { x: number; y: number } };
  'ui:widget-selected': { widgetId: string };
  'ui:widget-style-changed': { widgetId: string; prop: string; value: unknown };
  'ui:element-selected': { elementId: string; elementType: string };
  'ui:editor-tab-changed': { tabId: string; previousTabId?: string };
  'window:created': { windowId: string };
  'window:updated': { windowId: string; changes: Partial<WindowDesign> };
  'window:deleted': { windowId: string };
  
  // ========== ECS Events ==========
  'ecs:entity-created': { entityId: string };
  'ecs:entity-destroyed': { entityId: string };
  'ecs:component-added': { entityId: string; componentId: string; componentType: string };
  'ecs:component-removed': { entityId: string; componentId: string };
  'ecs:component-updated': { entityId: string; componentId: string; prop: string; value: unknown };
  
  // ========== Stat Events ==========
  'stat:changed': StatChangeEvent;
  'ecs:stats-updated': { entityId: string };
  'ecs:stat-calculated': { entityId: string; statId: string; value: number };
  
  // ========== Template Events ==========
  'ecs:template-instantiated': { templateId: string; entityId: string };
  
  // ========== Project Events ==========
  'project:loaded': { projectId: string };
  'project:saved': { projectId: string; timestamp: number };
  'project:closed': { projectId: string };
  'file:save': void;
  
  // ========== Auth Events ==========
  'auth:login-success': { userId: string };
  'auth:logout': void;
  'auth:session-expired': void;
  
  // ========== Asset Events (Phase 1.5.6 - AssetManagerService) ==========
  'asset:loaded': AssetLoadedEvent;
  'asset:saved': AssetSavedEvent;
  'asset:unloaded': AssetUnloadedEvent;
  'asset:registered': { assetId: string };
  'asset:deleted': { assetId: string };

  // ========== Drop Events ========== 
  'drop:roll-requested': DropRollRequestedPayload;
  'drop:roll-completed': DropRollCompletedPayload;
  
  // ========== Graph Execution Events ==========
  'graph:execution-started': { graphId: string };
  'graph:execution-completed': { graphId: string; result: unknown };
  'graph:node-executed': { nodeId: string; inputs: Record<string, unknown>; outputs: Record<string, unknown> };
  'graph:execution-error': { nodeId: string; error: string };
  
  // ========== Inventory Events (from InventoryEvents) ==========
  'inventory:created': InventoryEvents['inventory:created'];
  'inventory:deleted': InventoryEvents['inventory:deleted'];
  'inventory:updated': InventoryEvents['inventory:updated'];
  'inventory:full': InventoryEvents['inventory:full'];
  'item:added': InventoryEvents['item:added'];
  'item:removed': InventoryEvents['item:removed'];
  'item:moved': InventoryEvents['item:moved'];
  'item:swapped': InventoryEvents['item:swapped'];
  
  // ========== Equipment Events (from EquipmentEvents) ==========
  'equipment:equipped': EquipmentEvents['equipment:equipped'];
  'equipment:unequipped': EquipmentEvents['equipment:unequipped'];
  'equipment:broken': EquipmentEvents['equipment:broken'];
  'equipment:repaired': EquipmentEvents['equipment:repaired'];
  'equipment:set_bonus_activated': EquipmentEvents['equipment:set_bonus_activated'];
  'equipment:set_bonus_deactivated': EquipmentEvents['equipment:set_bonus_deactivated'];
}

// ============================================================================
// 18. SERVICE INTERFACES (Stubs für Type-Referenz)
// ============================================================================

/**
 * EventCallback
 */
type EventCallback = (...args: unknown[]) => void | Promise<void>;

/**
 * Initialization State
 */
type InitializationState = 'idle' | 'loading' | 'ready' | 'error';

/**
 * Services Collection
 */
interface ServicesCollection {
  layerLibrary: ILayerLibraryService;
  canvasSession: ICanvasSessionService;
  groupService: ILogicGraphGroupService;
  nodeCreation: INodeCreationService;
  persistence: ILogicGraphPersistenceService;
}

/**
 * LayerLibraryService Interface
 */
interface ILayerLibraryService {
  getInstance(): ILayerLibraryService;
  initialize(projectId: string): Promise<void>;
  getItem(id: string): LayerItem | undefined;
  getAllItems(): LayerItem[];
  addItem(item: LayerItem): void;
  updateItem(item: LayerItem): void;
  deleteItem(id: string): void;
  save(): void;
  load(): void;
}

/**
 * CanvasSessionService Interface
 */
interface ICanvasSessionService {
  getInstance(): ICanvasSessionService;
  initialize(graph: IGraph, groupService: ILogicGraphGroupService): void;
  loadItem(layerItemId: string): void;
  unloadItem(layerItemId: string): void;
  isLoaded(layerItemId: string): boolean;
  restoreAllItems(): void;
  getMapping(layerItemId: string): CanvasItemMapping | undefined;
}

/**
 * LogicGraphGroupService Interface
 */
interface ILogicGraphGroupService {
  getInstance(): ILogicGraphGroupService;
  createGroup(data: Partial<Group>): Group;
  getGroup(id: string): Group | undefined;
  getAllGroups(): Group[];
  updateGroup(id: string, data: Partial<Group>): void;
  deleteGroup(id: string): void;
  toggleCollapsed(id: string): void;
  addNodeToGroup(groupId: string, nodeId: string): void;
  removeNodeFromGroup(groupId: string, nodeId: string): void;
}

/**
 * NodeCreationService Interface
 */
interface INodeCreationService {
  createNode(type: string, x: number, y: number): SerializableNode;
  getNodeTypes(): string[];
}

/**
 * LogicGraphPersistenceService Interface
 */
interface ILogicGraphPersistenceService {
  saveGraph(): void;
  loadGraph(): void;
  serialize(): string;
  deserialize(data: string): void;
  exportFunction(groupId: string): FunctionManifest;
  importFunction(manifest: FunctionManifest): void;
}

/**
 * Graph Interface
 */
interface IGraph {
  addNode(node: SerializableNode): void;
  removeNode(id: string): void;
  getNode(id: string): SerializableNode | undefined;
  getAllNodes(): SerializableNode[];
  addConnection(connection: SerializableConnection): void;
  removeConnection(id: string): void;
  getConnections(): SerializableConnection[];
  getConnectionsForNode(nodeId: string): SerializableConnection[];
}

/**
 * Canvas Item Mapping
 */
interface CanvasItemMapping {
  layerItemId: string;
  canvasId: string;
  type: 'node' | 'group';
}

// ============================================================================
// 19. DEBUG TYPES
// ============================================================================

/**
 * Debug Trigger
 */
interface DebugTrigger {
  id: string;
  name: string;
  command: string;
  expected_log: string;
  safe: boolean;
  revertible: boolean;
  category?: string;
  description?: string;
}

/**
 * Debug Log Entry
 */
interface DebugLogEntry {
  timestamp: string;
  level: 'debug' | 'info' | 'warn' | 'error';
  source: string;
  message: string;
  data?: unknown;
}

/**
 * Drag State Types
 */
interface ConnectionDragState {
  isDragging: boolean;
  sourceNodeId: string | null;
  sourcePortName: string | null;
  sourcePortType: PortType | null;
  isOutputPort: boolean;
  currentMouseX: number;
  currentMouseY: number;
  targetNodeId: string | null;
  targetPortName: string | null;
  isValidConnection: boolean;
}

interface NodeDragState {
  isDragging: boolean;
  draggedNodeId: string | null;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  deltaX: number;
  deltaY: number;
}

interface GroupDragState {
  active: boolean;
  groupId: string | null;
  startX: number;
  startY: number;
}

// ============================================================================
// 21. DATABASE COLLECTION TYPES (Added 2025-11-30)
// Source: docs/architecture/DATABASE_SCHEMA.md
// ============================================================================

/**
 * Asset Registry Entry - Synchronisiert lokale Assets mit Appwrite
 */
interface AssetRegistryDocument {
  $id: string;
  assetId: string;
  projectId: string;
  name: string;
  type: 'image' | 'audio' | 'video' | 'json' | 'other';
  localPath?: string;
  cloudUrl?: string;
  syncStatus: 'pending' | 'synced' | 'error';
  fileSize?: number;
  mimeType?: string;
  metadata?: string; // JSON
  createdAt: string;
  updatedAt: string;
}

/**
 * Drop Entry - Einzelner Drop in einer Drop-Table
 */
interface DropEntry {
  itemId: string;
  chance: number;        // 0.0 - 1.0
  quantity: { min: number; max: number };
  rarity?: string;
  targetModId?: string;  // Cross-Mod Drop
  conditions?: Record<string, unknown>;
}

/**
 * Drop Table Document - Konfiguration einer Drop-Tabelle
 */
interface DropTableDocument {
  $id: string;
  tableId: string;
  name: string;
  modId: string;
  triggerType: 'task_complete' | 'achievement' | 'manual' | 'event';
  triggerCondition?: string; // JSON
  entries: string; // JSON Array von DropEntry
  isActive: boolean;
  priority?: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Launcher Drop Rule - Cross-Mod Drop-Regeln
 */
interface LauncherDropRuleDocument {
  $id: string;
  ruleId: string;
  sourceModId: string;
  targetModId: string;
  eventType: 'task_complete' | 'achievement_unlock' | 'level_up' | 'custom';
  dropTableId?: string;
  rewardType?: 'xp' | 'item' | 'currency' | 'cosmetic';
  rewardConfig?: string; // JSON
  isEnabled: boolean;
  createdAt: string;
}

/**
 * Achievement Definition - Master-Liste aller Achievements
 */
interface AchievementDefinitionDocument {
  $id: string;
  achievementId: string;
  modId: string;
  name: string;
  description?: string;
  iconUrl?: string;
  category?: string;
  conditionType: 'reach_level' | 'complete_tasks' | 'collect_items' | 'custom';
  conditionConfig: string; // JSON: { type, value, target }
  rewardConfig?: string; // JSON: { xp, items, titles }
  isHidden?: boolean;
  sortOrder?: number;
  createdAt: string;
}

/**
 * User Achievement - Junction Table für User ↔ Achievement
 */
interface UserAchievementDocument {
  $id: string;
  userId: string;
  achievementId: string;
  progress: number; // 0-100
  isUnlocked: boolean;
  unlockedAt?: string;
  notified?: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * User Progression - XP, Level, Progression pro User pro Mod
 */
interface UserProgressionDocument {
  $id: string;
  userId: string;
  modId: string;
  xp: number;
  level: number;
  xpToNextLevel: number;
  totalXpEarned: number;
  prestigeLevel?: number;
  titles?: string; // JSON Array
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 22. LAUNCHER API TYPES (Added Phase 0.7)
// Source: docs/architecture/LAUNCHER_ARCHITECTURE.md
// ============================================================================

/**
 * Drop Event - Fired when a task/achievement triggers a drop
 */
interface DropEvent {
  eventType: 'task_complete' | 'achievement' | 'manual' | 'event';
  sourceModId: string;
  targetModId?: string;
  dropTableId?: string;
  context: Record<string, any>;
}

/**
 * Result of a drop roll
 */
interface DropResult {
  success: boolean;
  dropId: string;
  items: {
    itemId: string;
    quantity: number;
    rarity?: string;
  }[];
  targetModId: string;
  error?: string;
}

/**
 * Pending drop waiting to be claimed
 */
interface PendingDrop {
  dropId: string;
  userId: string;
  items: DropResult['items'];
  sourceModId: string;
  targetModId: string;
  createdAt: string;
  expiresAt?: string;
}

/**
 * Claimed drop result
 */
interface ClaimedDrop extends PendingDrop {
  claimedAt: string;
  status: 'claimed' | 'expired' | 'failed';
}

/**
 * Event payload when a roll is requested
 */
interface DropRollRequestedPayload {
  requestId: string;
  tableId: string;
  source: 'service' | 'node' | 'ui';
  triggerType?: DropTableDocument['triggerType'];
  context?: Record<string, unknown>;
  timestamp: number;
}

/**
 * Event payload when a roll is completed
 */
interface DropRollCompletedPayload {
  requestId: string;
  tableId: string;
  success: boolean;
  result?: DropResult;
  error?: string;
  timestamp: number;
}

/**
 * Cross-mod event for broadcasting
 */
interface CrossModEvent {
  eventId: string;
  eventType: string;
  sourceModId: string;
  targetModId?: string; // undefined = broadcast to all
  payload: Record<string, any>;
  timestamp: string;
}

/**
 * Installed mod info for a user
 */
interface InstalledMod {
  modId: string;
  userId: string;
  version: string;
  installedAt: string;
  updatedAt?: string;
  acceptsDrops: boolean;
  dropInterfaces: string[]; // ['item', 'currency', 'xp']
  sendRewards: boolean;
  isActive: boolean;
}

/**
 * Result of mod installation
 */
interface InstallResult {
  success: boolean;
  modId: string;
  version: string;
  installedAt: string;
  error?: string;
}

/**
 * Mod subscription for events
 */
interface ModSubscription {
  modId: string;
  eventTypes: string[];
  createdAt: string;
}

/**
 * XP addition result
 */
interface XPResult {
  success: boolean;
  userId: string;
  previousXP: number;
  addedXP: number;
  newXP: number;
  previousLevel: number;
  newLevel: number;
  leveledUp: boolean;
}

/**
 * Launcher API Interface - Main contract for Studio ↔ Launcher communication
 */
interface LauncherAPI {
  // Drop System
  fireDrop(event: DropEvent): Promise<DropResult>;
  getPendingDrops(userId: string): Promise<PendingDrop[]>;
  claimDrop(dropId: string): Promise<ClaimedDrop>;
  
  // Progression
  getUserProgress(userId: string): Promise<UserProgressionDocument>;
  addXP(userId: string, amount: number, source: string): Promise<XPResult>;
  
  // Mods
  getInstalledMods(userId: string): Promise<InstalledMod[]>;
  installMod(userId: string, modId: string, version: string): Promise<InstallResult>;
  uninstallMod(userId: string, modId: string): Promise<void>;
  
  // Events
  broadcast(event: Omit<CrossModEvent, 'eventId' | 'timestamp'>): Promise<void>;
  subscribe(modId: string, eventTypes: string[]): Promise<ModSubscription>;
  unsubscribe(modId: string): Promise<void>;
}

// ============================================================================
// 23. EXPORTS
// ============================================================================

export {
  // Graph Types
  NodeId,
  PortDataType,
  PortType,
  IPort,
  INodeInput,
  INodeOutput,
  SerializableConnection,
  SerializableNode,
  ConnectionValidationResult,
  
  // Layer Library Types
  CanvasStatus,
  LayerItemType,
  NodeMetadata,
  GroupMetadata,
  LayerItem,
  LayerLibrary,
  
  // Group Types
  Group,
  NodeOffset,
  ViewBox,
  
  // ECS Core Types
  EntityRuntimeId,
  ComponentClass,
  IComponent,
  ISystem,
  SystemRegistration,
  
  // Entity Types
  Entity,
  CreateEntityInput,
  UpdateEntityInput,
  EntityQueryOptions,
  
  // Template Types
  PropertyDefinition,
  StatDefinition,
  EntityTemplate,
  CreateTemplateInput,
  TemplateQueryOptions,
  TemplateValidationError,
  TemplateValidationResult,
  
  // Stat Types
  Stat,
  StatModifier,
  RuntimeStatDefinition,
  StatChangeEvent,
  StatCalculationResult,
  FormulaContext,
  SetStatInput,
  AddModifierInput,
  DerivedStatDefinition,
  
  // Relation Types
  RelationType,
  CascadeDeleteRule,
  EntityRelation,
  SetParentInput,
  RelationQueryOptions,
  CascadeDeleteResult,
  
  // Inventory Types
  ItemRarity,
  InventoryConfig,
  InventorySlot,
  Inventory,
  Item,
  ItemTemplate,
  AddItemResult,
  InventoryEvents,
  
  // Equipment Types
  EquipmentSlotType,
  EquipmentStatModifier,
  EquipmentSlot,
  EquippableItem,
  EquipmentRequirements,
  EquipmentConfig,
  EquipmentResult,
  EquipmentSetBonus,
  EquipmentEvents,
  
  // Project & Data Types
  EditorContext,
  UserRole,
  AppSettings,
  Project,
  Layout,
  SectionData,
  ColumnData,
  WidgetData,
  FrameConfig,
  WindowDesign,
  WidgetStyleOverride,
  EditorLibraryConfig,
  
  // User & Auth Types
  User,
  Role,
  Permission,
  Module,
  Task,
  UserAssetAssignment,
  
  // Widget Manifest Types
  WidgetProperty,
  WidgetStyleProperty,
  WidgetStyles,
  WidgetManifest,
  
  // Node Manifest Types
  NodePort,
  NodeManifest,
  
  // Function Manifest Types
  SerializedPort,
  FunctionSerializedNode,
  SerializedGroup,
  FunctionPort,
  FunctionInterface,
  WidgetNodeBinding,
  FunctionWidgetBinding,
  FunctionMetadata,
  FunctionManifest,
  
  // Execution Types
  ExecutionContext,
  ExecutionResult,
  IExecutable,
  
  // Event Types
  EventPayload,
  EventCallback,
  
  // Service Types
  InitializationState,
  ServicesCollection,
  ILayerLibraryService,
  ICanvasSessionService,
  ILogicGraphGroupService,
  INodeCreationService,
  ILogicGraphPersistenceService,
  IGraph,
  CanvasItemMapping,
  
  // Debug Types
  DebugTrigger,
  DebugLogEntry,
  ConnectionDragState,
  NodeDragState,
  GroupDragState,
  
  // Database Collection Types (Added 2025-11-30)
  AssetRegistryDocument,
  DropEntry,
  DropTableDocument,
  LauncherDropRuleDocument,
  AchievementDefinitionDocument,
  UserAchievementDocument,
  UserProgressionDocument,
  
  // Launcher API Types (Added 2025-11-30 - Phase 0.7)
  LauncherAPI,
  DropEvent,
  DropResult,
  DropRollRequestedPayload,
  DropRollCompletedPayload,
  PendingDrop,
  ClaimedDrop,
  CrossModEvent,
  InstalledMod,
  InstallResult,
  ModSubscription,
  XPResult,
  
  // Dataflow Debugging Types (Added 2025-11-30 - Phase 0.10)
  DebugServiceEntry,
  ServiceCategoryGroup,
  DataflowDebuggingState,
  DebugToggleEvent,
  DebugBatch,
  DataflowDebugStep
}

// ============================================================================
// 21. DATAFLOW DEBUGGING TYPES (Added 2025-11-30)
// Source: src/core/ui/admin/dataflow-debugging/types.ts
// ============================================================================

/**
 * Debug-Flag Kategorie
 */
export type ServiceCategory = 
  | 'ecs'           // Entity Component System
  | 'graph'         // Logic Graph Engine
  | 'services'      // Core Services
  | 'ui'            // UI Components
  | 'debug'         // Debug/Dev Tools
  | 'library'       // Library Components
  | 'utils'         // Utilities
  | 'server'        // Server/Auth
  | 'data'          // Data Layer
  | 'rendering';    // Rendering System

/**
 * Einzelner Debug-Service Eintrag
 */
interface DebugServiceEntry {
  /** Einzigartige ID des Services */
  id: string;
  
  /** Anzeigename */
  name: string;
  
  /** Pfad zur Datei (relativ zu src/) */
  filePath: string;
  
  /** Kategorie für Gruppierung */
  category: ServiceCategory;
  
  /** Anzahl Codezeilen */
  lineCount: number;
  
  /** Debug-Flag Name (window.__DEBUG_XXX__) */
  debugFlagName: string;
  
  /** Ob Debug aktuell aktiviert ist */
  isEnabled: boolean;
  
  /** Beschreibung was geloggt wird */
  description?: string;
  
  /** Erwartete Log-Prefixes */
  logPrefixes: string[];
}

/**
 * Kategorie-Gruppe für die UI
 */
interface ServiceCategoryGroup {
  /** Kategorie ID */
  id: ServiceCategory;
  
  /** Anzeigename */
  name: string;
  
  /** Icon (Emoji) */
  icon: string;
  
  /** Services in dieser Kategorie */
  services: DebugServiceEntry[];
  
  /** Ob die Kategorie collapsed ist */
  isCollapsed: boolean;
}

/**
 * Gesamtzustand des Debugging-Systems
 */
interface DataflowDebuggingState {
  /** Alle registrierten Services */
  services: DebugServiceEntry[];
  
  /** Gruppiert nach Kategorien */
  categories: ServiceCategoryGroup[];
  
  /** Globaler Debug-Modus (alle an/aus) */
  globalEnabled: boolean;
  
  /** Letztes Update */
  lastUpdated: number;
  
  /** Filter/Suchbegriff */
  searchFilter: string;
}

/**
 * Event Payload für Debug-Toggle
 */
interface DebugToggleEvent {
  serviceId: string;
  enabled: boolean;
  timestamp: number;
}

/**
 * Batch-Definition für die Verarbeitung
 */
interface DebugBatch {
  id: string;
  name: string;
  fileCount: number;
  lineRange: { min: number; max: number };
  files: string[];
  status: 'pending' | 'in_progress' | 'complete';
}

/**
 * Dataflow Step Definition (Added 2025-12-02)
 * Repräsentiert einen benannten Schritt im Debug-Flow eines Services
 */
interface DataflowDebugStep {
  /** Eindeutige Step-ID (z.B. 'init', 'load', 'persist') */
  id: string;
  /** Anzeigename für UI */
  name: string;
}

// ============================================================================
// 21. DROP SYSTEM TYPES (Phase 2.1-2.2)
// Source: src/core/types/drop.types.ts, src/core/data/schema/DropTable.ts
// Updated: 2025-12-13 (Phase 2.2.1 - Schema validation support)
// ============================================================================

/**
 * Drop Entry - Single item in a drop table
 * Source: src/core/types/drop.types.ts
 */
interface DropEntry {
  /** Unique item ID */
  itemId: string;
  
  /** Chance weight (0.0-1.0) */
  chance: number;
  
  /** Quantity range for this item */
  quantity: {
    min: number;
    max: number;
  };

  /** Optional: Item rarity label */
  rarity?: string;
  
  /** Optional: Cross-mod drop target */
  targetModId?: string;
  
  /** Optional: Additional conditions */
  conditions?: Record<string, unknown>;
}

/**
 * Drop Table Document - Database representation
 * Stored in 'drop_tables' collection (Template-Admin-DB)
 * Source: src/core/types/drop.types.ts
 */
interface DropTableDocument {
  /** Appwrite document ID */
  $id: string;
  
  /** Unique table ID */
  tableId: string;
  
  /** Display name */
  name: string;
  
  /** Mod ID that owns this table */
  modId: string;
  
  /** What triggers this drop table */
  triggerType: 'task_complete' | 'achievement' | 'manual' | 'event';
  
  /** Optional: Condition for trigger (JSON) */
  triggerCondition?: string;
  
  /** Array of drop entries (stored as JSON string) */
  entries: string;
  
  /** Is this table active? */
  isActive: boolean;
  
  /** Priority for multiple drops (1-100) */
  priority?: number;
  
  /** Creation timestamp */
  createdAt: string;
  
  /** Last update timestamp */
  updatedAt: string;
}

/**
 * Launcher Drop Rule Document
 * Stored in 'launcher_drop_rules' collection (GameForge User-DB)
 * Used for cross-mod drop routing
 * Source: src/core/types/drop.types.ts
 */
interface LauncherDropRuleDocument {
  /** Appwrite document ID */
  $id: string;
  
  /** Unique rule ID */
  ruleId: string;
  
  /** Source mod ID */
  sourceModId: string;
  
  /** Target mod ID */
  targetModId: string;
  
  /** Event that triggers this rule */
  eventType: 'task_complete' | 'achievement_unlock' | 'level_up' | 'custom';
  
  /** Reference to drop table ID */
  dropTableId?: string;
  
  /** Type of reward to give */
  rewardType?: 'xp' | 'item' | 'currency' | 'cosmetic';
  
  /** Reward configuration (JSON) */
  rewardConfig?: string;
  
  /** Is this rule enabled? */
  isEnabled: boolean;
  
  /** Creation timestamp */
  createdAt: string;
}

/**
 * Result of a drop roll (single drop execution)
 * Source: src/core/types/drop.types.ts
 */
interface DropResult {
  /** Was the roll successful? */
  success: boolean;
  
  /** Unique drop execution identifier */
  dropId: string;

  /** Items granted by this roll */
  items: Array<{
    itemId: string;
    quantity: number;
    rarity?: string;
  }>;
  
  /** Target mod that should receive the rewards */
  targetModId: string;

  /** Optional: Error message when roll failed */
  error?: string;
}

/**
 * Drop System Event Payloads
 * Source: src/core/services/drop/DropEvents.ts
 */
interface DropRollRequestedPayload {
  requestId: string;
  tableId: string;
  source: 'service' | 'node' | 'ui';
  triggerType?: DropTableDocument['triggerType'];
  context?: Record<string, unknown>;
  timestamp: number;
}

interface DropRollCompletedPayload {
  requestId: string;
  tableId: string;
  success: boolean;
  result?: DropResult;
  error?: string;
  timestamp: number;
}

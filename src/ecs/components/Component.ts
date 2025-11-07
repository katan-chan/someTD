// Component base and standard components (spec section 10)

import { HexCoord, UnitStats, StatusEffect, SkillDef, FactionType, AIConfig } from '../../core/Types';

// Component kinds (discriminator)
export type ComponentKind =
  | 'transform'
  | 'stats'
  | 'faction'
  | 'skills'
  | 'ai'
  | 'structure'
  | 'statusEffects'
  | 'movement'
  | 'combat';

// Base component interface
export interface Component {
  kind: ComponentKind;
}

// Transform component - position and orientation
export interface TransformComponent extends Component {
  kind: 'transform';
  pos: HexCoord;
  renderPos?: { x: number; y: number }; // Float position for smooth movement
  facing?: number; // Direction in degrees (0-360)
}

// Stats component - health, armor, speeds, etc.
export interface StatsComponent extends Component {
  kind: 'stats';
  hp: number;
  maxHp: number;
  armor: number;
  moveSpeed: number; // tiles per second
  attackDamage: number;
  attackSpeed: number; // attacks per second
  attackRange: number; // in tiles
  baseStats: UnitStats; // Original stats for reset/buff calculations
}

// Faction component
export interface FactionComponent extends Component {
  kind: 'faction';
  faction: FactionType;
}

// Skills component
export interface SkillsComponent extends Component {
  kind: 'skills';
  skills: SkillDef[];
  cooldowns: Map<string, number>; // skillId -> remaining cooldown (ticks)
}

// AI component
export interface AIComponent extends Component {
  kind: 'ai';
  behavior: string;
  params: Record<string, any>;
  state: Record<string, any>; // Runtime state
}

// Structure component (for buildings)
export interface StructureComponent extends Component {
  kind: 'structure';
  structureId: string;
  footprint: HexCoord[]; // Tiles occupied
}

// Status Effects component
export interface StatusEffectsComponent extends Component {
  kind: 'statusEffects';
  effects: StatusEffect[];
}

// Movement component - for units that move
export interface MovementComponent extends Component {
  kind: 'movement';
  isMoving: boolean;
  target?: HexCoord; // Desired destination
  waitTicks: number; // Ticks spent waiting (for telemetry)
  movementCooldown: number; // Ticks until next move
}

// Combat component - for units that attack
export interface CombatComponent extends Component {
  kind: 'combat';
  target?: number; // Entity ID of current target
  attackCooldown: number; // Ticks until next attack
  lastAttackTick: number;
}

// Helper functions
export function createTransformComponent(pos: HexCoord): TransformComponent {
  return {
    kind: 'transform',
    pos,
    facing: 0,
  };
}

export function createStatsComponent(stats: UnitStats): StatsComponent {
  return {
    kind: 'stats',
    hp: stats.hp,
    maxHp: stats.maxHp,
    armor: stats.armor ?? 0,
    moveSpeed: stats.moveSpeed,
    attackDamage: stats.attackDamage ?? 0,
    attackSpeed: stats.attackSpeed ?? 0,
    attackRange: stats.attackRange ?? 0,
    baseStats: { ...stats },
  };
}

export function createFactionComponent(faction: FactionType): FactionComponent {
  return {
    kind: 'faction',
    faction,
  };
}

export function createSkillsComponent(skills: SkillDef[]): SkillsComponent {
  return {
    kind: 'skills',
    skills: [...skills],
    cooldowns: new Map(),
  };
}

export function createAIComponent(config: AIConfig): AIComponent {
  return {
    kind: 'ai',
    behavior: config.behavior,
    params: { ...config.params },
    state: {},
  };
}

export function createStructureComponent(structureId: string, footprint: HexCoord[]): StructureComponent {
  return {
    kind: 'structure',
    structureId,
    footprint: [...footprint],
  };
}

export function createStatusEffectsComponent(): StatusEffectsComponent {
  return {
    kind: 'statusEffects',
    effects: [],
  };
}

export function createMovementComponent(): MovementComponent {
  return {
    kind: 'movement',
    isMoving: false,
    waitTicks: 0,
    movementCooldown: 0,
  };
}

export function createCombatComponent(): CombatComponent {
  return {
    kind: 'combat',
    attackCooldown: 0,
    lastAttackTick: 0,
  };
}

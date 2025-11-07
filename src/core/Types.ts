// Core type definitions for the game

// Hex coordinate system (axial coordinates)
export interface HexCoord {
  q: number;
  r: number;
}

// Terrain types
export type TerrainType = 'ground' | 'wall' | 'water' | 'goal';

// Faction types
export type FactionType = 'player' | 'enemy' | 'neutral';

// Entity types
export type EntityType = 'unit' | 'structure' | 'projectile' | 'effect';

// Unit types
export type UnitType = 'hero' | 'soldier' | 'mob' | 'boss';

// Target types for skills
export type TargetType = 'self' | 'unit' | 'tile' | 'none';

// Effect types
export type EffectType = 'damage' | 'heal' | 'buff' | 'debuff' | 'stun' | 'slow' | 'speedup';

// Status effect definition
export interface StatusEffect {
  effect: EffectType;
  amount?: number;
  percent?: number;
  duration: number; // in ticks
  remainingDuration: number;
  stacks?: number;
  maxStacks?: number;
  sourceId?: number;
}

// Skill definition
export interface SkillDef {
  id: string;
  name: string;
  targetType: TargetType;
  cooldown: number; // in ticks
  radius?: number;
  effects: EffectDef[];
  manaCost?: number;
}

// Effect definition in catalog
export interface EffectDef {
  effect: EffectType;
  amount?: number;
  percent?: number;
  duration?: number; // in ticks
  stacks?: number;
  maxStacks?: number;
}

// Unit base stats
export interface UnitStats {
  hp: number;
  maxHp: number;
  armor?: number;
  moveSpeed: number; // tiles per second
  attackDamage?: number;
  attackSpeed?: number; // attacks per second
  attackRange?: number; // in tiles
}

// AI behavior config
export interface AIConfig {
  behavior: string;
  params?: Record<string, any>;
}

// Structure definition
export interface StructureDef {
  id: string;
  displayName: string;
  category: string;
  blocks?: boolean;
}

// Unit definition from catalog
export interface UnitDef {
  id: string;
  displayName: string;
  tags: string[];
  base: UnitStats;
  ai?: AIConfig;
  skills?: string[]; // skill IDs
}

// Wave group definition
export interface WaveGroup {
  ref: string; // unit def ID
  count: number;
  interval: number; // ticks between spawns
  spawn: number; // spawn point index
}

// Wave definition
export interface WaveDef {
  time: number; // tick to start
  groups: WaveGroup[];
  boss?: string; // boss unit ID
}

// RNG for deterministic gameplay
export class RNG {
  private seed: number;

  constructor(seed: number) {
    this.seed = seed;
  }

  next(): number {
    // Simple LCG (Linear Congruential Generator)
    this.seed = (this.seed * 1664525 + 1013904223) >>> 0;
    return this.seed / 0x100000000;
  }

  nextInt(min: number, max: number): number {
    return Math.floor(this.next() * (max - min + 1)) + min;
  }

  nextFloat(min: number, max: number): number {
    return this.next() * (max - min) + min;
  }

  getSeed(): number {
    return this.seed;
  }
}

// Game constants
export const TICK_RATE = 60; // ticks per second
export const TICK_DURATION = 1000 / TICK_RATE; // milliseconds per tick
export const CAPACITY_PER_TILE = 6;
export const SLOW_CAP = 0.6; // maximum slow percentage
export const FAN_OUT_DELTA = 1; // for movement fan-out

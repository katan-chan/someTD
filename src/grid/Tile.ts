// Tile - individual hex cell in the grid (as per spec section 6)

import { HexCoord, TerrainType, StatusEffect } from '../core/Types';

export interface TileData {
  pos: HexCoord;
  terrain: TerrainType;
  passable: boolean;
  moveCost: number; // >= 1, used for pathfinding weights
  structureId: string | null; // For footprint labeling
  unitRefs: number[]; // Entity IDs currently on this tile
  tileEffects: StatusEffect[]; // Area effects on tile
}

export class Tile implements TileData {
  pos: HexCoord;
  terrain: TerrainType;
  passable: boolean;
  moveCost: number;
  structureId: string | null;
  unitRefs: number[];
  tileEffects: StatusEffect[];

  constructor(data: Partial<TileData> & { pos: HexCoord }) {
    this.pos = data.pos;
    this.terrain = data.terrain ?? 'ground';
    this.passable = data.passable ?? true;
    this.moveCost = data.moveCost ?? 1.0;
    this.structureId = data.structureId ?? null;
    this.unitRefs = data.unitRefs ?? [];
    this.tileEffects = data.tileEffects ?? [];
  }

  /**
   * Check if tile can accept more units (capacity check)
   */
  canAcceptUnit(capacity: number): boolean {
    return this.passable && this.unitRefs.length < capacity;
  }

  /**
   * Add unit reference
   */
  addUnit(entityId: number): void {
    if (!this.unitRefs.includes(entityId)) {
      this.unitRefs.push(entityId);
    }
  }

  /**
   * Remove unit reference
   */
  removeUnit(entityId: number): void {
    const index = this.unitRefs.indexOf(entityId);
    if (index !== -1) {
      this.unitRefs.splice(index, 1);
    }
  }

  /**
   * Check if tile is occupied by any unit
   */
  isOccupied(): boolean {
    return this.unitRefs.length > 0;
  }

  /**
   * Get current occupancy count
   */
  getOccupancy(): number {
    return this.unitRefs.length;
  }

  /**
   * Check if tile is blocked by structure
   */
  isBlocked(): boolean {
    return !this.passable || this.structureId !== null;
  }

  /**
   * Add tile effect
   */
  addEffect(effect: StatusEffect): void {
    this.tileEffects.push(effect);
  }

  /**
   * Remove expired effects
   */
  updateEffects(): void {
    this.tileEffects = this.tileEffects.filter(e => {
      e.remainingDuration--;
      return e.remainingDuration > 0;
    });
  }

  /**
   * Serialize to JSON
   */
  toJSON(): TileData {
    return {
      pos: this.pos,
      terrain: this.terrain,
      passable: this.passable,
      moveCost: this.moveCost,
      structureId: this.structureId,
      unitRefs: [...this.unitRefs],
      tileEffects: [...this.tileEffects],
    };
  }

  /**
   * Create from JSON data
   */
  static fromJSON(data: TileData): Tile {
    return new Tile(data);
  }
}

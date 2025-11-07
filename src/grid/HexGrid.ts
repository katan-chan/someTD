// HexGrid - main grid structure (as per spec section 6)

import { HexCoord } from '../core/Types';
import { hexToKey, hexDistance, hexesInRadius, hexNeighbors } from '../core/HexUtils';
import { Tile, TileData } from './Tile';

export interface GridConfig {
  radius: number; // Map boundary (hex of this radius)
}

/**
 * HexGrid - single atomic grid level
 * Map boundary is a large hex of radius R
 */
export class HexGrid {
  private tiles: Map<string, Tile> = new Map();
  private radius: number;

  constructor(config: GridConfig) {
    this.radius = config.radius;
    this.initializeGrid();
  }

  /**
   * Initialize empty grid within radius
   */
  private initializeGrid(): void {
    const coords = hexesInRadius({ q: 0, r: 0 }, this.radius);
    for (const coord of coords) {
      const tile = new Tile({ pos: coord });
      this.tiles.set(hexToKey(coord), tile);
    }
  }

  /**
   * Get tile at coordinate
   */
  getTile(coord: HexCoord): Tile | undefined {
    return this.tiles.get(hexToKey(coord));
  }

  /**
   * Get tile by key
   */
  getTileByKey(key: string): Tile | undefined {
    return this.tiles.get(key);
  }

  /**
   * Check if coordinate is within grid bounds
   */
  isInBounds(coord: HexCoord): boolean {
    return hexDistance({ q: 0, r: 0 }, coord) <= this.radius;
  }

  /**
   * Get all passable neighbors of a tile
   */
  getPassableNeighbors(coord: HexCoord): Tile[] {
    const neighbors = hexNeighbors(coord);
    const result: Tile[] = [];

    for (const neighbor of neighbors) {
      const tile = this.getTile(neighbor);
      if (tile && tile.passable) {
        result.push(tile);
      }
    }

    return result;
  }

  /**
   * Get all neighbors (regardless of passability)
   */
  getNeighbors(coord: HexCoord): Tile[] {
    const neighbors = hexNeighbors(coord);
    const result: Tile[] = [];

    for (const neighbor of neighbors) {
      const tile = this.getTile(neighbor);
      if (tile) {
        result.push(tile);
      }
    }

    return result;
  }

  /**
   * Get all tiles
   */
  getAllTiles(): Tile[] {
    return Array.from(this.tiles.values());
  }

  /**
   * Get all passable tiles
   */
  getPassableTiles(): Tile[] {
    return this.getAllTiles().filter(t => t.passable);
  }

  /**
   * Get tiles within radius of a point
   */
  getTilesInRadius(center: HexCoord, radius: number): Tile[] {
    const coords = hexesInRadius(center, radius);
    const result: Tile[] = [];

    for (const coord of coords) {
      const tile = this.getTile(coord);
      if (tile) {
        result.push(tile);
      }
    }

    return result;
  }

  /**
   * Set tile data
   */
  setTile(coord: HexCoord, tileData: Partial<TileData>): void {
    const key = hexToKey(coord);
    const existing = this.tiles.get(key);
    
    if (existing) {
      // Update existing tile
      Object.assign(existing, tileData);
    } else if (this.isInBounds(coord)) {
      // Create new tile
      const tile = new Tile({ pos: coord, ...tileData });
      this.tiles.set(key, tile);
    }
  }

  /**
   * Get grid radius
   */
  getRadius(): number {
    return this.radius;
  }

  /**
   * Get tile count
   */
  getTileCount(): number {
    return this.tiles.size;
  }

  /**
   * Clear all unit references (useful for reset)
   */
  clearAllUnitRefs(): void {
    for (const tile of this.tiles.values()) {
      tile.unitRefs = [];
    }
  }

  /**
   * Update all tile effects (decay duration)
   */
  updateAllTileEffects(): void {
    for (const tile of this.tiles.values()) {
      tile.updateEffects();
    }
  }

  /**
   * Serialize to JSON
   */
  toJSON(): { radius: number; tiles: TileData[] } {
    return {
      radius: this.radius,
      tiles: Array.from(this.tiles.values()).map(t => t.toJSON()),
    };
  }

  /**
   * Load from JSON
   */
  static fromJSON(data: { radius: number; tiles: TileData[] }): HexGrid {
    const grid = new HexGrid({ radius: data.radius });
    
    // Override default tiles with loaded data
    for (const tileData of data.tiles) {
      const key = hexToKey(tileData.pos);
      grid.tiles.set(key, Tile.fromJSON(tileData));
    }

    return grid;
  }

  /**
   * Get tiles by structure ID (for footprint queries)
   */
  getTilesByStructure(structureId: string): Tile[] {
    return this.getAllTiles().filter(t => t.structureId === structureId);
  }

  /**
   * Get outer ring of structure footprint (for SuperNode connections)
   */
  getStructureOuterRing(structureId: string): Tile[] {
    const footprint = this.getTilesByStructure(structureId);
    const outerRing: Set<string> = new Set();

    for (const tile of footprint) {
      const neighbors = this.getNeighbors(tile.pos);
      for (const neighbor of neighbors) {
        // Neighbor is on outer ring if it's NOT part of structure
        if (neighbor.structureId !== structureId) {
          outerRing.add(hexToKey(neighbor.pos));
        }
      }
    }

    return Array.from(outerRing).map(key => this.getTileByKey(key)!).filter(Boolean);
  }
}

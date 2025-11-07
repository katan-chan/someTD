// Calculate valid deployment zones based on unit category

import { HexCoord } from '../../core/Types';
import { HexGrid } from '../../grid/HexGrid';
import { UnitCategory, DeploymentZoneRules } from './DeploymentTypes';

export class ZoneCalculator {
  private grid: HexGrid;
  private fortressCells: HexCoord[];
  private fullDeploymentZone: HexCoord[];

  constructor(grid: HexGrid, fortressCells: HexCoord[], fullDeploymentZone: HexCoord[]) {
    this.grid = grid;
    this.fortressCells = fortressCells;
    this.fullDeploymentZone = fullDeploymentZone;
  }

  /**
   * Get fortress cells (public accessor)
   */
  getFortressCells(): HexCoord[] {
    return this.fortressCells;
  }

  /**
   * Get deployment zone rules for each category
   */
  static getRules(): DeploymentZoneRules[] {
    return [
      {
        category: UnitCategory.ARCHER,
        description: 'Trong thành + 1 ô quanh',
        minRing: 0,
        maxRing: 1,
        excludeFortress: false
      },
      {
        category: UnitCategory.CAVALRY,
        description: 'Xa thành 1-2 ô (ngoài thành)',
        minRing: 1,
        maxRing: 2,
        excludeFortress: true
      },
      {
        category: UnitCategory.KNIGHT,
        description: 'Chỉ 1 ô quanh thành',
        minRing: 1,
        maxRing: 1,
        excludeFortress: true
      },
      {
        category: UnitCategory.HERO,
        description: 'Mọi nơi',
        minRing: 0,
        maxRing: 99,
        excludeFortress: false
      }
    ];
  }

  /**
   * Get valid deployment zone for a unit category
   */
  getZoneForCategory(category: UnitCategory): HexCoord[] {
    console.log(`\n📍 Calculating zone for category: ${category}`);

    switch (category) {
      case UnitCategory.ARCHER:
        // Fortress + 1 ring around (MUST calculate, not use fullDeploymentZone)
        console.log(`   🏹 Calculating archer zone: fortress + ring 1`);
        const archerZone = this.getCellsInRings(0, 1, false); // Include fortress (excludeCenter=false)
        console.log(`   → ${archerZone.length} cells (fortress: ${this.fortressCells.length}, ring 1: ${archerZone.length - this.fortressCells.length})`);
        return archerZone;

      case UnitCategory.CAVALRY:
        // 2 rings around fortress, EXCLUDE fortress
        console.log(`   🐴 Calculating rings 1-2, excluding fortress`);
        const cavalryZone = this.getCellsInRings(1, 2, true);
        console.log(`   → ${cavalryZone.length} cells`);
        return cavalryZone;

      case UnitCategory.KNIGHT:
        // Only 1 ring around fortress, EXCLUDE fortress
        console.log(`   ⚔️ Calculating ring 1 only, excluding fortress`);
        const knightZone = this.getCellsInRings(1, 1, true);
        console.log(`   → ${knightZone.length} cells`);
        return knightZone;

      case UnitCategory.HERO:
        // Full deployment zone
        console.log(`   👑 Using full deployment zone: ${this.fullDeploymentZone.length} cells`);
        return this.fullDeploymentZone;

      default:
        // Default: full zone
        console.log(`   ⚪ Using full deployment zone: ${this.fullDeploymentZone.length} cells`);
        return this.fullDeploymentZone;
    }
  }

  /**
   * Get cells in specific rings around fortress
   */
  private getCellsInRings(
    minRing: number,
    maxRing: number,
    excludeFortress: boolean
  ): HexCoord[] {
    const result = new Set<string>();
    const hexDirections = [
      { q: 1, r: 0 }, { q: 1, r: -1 }, { q: 0, r: -1 },
      { q: -1, r: 0 }, { q: -1, r: 1 }, { q: 0, r: 1 },
    ];

    // Add fortress cells if not excluded
    if (!excludeFortress) {
      for (const cell of this.fortressCells) {
        result.add(`${cell.q},${cell.r}`);
      }
    }

    // BFS to find cells at specified ring distances
    const visited = new Set<string>(this.fortressCells.map(c => `${c.q},${c.r}`));
    const queue: Array<{ cell: HexCoord; dist: number }> = this.fortressCells.map(c => ({ cell: c, dist: 0 }));

    while (queue.length > 0) {
      const { cell, dist } = queue.shift()!;

      if (dist > maxRing) continue;

      for (const dir of hexDirections) {
        const neighbor = { q: cell.q + dir.q, r: cell.r + dir.r };
        const key = `${neighbor.q},${neighbor.r}`;

        if (visited.has(key)) continue;
        visited.add(key);

        const tile = this.grid.getTile(neighbor);
        if (!tile || !tile.passable) continue;

        const newDist = dist + 1;
        if (newDist >= minRing && newDist <= maxRing) {
          result.add(key);
        }

        if (newDist < maxRing) {
          queue.push({ cell: neighbor, dist: newDist });
        }
      }
    }

    return Array.from(result).map(key => {
      const [q, r] = key.split(',').map(Number);
      return { q, r };
    });
  }
}

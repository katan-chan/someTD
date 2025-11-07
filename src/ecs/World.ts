// World - ECS world container (spec section 10)

import { Entity } from './Entity';
import { System } from './System';
import { EntityType } from '../core/Types';
import { HexGrid } from '../grid/HexGrid';
import { eventBus } from '../core/EventBus';

export class World {
  private entities: Map<number, Entity> = new Map();
  private systems: System[] = [];
  private entitiesToRemove: number[] = [];
  grid: HexGrid;
  currentTick: number = 0;

  constructor(grid: HexGrid) {
    this.grid = grid;
  }

  /**
   * Add entity to world
   */
  addEntity(entity: Entity): void {
    this.entities.set(entity.id, entity);
  }

  /**
   * Get entity by ID
   */
  getEntity(id: number): Entity | undefined {
    return this.entities.get(id);
  }

  /**
   * Get all active entities
   */
  getEntities(): Entity[] {
    return Array.from(this.entities.values()).filter(e => e.active);
  }

  /**
   * Get entities by type
   */
  getEntitiesByType(type: EntityType): Entity[] {
    return this.getEntities().filter(e => e.type === type);
  }

  /**
   * Remove entity (deferred)
   */
  removeEntity(id: number): void {
    const entity = this.entities.get(id);
    if (entity) {
      entity.destroy();
      this.entitiesToRemove.push(id);
    }
  }

  /**
   * Add system to world
   */
  addSystem(system: System): void {
    this.systems.push(system);
    if (system.init) {
      system.init();
    }
  }

  /**
   * Update all systems (called each tick)
   */
  update(deltaTime: number): void {
    const activeEntities = this.getEntities();

    // Run all systems in order
    for (const system of this.systems) {
      system.update(activeEntities, deltaTime);
    }

    // Remove destroyed entities at end of tick
    this.cleanupDestroyedEntities();

    this.currentTick++;
  }

  /**
   * Cleanup destroyed entities
   */
  private cleanupDestroyedEntities(): void {
    for (const id of this.entitiesToRemove) {
      const entity = this.entities.get(id);
      if (entity) {
        // Remove from grid
        const transform = entity.getComponent<any>('transform');
        if (transform) {
          const tile = this.grid.getTile(transform.pos);
          if (tile) {
            tile.removeUnit(entity.id);
          }
        }

        // Emit death event
        eventBus.emit('unit_died', { entityId: id });

        // Remove from world
        this.entities.delete(id);
      }
    }
    this.entitiesToRemove = [];
  }

  /**
   * Clear all entities
   */
  clearEntities(): void {
    this.entities.clear();
    this.entitiesToRemove = [];
    this.grid.clearAllUnitRefs();
  }

  /**
   * Get entity count
   */
  getEntityCount(): number {
    return this.getEntities().length;
  }

  /**
   * Reset world
   */
  reset(): void {
    this.clearEntities();
    this.currentTick = 0;
    Entity.resetIdCounter();
  }
}

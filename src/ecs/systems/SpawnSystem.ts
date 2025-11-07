// Spawn System - Handles entity spawning (spec section 10)

import { System } from '../System';
import { Entity } from '../Entity';
import { ComponentKind } from '../components/Component';

export class SpawnSystem extends System {
  name = 'SpawnSystem';
  requiredComponents: ComponentKind[] = [];

  private spawnQueue: Array<{ entity: Entity; tick: number }> = [];

  update(_entities: Entity[], _deltaTime: number): void {
    // Spawn queued entities
    // (Actual spawning handled by wave system)
  }

  queueSpawn(entity: Entity, tick: number): void {
    this.spawnQueue.push({ entity, tick });
  }
}

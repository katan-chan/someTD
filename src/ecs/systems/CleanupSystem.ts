// Cleanup System - Remove destroyed entities (spec section 10)

import { System } from '../System';
import { Entity } from '../Entity';
import { ComponentKind } from '../components/Component';

export class CleanupSystem extends System {
  name = 'CleanupSystem';
  requiredComponents: ComponentKind[] = [];

  update(_entities: Entity[], _deltaTime: number): void {
    // Cleanup handled by World
  }
}

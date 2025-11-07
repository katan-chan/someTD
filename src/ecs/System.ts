// System base class (spec section 10)

import { Entity } from './Entity';
import { ComponentKind } from './components/Component';

export abstract class System {
  abstract readonly name: string;
  abstract readonly requiredComponents: ComponentKind[];

  /**
   * Update system - called every tick
   * @param entities All active entities
   * @param deltaTime Time since last tick (for reference, not used in fixed timestep)
   */
  abstract update(entities: Entity[], deltaTime: number): void;

  /**
   * Filter entities that have all required components
   */
  protected filterEntities(entities: Entity[]): Entity[] {
    return entities.filter(entity => 
      entity.active && entity.hasComponents(...this.requiredComponents)
    );
  }

  /**
   * Optional: Initialize system
   */
  init?(): void;

  /**
   * Optional: Cleanup system
   */
  cleanup?(): void;
}

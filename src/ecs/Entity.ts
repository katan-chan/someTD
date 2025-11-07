// Entity - ECS entity with components (spec section 10)

import { EntityType } from '../core/Types';
import { Component, ComponentKind } from './components/Component';

let nextEntityId = 1;

export class Entity {
  id: number;
  type: EntityType;
  components: Map<ComponentKind, Component>;
  active: boolean;

  constructor(type: EntityType) {
    this.id = nextEntityId++;
    this.type = type;
    this.components = new Map();
    this.active = true;
  }

  /**
   * Add component (replaces if exists)
   */
  addComponent(component: Component): void {
    this.components.set(component.kind, component);
  }

  /**
   * Get component by kind
   */
  getComponent<T extends Component>(kind: ComponentKind): T | undefined {
    return this.components.get(kind) as T | undefined;
  }

  /**
   * Check if entity has component
   */
  hasComponent(kind: ComponentKind): boolean {
    return this.components.has(kind);
  }

  /**
   * Remove component
   */
  removeComponent(kind: ComponentKind): void {
    this.components.delete(kind);
  }

  /**
   * Check if entity has all specified components
   */
  hasComponents(...kinds: ComponentKind[]): boolean {
    return kinds.every(kind => this.components.has(kind));
  }

  /**
   * Mark entity for removal
   */
  destroy(): void {
    this.active = false;
  }

  /**
   * Reset entity ID counter (for testing)
   */
  static resetIdCounter(): void {
    nextEntityId = 1;
  }
}

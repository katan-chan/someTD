// Effects System - Status effects management (spec section 11)

import { System } from '../System';
import { Entity } from '../Entity';
import { ComponentKind, StatusEffectsComponent } from '../components/Component';

export class EffectsSystem extends System {
  name = 'EffectsSystem';
  requiredComponents: ComponentKind[] = ['statusEffects'];

  update(entities: Entity[], _deltaTime: number): void {
    const affectedEntities = this.filterEntities(entities);

    for (const entity of affectedEntities) {
      this.updateEffects(entity);
    }
  }

  private updateEffects(entity: Entity): void {
    const effectsComp = entity.getComponent<StatusEffectsComponent>('statusEffects')!;

    // Decrement duration and remove expired
    effectsComp.effects = effectsComp.effects.filter(effect => {
      effect.remainingDuration--;
      return effect.remainingDuration > 0;
    });
  }
}

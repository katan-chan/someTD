// Combat System - Attack and damage (spec section 11)

import { System } from '../System';
import { Entity } from '../Entity';
import { ComponentKind, TransformComponent, CombatComponent, StatsComponent, FactionComponent } from '../components/Component';
import { HexGrid } from '../../grid/HexGrid';
import { hexDistance } from '../../core/HexUtils';
import { TICK_RATE } from '../../core/Types';
import { eventBus } from '../../core/EventBus';

export class CombatSystem extends System {
  name = 'CombatSystem';
  requiredComponents: ComponentKind[] = ['transform', 'combat', 'stats', 'faction'];

  constructor(_grid: HexGrid) {
    super();
  }

  update(entities: Entity[], _deltaTime: number): void {
    const combatEntities = this.filterEntities(entities);

    for (const entity of combatEntities) {
      this.updateEntity(entity, entities);
    }
  }

  private updateEntity(entity: Entity, allEntities: Entity[]): void {
    const transform = entity.getComponent<TransformComponent>('transform')!;
    const combat = entity.getComponent<CombatComponent>('combat')!;
    const stats = entity.getComponent<StatsComponent>('stats')!;
    const faction = entity.getComponent<FactionComponent>('faction')!;

    // Decrement attack cooldown
    if (combat.attackCooldown > 0) {
      combat.attackCooldown--;
      return;
    }

    // Find target
    if (!combat.target || !this.isValidTarget(combat.target, allEntities, faction.faction)) {
      combat.target = this.findTarget(entity, allEntities, transform, stats, faction.faction);
    }

    // Attack target
    if (combat.target) {
      const target = allEntities.find(e => e.id === combat.target);
      if (target) {
        this.attack(entity, target, stats, combat);
      }
    }
  }

  private attack(attacker: Entity, target: Entity, attackerStats: StatsComponent, combat: CombatComponent): void {
    const targetStats = target.getComponent<StatsComponent>('stats');
    if (!targetStats) return;

    // Calculate damage
    const damage = Math.max(1, attackerStats.attackDamage - targetStats.armor);
    targetStats.hp -= damage;

    // Emit event
    eventBus.emit('unit_damaged', {
      attackerId: attacker.id,
      targetId: target.id,
      damage,
    });

    // Check if target died
    if (targetStats.hp <= 0) {
      target.destroy();
    }

    // Set cooldown
    const ticksPerAttack = attackerStats.attackSpeed > 0 
      ? Math.ceil(TICK_RATE / attackerStats.attackSpeed)
      : Infinity;
    combat.attackCooldown = ticksPerAttack;
    combat.lastAttackTick = Date.now();
  }

  private findTarget(entity: Entity, allEntities: Entity[], transform: TransformComponent, stats: StatsComponent, myFaction: string): number | undefined {
    const enemies = allEntities.filter(e => {
      if (!e.active || e.id === entity.id) return false;
      const eFaction = e.getComponent<FactionComponent>('faction');
      return eFaction && eFaction.faction !== myFaction;
    });

    // Priority: closest to goal, then closest to me, then lowest HP
    // For now: just closest
    let closest: Entity | undefined;
    let closestDist = Infinity;

    for (const enemy of enemies) {
      const eTransform = enemy.getComponent<TransformComponent>('transform');
      if (!eTransform) continue;

      const dist = hexDistance(transform.pos, eTransform.pos);
      if (dist <= stats.attackRange && dist < closestDist) {
        closest = enemy;
        closestDist = dist;
      }
    }

    return closest?.id;
  }

  private isValidTarget(targetId: number, allEntities: Entity[], myFaction: string): boolean {
    const target = allEntities.find(e => e.id === targetId);
    if (!target || !target.active) return false;

    const targetFaction = target.getComponent<FactionComponent>('faction');
    return targetFaction ? targetFaction.faction !== myFaction : false;
  }
}

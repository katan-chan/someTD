// Movement System - Flow field based movement (spec sections 5, 8)

import { System } from '../System';
import { Entity } from '../Entity';
import { ComponentKind, TransformComponent, MovementComponent, StatusEffectsComponent, StatsComponent } from '../components/Component';
import { FlowField } from '../../pathfinding/FlowField';
import { HexGrid } from '../../grid/HexGrid';
import { CAPACITY_PER_TILE, FAN_OUT_DELTA, TICK_RATE, SLOW_CAP } from '../../core/Types';
import { hexEqual } from '../../core/HexUtils';

export class MovementSystem extends System {
  name = 'MovementSystem';
  requiredComponents: ComponentKind[] = ['transform', 'movement', 'stats'];

  private grid: HexGrid;
  private flowField: FlowField;

  constructor(grid: HexGrid, flowField: FlowField) {
    super();
    this.grid = grid;
    this.flowField = flowField;
  }

  update(entities: Entity[], _deltaTime: number): void {
    const movingEntities = this.filterEntities(entities);

    for (const entity of movingEntities) {
      this.updateEntity(entity);
    }
  }

  private updateEntity(entity: Entity): void {
    const transform = entity.getComponent<TransformComponent>('transform')!;
    const movement = entity.getComponent<MovementComponent>('movement')!;
    const stats = entity.getComponent<StatsComponent>('stats')!;
    const effects = entity.getComponent<StatusEffectsComponent>('statusEffects');

    // Check if stunned
    if (this.isStunned(effects)) {
      movement.isMoving = false;
      return;
    }

    // Decrement movement cooldown
    if (movement.movementCooldown > 0) {
      movement.movementCooldown--;
      return;
    }

    // Calculate actual move speed with slow effects
    const slowPercent = this.getSlowPercent(effects);
    const cappedSlow = Math.min(slowPercent, SLOW_CAP);
    const actualSpeed = stats.moveSpeed * (1 - cappedSlow);

    // Calculate ticks per move (inverse of speed)
    const ticksPerMove = actualSpeed > 0 ? Math.ceil(TICK_RATE / actualSpeed) : Infinity;

    // Try to move
    if (ticksPerMove < Infinity) {
      const moved = this.tryMove(entity, transform, movement);
      
      if (moved) {
        // Set cooldown for next move
        movement.movementCooldown = ticksPerMove - 1;
        movement.waitTicks = 0;
      } else {
        // Couldn't move, increment wait counter
        movement.waitTicks++;
      }
    }
  }

  private tryMove(entity: Entity, transform: TransformComponent, movement: MovementComponent): boolean {
    const currentTile = this.grid.getTile(transform.pos);
    if (!currentTile) return false;

    // Get best neighbor from flow field
    const bestNeighbor = this.flowField.getBestNeighbor(transform.pos);
    if (!bestNeighbor) return false;

    // Check if already at goal
    if (hexEqual(bestNeighbor.pos, transform.pos)) {
      movement.isMoving = false;
      return false;
    }

    // Try to move to best neighbor
    if (bestNeighbor.canAcceptUnit(CAPACITY_PER_TILE)) {
      // Move successful
      currentTile.removeUnit(entity.id);
      bestNeighbor.addUnit(entity.id);
      transform.pos = { ...bestNeighbor.pos };
      movement.isMoving = true;
      return true;
    }

    // Best neighbor is full, try fan-out
    const fanOutNeighbors = this.flowField.getFanOutNeighbors(transform.pos, FAN_OUT_DELTA);
    
    for (const neighbor of fanOutNeighbors) {
      if (neighbor.canAcceptUnit(CAPACITY_PER_TILE) && !hexEqual(neighbor.pos, transform.pos)) {
        currentTile.removeUnit(entity.id);
        neighbor.addUnit(entity.id);
        transform.pos = { ...neighbor.pos };
        movement.isMoving = true;
        return true;
      }
    }

    // No valid moves
    movement.isMoving = false;
    return false;
  }

  private isStunned(effects?: StatusEffectsComponent): boolean {
    if (!effects) return false;
    return effects.effects.some(e => e.effect === 'stun' && e.remainingDuration > 0);
  }

  private getSlowPercent(effects?: StatusEffectsComponent): number {
    if (!effects) return 0;
    
    let totalSlow = 0;
    for (const effect of effects.effects) {
      if (effect.effect === 'slow' && effect.remainingDuration > 0) {
        totalSlow += effect.percent ?? 0;
      }
    }
    
    return totalSlow;
  }
}

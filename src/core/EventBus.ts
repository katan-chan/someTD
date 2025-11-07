// Event Bus with single deferred queue (as per spec section 10)

export type GameEventType =
  | 'spawn-request'
  | 'unit_spawned'
  | 'unit_died'
  | 'unit_damaged'
  | 'unit_healed'
  | 'structure_placed'
  | 'structure_removed'
  | 'skill_cast'
  | 'effect_applied'
  | 'effect_expired'
  | 'wave_started'
  | 'wave_completed'
  | 'boss_phase_changed'
  | 'game_won'
  | 'game_lost';

export interface GameEvent {
  type: GameEventType;
  tick: number;
  data: any;
}

/**
 * Event Bus with 1 deferred queue (Q_defer)
 * - Events written at end of tick N go into Q_defer
 * - At start of tick N+1, EventProcessor applies all events
 * - UI reads a copy of the log without affecting logic
 */
export class EventBus {
  private qDefer: GameEvent[] = [];
  private eventLog: GameEvent[] = []; // For UI/telemetry
  private currentTick: number = 0;

  /**
   * Emit event - adds to deferred queue
   * Events will be processed at the start of next tick
   */
  emit(type: GameEventType, data: any = {}): void {
    const event: GameEvent = {
      type,
      tick: this.currentTick,
      data,
    };
    this.qDefer.push(event);
  }

  /**
   * Process all deferred events at start of tick
   * Called by GameLoop before systems run
   */
  processDeferred(tick: number, callback: (event: GameEvent) => void): void {
    this.currentTick = tick;
    
    // Process all events in Q_defer
    while (this.qDefer.length > 0) {
      const event = this.qDefer.shift()!;
      event.tick = tick; // Update to current tick
      
      // Add to log for UI
      this.eventLog.push(event);
      
      // Apply event logic
      callback(event);
    }
  }

  /**
   * Get event log for UI (returns copy)
   */
  getEventLog(): GameEvent[] {
    return [...this.eventLog];
  }

  /**
   * Get recent events (last N)
   */
  getRecentEvents(count: number): GameEvent[] {
    return this.eventLog.slice(-count);
  }

  /**
   * Get events of specific type
   */
  getEventsByType(type: GameEventType): GameEvent[] {
    return this.eventLog.filter(e => e.type === type);
  }

  /**
   * Clear event log (for new game)
   */
  clearLog(): void {
    this.eventLog = [];
  }

  /**
   * Get deferred queue size (for debugging)
   */
  getDeferredCount(): number {
    return this.qDefer.length;
  }

  /**
   * Clear everything (reset)
   */
  reset(): void {
    this.qDefer = [];
    this.eventLog = [];
    this.currentTick = 0;
  }
}

// Singleton instance
export const eventBus = new EventBus();

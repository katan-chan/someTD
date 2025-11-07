// Game Loop - Fixed timestep loop (spec section 14)

import { World } from '../ecs/World';
import { eventBus } from './EventBus';
import { TICK_DURATION } from './Types';

export type GameState = 'running' | 'paused' | 'stopped';

export class GameLoop {
  private world: World;
  private state: GameState = 'stopped';
  private lastTime: number = 0;
  private accumulator: number = 0;
  private animationFrameId: number | null = null;
  private speedMultiplier: number = 1;
  private tickCount: number = 0;

  constructor(world: World) {
    this.world = world;
  }

  start(): void {
    if (this.state === 'running') return;
    
    this.state = 'running';
    this.lastTime = performance.now();
    this.accumulator = 0;
    this.loop();
  }

  pause(): void {
    this.state = 'paused';
  }

  resume(): void {
    if (this.state === 'paused') {
      this.state = 'running';
      this.lastTime = performance.now();
      this.loop();
    }
  }

  stop(): void {
    this.state = 'stopped';
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  setSpeed(multiplier: number): void {
    this.speedMultiplier = Math.max(1, Math.min(4, multiplier));
  }

  getSpeed(): number {
    return this.speedMultiplier;
  }

  private loop = (): void => {
    if (this.state !== 'running') return;

    const currentTime = performance.now();
    let deltaTime = currentTime - this.lastTime;
    this.lastTime = currentTime;

    // Cap delta time to avoid spiral of death
    if (deltaTime > 250) deltaTime = 250;

    this.accumulator += deltaTime;

    // Fixed timestep with speed multiplier
    const tickDuration = TICK_DURATION / this.speedMultiplier;
    let ticksThisFrame = 0;

    while (this.accumulator >= tickDuration && ticksThisFrame < 10) {
      this.tick();
      this.accumulator -= tickDuration;
      ticksThisFrame++;
    }

    this.animationFrameId = requestAnimationFrame(this.loop);
  };

  private tick(): void {
    this.tickCount++;

    // Process deferred events from previous tick
    eventBus.processDeferred(this.tickCount, (event) => {
      // Handle events (spawning, etc.)
      this.handleEvent(event);
    });

    // Update all systems
    this.world.update(TICK_DURATION);
  }

  private handleEvent(event: any): void {
    // Event handler (spawning units on death, etc.)
    if (event.type === 'unit_died') {
      // Handle on-death spawns, etc.
    }
  }

  getTickCount(): number {
    return this.tickCount;
  }

  reset(): void {
    this.stop();
    this.tickCount = 0;
    this.accumulator = 0;
    eventBus.reset();
    this.world.reset();
  }
}

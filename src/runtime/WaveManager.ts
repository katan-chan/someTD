// Wave Manager - Handles wave spawning (spec section 14)

import { HexCoord } from '../core/Types';
import { EventBus } from '../core/EventBus';

interface WaveConfig {
  delay: number;
  groups: Array<{
    unitRef: string;
    count: number;
    spawnIndex: number;
    interval: number;
  }>;
}

interface SpawnQueueItem {
  unitRef: string;
  spawnPos: HexCoord;
  spawnTime: number;
  faction: 'enemy' | 'player';
}

export class WaveManager {
  private waves: WaveConfig[] = [];
  private spawnPoints: HexCoord[] = [];
  private currentWaveIndex: number = 0;
  private spawnQueue: SpawnQueueItem[] = [];
  private isActive: boolean = false;
  private gameStartTime: number = 0;

  constructor(private eventBus: EventBus) {}

  loadWaves(waves: WaveConfig[], spawnPoints: HexCoord[]): void {
    this.waves = waves;
    this.spawnPoints = spawnPoints;
    this.currentWaveIndex = 0;
    this.spawnQueue = [];
    
    console.log(`📋 WaveManager: Loaded ${waves.length} waves, ${spawnPoints.length} spawn points`);
  }

  start(gameTime: number): void {
    if (this.waves.length === 0) {
      console.warn('⚠️ WaveManager: No waves configured!');
      return;
    }

    this.isActive = true;
    this.gameStartTime = gameTime;
    this.scheduleWave(0);
    
    console.log('🌊 WaveManager: Started');
  }

  private scheduleWave(waveIndex: number): void {
    if (waveIndex >= this.waves.length) {
      console.log('✅ WaveManager: All waves scheduled');
      return;
    }

    const wave = this.waves[waveIndex];
    const waveStartTime = this.gameStartTime + wave.delay;

    console.log(`📅 Wave ${waveIndex + 1}: Scheduled at ${wave.delay}s, ${wave.groups.length} groups`);

    // Schedule all enemy groups in this wave
    for (const group of wave.groups) {
      if (group.spawnIndex >= this.spawnPoints.length) {
        console.warn(`⚠️ Invalid spawnIndex ${group.spawnIndex} in wave ${waveIndex}`);
        continue;
      }

      const spawnPos = this.spawnPoints[group.spawnIndex];
      
      // Schedule each unit in the group with interval
      for (let i = 0; i < group.count; i++) {
        this.spawnQueue.push({
          unitRef: group.unitRef,
          spawnPos: spawnPos,
          spawnTime: waveStartTime + (i * group.interval),
          faction: 'enemy'
        });
      }
    }

    // Sort queue by spawn time
    this.spawnQueue.sort((a, b) => a.spawnTime - b.spawnTime);
  }

  update(currentTime: number): void {
    if (!this.isActive) return;

    // Check if we should start next wave
    const nextWaveIndex = this.currentWaveIndex + 1;
    if (nextWaveIndex < this.waves.length) {
      const nextWave = this.waves[nextWaveIndex];
      const nextWaveTime = this.gameStartTime + nextWave.delay;
      
      if (currentTime >= nextWaveTime - 0.1) {
        this.scheduleWave(nextWaveIndex);
        this.currentWaveIndex = nextWaveIndex;
        console.log(`🌊 Wave ${nextWaveIndex + 1}/${this.waves.length} started!`);
      }
    }

    // Process spawn queue
    while (this.spawnQueue.length > 0 && this.spawnQueue[0].spawnTime <= currentTime) {
      const item = this.spawnQueue.shift()!;
      
      // Emit spawn request event for SpawnSystem to handle
      this.eventBus.emit('spawn-request', {
        unitRef: item.unitRef,
        pos: item.spawnPos,
        faction: item.faction
      });
      
      console.log(`👾 Spawn request: ${item.unitRef} at (${item.spawnPos.q}, ${item.spawnPos.r})`);
    }
  }

  spawnDefenders(defenders: Array<{ ref: string; count: number; structureId: string }>, structures: Map<string, any>): void {
    console.log(`🛡️ Spawning ${defenders.length} defender groups`);

    for (const defenderGroup of defenders) {
      const structure = structures.get(defenderGroup.structureId);
      if (!structure) {
        console.warn(`⚠️ Structure ${defenderGroup.structureId} not found`);
        continue;
      }

      // Spawn defenders around the fortress
      for (let i = 0; i < defenderGroup.count; i++) {
        // Use surrounding cells for spawn positions
        const cellIndex = (i % structure.cells.length);
        const spawnPos = structure.cells[cellIndex];
        
        // Emit spawn request for defender
        this.eventBus.emit('spawn-request', {
          unitRef: defenderGroup.ref,
          pos: spawnPos,
          faction: 'player',
          structureId: defenderGroup.structureId
        });
        
        console.log(`🛡️ Spawn defender: ${defenderGroup.ref} at structure ${defenderGroup.structureId}`);
      }
    }
  }

  getCurrentWave(): number {
    return this.currentWaveIndex;
  }

  getTotalWaves(): number {
    return this.waves.length;
  }

  getSpawnQueueSize(): number {
    return this.spawnQueue.length;
  }

  isComplete(): boolean {
    return this.currentWaveIndex >= this.waves.length && this.spawnQueue.length === 0;
  }

  reset(): void {
    this.currentWaveIndex = 0;
    this.spawnQueue = [];
    this.isActive = false;
    this.gameStartTime = 0;
    console.log('🔄 WaveManager: Reset');
  }
}

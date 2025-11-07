// Runtime - Main game runtime (spec section 16)

import { Scene } from '../core/SceneManager';
import { HexGrid } from '../grid/HexGrid';
import { World } from '../ecs/World';
import { GameLoop } from '../core/GameLoop';
import { Renderer } from '../ui/Renderer';
import { CatalogLoader, Catalog } from '../data/CatalogLoader';
import { MapLoader, MapData } from '../data/MapLoader';
import { GraphBuilder } from '../pathfinding/GraphBuilder';
import { FlowField } from '../pathfinding/FlowField';
import { Entity } from '../ecs/Entity';
import { 
  createTransformComponent, 
  createStatsComponent, 
  createFactionComponent,
  createMovementComponent,
  createCombatComponent,
  createStatusEffectsComponent
} from '../ecs/components/Component';
import { SpawnSystem } from '../ecs/systems/SpawnSystem';
import { AISystem } from '../ecs/systems/AISystem';
import { MovementSystem } from '../ecs/systems/MovementSystem';
import { CombatSystem } from '../ecs/systems/CombatSystem';
import { EffectsSystem } from '../ecs/systems/EffectsSystem';
import { CleanupSystem } from '../ecs/systems/CleanupSystem';
import { DeploymentPhase } from '../scenes/DeploymentPhase';
import { WavePreview } from '../ui/WavePreview';

export class Runtime implements Scene {
  name: 'runtime' = 'runtime';
  private catalog?: Catalog;
  private mapData?: MapData;
  private grid?: HexGrid;
  private world?: World;
  private gameLoop?: GameLoop;
  private renderer?: Renderer;
  private flowField?: FlowField;
  private deploymentPhase?: DeploymentPhase;
  private wavePreview: WavePreview = new WavePreview();
  private gameStarted: boolean = false;
  private currentWave: number = 0;

  async init(): Promise<void> {
    console.log('🎮 Runtime Scene - Initializing...');
    
    // Clear body and add game container
    document.body.innerHTML = `
      <div id="game-container" style="width: 100vw; height: 100vh; position: relative; overflow: hidden;">
        <div id="canvas-container" style="width: 100%; height: 100%;"></div>
        
        <!-- HUD Top Left -->
        <div id="hud" style="position: absolute; top: 10px; left: 10px; background: rgba(0,0,0,0.7); padding: 15px; border-radius: 8px; color: white; font-family: monospace; font-size: 14px;">
          <div><strong>Wave:</strong> <span id="wave-info">0 / 0</span></div>
          <div><strong>Enemies:</strong> <span id="enemy-count">0</span></div>
          <div><strong>Boss HP:</strong> <span id="boss-hp">-</span></div>
          <div><strong>Time:</strong> <span id="game-time">0.0s</span></div>
          <div><strong>FPS:</strong> <span id="fps">60</span></div>
        </div>
        
        <!-- Legend Panel - Bottom Left -->
        <div id="legend" style="position: absolute; bottom: 100px; left: 10px; background: rgba(0,0,0,0.85); padding: 15px; border-radius: 8px; color: white; font-family: Arial; font-size: 12px; max-width: 250px; border: 2px solid #4fc3f7;">
          <div style="font-weight: bold; margin-bottom: 10px; font-size: 14px; color: #4fc3f7;">🗺️ Map Legend</div>
          <div style="line-height: 2;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <div style="width: 16px; height: 16px; background: #ff5252; border-radius: 50%;"></div>
              <span><strong>📍 Spawn:</strong> Nơi quái xuất hiện</span>
            </div>
            <div style="display: flex; align-items: center; gap: 8px;">
              <div style="width: 16px; height: 16px; background: #4caf50; border-radius: 50%;"></div>
              <span><strong>🎯 Goal:</strong> Đích đến của quái</span>
            </div>
            <div style="display: flex; align-items: center; gap: 8px;">
              <div style="width: 16px; height: 16px; background: #ff9800;"></div>
              <span><strong>🏰 Fortress:</strong> Pháo đài phòng thủ</span>
            </div>
            <div style="display: flex; align-items: center; gap: 8px;">
              <div style="width: 16px; height: 16px; background: #555555;"></div>
              <span><strong>Wall:</strong> Tường chắn</span>
            </div>
            <div style="display: flex; align-items: center; gap: 8px;">
              <div style="width: 16px; height: 16px; background: #1e90ff;"></div>
              <span><strong>Water:</strong> Nước (không đi được)</span>
            </div>
            <div style="display: flex; align-items: center; gap: 8px;">
              <div style="width: 16px; height: 16px; background: #4caf50; border-radius: 50%; border: 2px solid white;"></div>
              <span><strong>🛡️ Defender:</strong> Lính thủ của bạn</span>
            </div>
            <div style="display: flex; align-items: center; gap: 8px;">
              <div style="width: 16px; height: 16px; background: #f44336; border-radius: 50%; border: 2px solid white;"></div>
              <span><strong>👾 Enemy:</strong> Quái vật tấn công</span>
            </div>
          </div>
          <button id="btn-hide-legend" style="width: 100%; margin-top: 10px; padding: 6px; background: rgba(79,195,247,0.3); color: white; border: 1px solid #4fc3f7; border-radius: 4px; cursor: pointer; font-size: 11px;">Ẩn chú thích</button>
        </div>
        
        <!-- Tutorial Top Right -->
        <div id="tutorial" style="position: absolute; top: 10px; right: 10px; background: rgba(79,195,247,0.9); padding: 15px; border-radius: 8px; color: white; font-family: Arial; font-size: 13px; max-width: 300px; box-shadow: 0 4px 8px rgba(0,0,0,0.3);">
          <div style="font-weight: bold; margin-bottom: 10px; font-size: 15px;">📖 Tutorial - Controls</div>
          <div style="line-height: 1.6;">
            <strong>Mục tiêu:</strong> Tiêu diệt tất cả enemies trong các wave<br>
            <strong>Controls:</strong><br>
            • <strong>Pause:</strong> Tạm dừng game<br>
            • <strong>Speed:</strong> Tăng tốc độ (1x/2x/4x)<br>
            • <strong>Drag + Scroll:</strong> Di chuyển và zoom camera<br>
            • <strong>Q/E:</strong> Dùng skills Hero (sắp có)<br>
            <br>
            <strong>Gameplay:</strong><br>
            • Enemies xuất hiện từ spawn points (📍)<br>
            • Chúng di chuyển tới goals (🎯)<br>
            • Defenders bảo vệ fortress (🛡️)<br>
            • Wave có boss với khiên xoay<br>
          </div>
          <button id="btn-close-tutorial" style="width: 100%; margin-top: 10px; padding: 8px; background: rgba(0,0,0,0.3); color: white; border: 1px solid white; border-radius: 4px; cursor: pointer;">Đã hiểu ✓</button>
        </div>
        
        <!-- Control Buttons Bottom -->
        <div id="controls" style="position: absolute; bottom: 20px; left: 50%; transform: translateX(-50%); background: rgba(0,0,0,0.8); padding: 15px 30px; border-radius: 8px; display: flex; gap: 10px;">
          <button id="btn-back" style="background: #666; color: white; border: none; padding: 10px 20px; border-radius: 4px; cursor: pointer;">← Menu</button>
          <button id="btn-deploy" style="background: #4caf50; color: white; border: none; padding: 10px 20px; border-radius: 4px; cursor: pointer; font-weight: bold;">🛡️ Deploy Units</button>
          <button id="btn-start-wave" style="background: #f44336; color: white; border: none; padding: 10px 20px; border-radius: 4px; cursor: pointer; font-weight: bold;" disabled>⚔️ Start Wave 1</button>
          <button id="btn-pause" style="background: #2196f3; color: white; border: none; padding: 10px 20px; border-radius: 4px; cursor: pointer;" disabled>Pause</button>
          <button id="btn-speed" style="background: #2196f3; color: white; border: none; padding: 10px 20px; border-radius: 4px; cursor: pointer;" disabled>Speed: 1x</button>
        </div>
        
        <!-- Deployment UI Panel (Right side, initially hidden) -->
        <div id="deployment-ui" style="display: none; position: absolute; top: 0; right: 0; width: 350px; height: 100vh; background: rgba(0,0,0,0.95); border-left: 2px solid #4fc3f7; overflow-y: auto;">
          <!-- Deployment content will be injected here -->
        </div>
      </div>
    `;

    console.log('Loading catalog...');
    this.catalog = await CatalogLoader.load('/data/catalog.json');
    
    console.log('Loading map...');
    // Check if a map was selected from map selector
    const selectedMap = localStorage.getItem('hexTD_selectedMap');
    let mapPath = '/data/map.json'; // default
    
    if (selectedMap) {
      if (selectedMap === 'localStorage') {
        // Load from localStorage (last edited map)
        const savedMap = localStorage.getItem('hexTD_mapEditor');
        if (savedMap) {
          console.log('📋 Loading map from localStorage (last edited)');
          this.mapData = JSON.parse(savedMap);
          // Clear selection after load
          localStorage.removeItem('hexTD_selectedMap');
        } else {
          this.mapData = await MapLoader.load(mapPath);
        }
      } else if (selectedMap.startsWith('data/')) {
        // Load from public/data folder
        console.log(`📋 Loading map from: /${selectedMap}`);
        this.mapData = await MapLoader.load(`/${selectedMap}`);
        localStorage.removeItem('hexTD_selectedMap');
      } else {
        // Load from backend API
        console.log(`📋 Loading map from API: /api/maps/${selectedMap}`);
        const response = await fetch(`/api/maps/${selectedMap}`);
        if (response.ok) {
          this.mapData = await response.json();
        } else {
          console.warn('Failed to load selected map, using default');
          this.mapData = await MapLoader.load(mapPath);
        }
        localStorage.removeItem('hexTD_selectedMap');
      }
    } else {
      // No map selected, load default
      this.mapData = await MapLoader.load(mapPath);
    }

    if (!this.mapData) {
      throw new Error('Failed to load map data');
    }

    console.log('Initializing grid...');
    this.grid = new HexGrid({ radius: this.mapData.grid.radius });

    // Apply terrain data from map
    if (this.mapData.tiles) {
      console.log(`📐 Loading ${this.mapData.tiles.length} custom tiles...`);
      for (const tileData of this.mapData.tiles) {
        const tile = this.grid.getTile(tileData.pos);
        if (tile) {
          tile.terrain = tileData.terrain;
          tile.passable = tileData.passable;
          tile.structureId = tileData.structureId;
        }
      }
    }

    // Apply map structures
    if (this.mapData.structures) {
      for (const struct of this.mapData.structures) {
        console.log(`🏰 Processing structure: ${struct.id} (${struct.ref}), cells: ${struct.cells.length}`);
        for (const cell of struct.cells) {
          const tile = this.grid.getTile(cell);
          if (tile) {
            console.log(`   Setting tile (${cell.q},${cell.r}): structureId="${struct.id}"`);
            tile.structureId = struct.id;
            
            // Set passable based on structure type:
            // - "fortress" or "keep" (fortress center) = passable for archers
            // - "wall" = non-passable
            if (struct.ref === 'fortress' || struct.ref === 'keep') {
              tile.passable = true; // Fortress center - archers can deploy
              console.log(`   ✅ Fortress cell (${cell.q},${cell.r}): passable=true (RED)`);
            } else {
              tile.passable = false; // Wall - non-passable
              console.log(`   ⚫ Wall cell (${cell.q},${cell.r}): passable=false (GRAY)`);
            }
          } else {
            console.error(`   ❌ Tile not found at (${cell.q},${cell.r})`);
          }
        }
      }
    }

    // Initialize pathfinding
    console.log('Building graph...');
    const graphBuilder = new GraphBuilder(this.grid);
    const graph = graphBuilder.buildGraph();
    
    this.flowField = new FlowField(this.grid, graph);
    this.flowField.compute(this.mapData.goalPoints);

    // Initialize ECS
    console.log('Setting up ECS...');
    this.world = new World(this.grid);

    // Add systems in order: Spawn → AI → Movement → Combat → Effects → Cleanup
    this.world.addSystem(new SpawnSystem());
    this.world.addSystem(new AISystem());
    this.world.addSystem(new MovementSystem(this.grid, this.flowField));
    this.world.addSystem(new CombatSystem(this.grid));
    this.world.addSystem(new EffectsSystem());
    this.world.addSystem(new CleanupSystem());

    // Spawn player units
    if (this.mapData.playerUnits) {
      for (const unitDef of this.mapData.playerUnits) {
        const def = this.catalog.units[unitDef.ref];
        if (def) {
          const count = unitDef.count ?? 1;
          for (let i = 0; i < count; i++) {
            this.spawnUnit(def, unitDef.pos, 'player');
          }
        }
      }
    }

    // Initialize renderer
    console.log('Initializing renderer...');
    this.renderer = new Renderer(this.grid);
    const container = document.getElementById('canvas-container');
    if (container) {
      await this.renderer.init(container);
      
      // Re-render grid AFTER structures are applied
      console.log('🎨 Re-rendering grid with fortress colors...');
      this.renderer.renderGrid();
      
      // Render spawn and goal points
      this.renderer.renderMapPoints(this.mapData.spawnPoints, this.mapData.goalPoints);
    }

    // Initialize game loop (but don't start yet - wait for deployment)
    this.gameLoop = new GameLoop(this.world);

    // Setup UI controls
    this.setupUI();

    // Start render loop (visual updates)
    this.startRenderLoop();

    // Note: Game loop starts after deployment + wave preview
    console.log('✅ Game initialized - Ready for deployment!');
  }

  private spawnUnit(unitDef: any, pos: any, faction: 'player' | 'enemy'): void {
    if (!this.world || !this.grid) return;

    const entity = new Entity('unit');
    entity.addComponent(createTransformComponent(pos));
    entity.addComponent(createStatsComponent(unitDef.base));
    entity.addComponent(createFactionComponent(faction));
    entity.addComponent(createMovementComponent());
    entity.addComponent(createCombatComponent());
    entity.addComponent(createStatusEffectsComponent());

    // Add to grid
    const tile = this.grid.getTile(pos);
    if (tile) {
      tile.addUnit(entity.id);
    }

    this.world.addEntity(entity);
  }

  /**
   * Expand fortress cells to include neighbors within radius 2
   * This creates maximum deployment zone for cavalry (2 rings)
   */
  private expandDeploymentZone(fortressCells: Array<{q: number, r: number}>): Array<{q: number, r: number}> {
    const deploymentZone = new Set<string>();
    
    // Add all fortress cells
    for (const cell of fortressCells) {
      const key = `${cell.q},${cell.r}`;
      deploymentZone.add(key);
    }
    
    // Hex directions: 6 neighbors
    const hexDirections = [
      { q: 1, r: 0 },   // Right
      { q: 1, r: -1 },  // Top-right
      { q: 0, r: -1 },  // Top-left
      { q: -1, r: 0 },  // Left
      { q: -1, r: 1 },  // Bottom-left
      { q: 0, r: 1 },   // Bottom-right
    ];
    
    // BFS to add cells within 2 rings
    const visited = new Set<string>(fortressCells.map(c => `${c.q},${c.r}`));
    const queue: Array<{ cell: {q: number, r: number}, dist: number }> = 
      fortressCells.map(c => ({ cell: c, dist: 0 }));

    while (queue.length > 0) {
      const { cell, dist } = queue.shift()!;
      
      if (dist >= 2) continue; // Max 2 rings

      for (const dir of hexDirections) {
        const neighbor = { q: cell.q + dir.q, r: cell.r + dir.r };
        const key = `${neighbor.q},${neighbor.r}`;
        
        if (visited.has(key)) continue;
        visited.add(key);

        const tile = this.grid?.getTile(neighbor);
        if (tile && tile.passable) {
          deploymentZone.add(key);
          queue.push({ cell: neighbor, dist: dist + 1 });
        }
      }
    }
    
    // Convert back to array
    return Array.from(deploymentZone).map(key => {
      const [q, r] = key.split(',').map(Number);
      return { q, r };
    });
  }

  private setupUI(): void {
    // Close tutorial button
    const btnCloseTutorial = document.getElementById('btn-close-tutorial');
    const tutorialPanel = document.getElementById('tutorial');
    btnCloseTutorial?.addEventListener('click', () => {
      if (tutorialPanel) {
        tutorialPanel.style.display = 'none';
      }
    });

    // Hide/Show legend button
    const btnHideLegend = document.getElementById('btn-hide-legend');
    const legendPanel = document.getElementById('legend');
    let legendVisible = true;
    btnHideLegend?.addEventListener('click', () => {
      if (legendPanel && btnHideLegend) {
        legendVisible = !legendVisible;
        if (legendVisible) {
          // Show legend
          legendPanel.style.display = 'block';
          btnHideLegend.textContent = 'Ẩn chú thích';
        } else {
          // Hide legend but keep button visible
          legendPanel.style.display = 'none';
          btnHideLegend.textContent = '🗺️ Hiện chú thích';
          // Button stays in place
        }
      }
    });

    // Back to menu button
    const btnBack = document.getElementById('btn-back');
    btnBack?.addEventListener('click', () => {
      const event = new CustomEvent('scene-change', { detail: { scene: 'menu' } });
      window.dispatchEvent(event);
    });

    // Deploy Units button
    const btnDeploy = document.getElementById('btn-deploy');
    btnDeploy?.addEventListener('click', () => {
      this.startDeploymentPhase();
    });

    // Start Wave button
    const btnStartWave = document.getElementById('btn-start-wave');
    btnStartWave?.addEventListener('click', () => {
      this.showWavePreview();
    });

    // Pause button
    const btnPause = document.getElementById('btn-pause');
    btnPause?.addEventListener('click', () => {
      if (this.gameLoop) {
        if (btnPause.textContent === 'Pause') {
          this.gameLoop.pause();
          btnPause.textContent = 'Resume';
        } else {
          this.gameLoop.resume();
          btnPause.textContent = 'Pause';
        }
      }
    });

    // Speed button
    const btnSpeed = document.getElementById('btn-speed');
    btnSpeed?.addEventListener('click', () => {
      if (this.gameLoop) {
        const speeds = [1, 2, 4];
        const current = this.gameLoop.getSpeed();
        const nextIndex = (speeds.indexOf(current) + 1) % speeds.length;
        const newSpeed = speeds[nextIndex];
        this.gameLoop.setSpeed(newSpeed);
        btnSpeed.textContent = `Speed: ${newSpeed}x`;
      }
    });
  }

  private startRenderLoop(): void {
    const render = () => {
      if (this.renderer && this.world) {
        this.renderer.renderUnits(this.world.getEntities());
      }

      // Update HUD
      if (this.world && this.gameLoop) {
        const enemyCount = this.world.getEntitiesByType('unit').filter(e => {
          const faction = e.getComponent<any>('faction');
          return faction?.faction === 'enemy';
        }).length;

        document.getElementById('enemy-count')!.textContent = enemyCount.toString();
        document.getElementById('game-time')!.textContent = (this.gameLoop.getTickCount() / 60).toFixed(1) + 's';
      }

      requestAnimationFrame(render);
    };
    render();
  }

  private startDeploymentPhase(): void {
    if (!this.renderer || !this.grid || !this.mapData) return;

    // DON'T hide map - keep it visible!
    // this.renderer.setGridVisible(false); // REMOVED

    // Get fortress cells from map structures
    const fortressCells: Array<{q: number, r: number}> = [];
    if (this.mapData.structures) {
      for (const structure of this.mapData.structures) {
        fortressCells.push(...structure.cells);
      }
    }

    // Expand deployment zone to include cells within 1 hex of fortress
    const deploymentZone = this.expandDeploymentZone(fortressCells);
    console.log(`🏰 Fortress cells: ${fortressCells.length}, Deployment zone: ${deploymentZone.length}`);

    // Get defenders from map
    console.log('📦 Map playerUnits:', this.mapData.playerUnits);
    const defenders = (this.mapData.playerUnits || []).map(unit => ({
      unitRef: unit.ref,
      count: unit.count || 1,
      name: unit.ref.replace('_', ' '),
    }));
    console.log('🛡️ Defenders array:', defenders);

    // Create deployment phase with expanded zone
    this.deploymentPhase = new DeploymentPhase(
      this.renderer.getApp(), // Use getter to access PIXI app
      this.grid,
      defenders,
      deploymentZone, // Use expanded zone instead of just fortress cells
      fortressCells   // Pass fortress cells separately for unit-specific rules
    );

    // Show deployment UI
    const deploymentUI = document.getElementById('deployment-ui');
    if (deploymentUI) {
      deploymentUI.style.display = 'block';
    }

    // Disable deploy button
    const btnDeploy = document.getElementById('btn-deploy') as HTMLButtonElement;
    if (btnDeploy) btnDeploy.disabled = true;

    // Initialize deployment
    this.deploymentPhase.init(
      (placements: Array<{ unitRef: string; pos: { q: number; r: number } }>) => {
        // Deployment complete - spawn units
        console.log('🛡️ Deployment complete:', placements);
        
        // Map already visible - no need to show again
        // if (this.renderer) {
        //   this.renderer.setGridVisible(true);
        // }
        
        // Hide deployment UI
        const deploymentUI = document.getElementById('deployment-ui');
        if (deploymentUI) {
          deploymentUI.style.display = 'none';
        }
        
        // Re-enable deploy button
        const btnDeploy = document.getElementById('btn-deploy') as HTMLButtonElement;
        if (btnDeploy) btnDeploy.disabled = false;
        
        // Destroy deployment phase
        if (this.deploymentPhase) {
          this.deploymentPhase.destroy();
          this.deploymentPhase = undefined;
        }
        
        // Spawn defender units at placed positions
        for (const placement of placements) {
          const unitDef = this.catalog?.units[placement.unitRef];
          if (unitDef) {
            this.spawnUnit(unitDef, placement.pos, 'player');
          }
        }
        
        // Show wave preview
        this.showWavePreview();
      },
      () => {
        // Cancel - go back to viewing map
        console.log('🔙 Deployment cancelled - returning to map view');
        
        // Hide deployment UI
        const deploymentUI = document.getElementById('deployment-ui');
        if (deploymentUI) {
          deploymentUI.style.display = 'none';
        }
        
        // Re-enable deploy button
        const btnDeploy = document.getElementById('btn-deploy') as HTMLButtonElement;
        if (btnDeploy) btnDeploy.disabled = false;
        
        // Destroy deployment phase
        if (this.deploymentPhase) {
          this.deploymentPhase.destroy();
          this.deploymentPhase = undefined;
        }
        
        // Show main grid again
        if (this.renderer) {
          this.renderer.setGridVisible(true);
        }
      }
    );
  }

  private showWavePreview(): void {
    if (!this.mapData || !this.mapData.waves) return;

    this.currentWave++;
    const wave = this.mapData.waves[this.currentWave - 1];
    if (!wave) {
      console.log('✅ All waves completed!');
      alert('🎉 Chiến thắng! Tất cả waves đã hoàn thành!');
      return;
    }

    // Build wave info from map data (using WaveDef format from Types.ts)
    const waveInfo = {
      waveNumber: this.currentWave,
      enemies: wave.groups.map((group: any) => ({
        unitRef: group.unit,
        count: group.count,
        name: group.unit.replace('_', ' '),
        health: 100, // TODO: Get from catalog
        damage: 10,
        speed: 1.5,
        icon: group.unit.includes('boss') ? '👹' : group.unit.includes('cavalry') ? '🐎' : '🐺',
      })),
      delay: 3, // Default 3 seconds
      interval: 2, // Default 2 seconds between spawns
      totalEnemies: wave.groups.reduce((sum: number, g: any) => sum + g.count, 0),
    };

    // Show wave preview
    this.wavePreview.show(waveInfo, () => {
      console.log(`⚔️ Starting wave ${this.currentWave}...`);
      this.startWave();
    });
  }

  private startWave(): void {
    if (!this.gameStarted) {
      // First wave - start game loop
      this.gameStarted = true;
      this.gameLoop?.start();
      
      // Enable pause and speed buttons
      const btnPause = document.getElementById('btn-pause') as HTMLButtonElement;
      const btnSpeed = document.getElementById('btn-speed') as HTMLButtonElement;
      if (btnPause) btnPause.disabled = false;
      if (btnSpeed) btnSpeed.disabled = false;
    }

    // Update start wave button for next wave
    const btnStartWave = document.getElementById('btn-start-wave') as HTMLButtonElement;
    if (btnStartWave && this.mapData && this.mapData.waves) {
      if (this.currentWave < this.mapData.waves.length) {
        btnStartWave.textContent = `⚔️ Start Wave ${this.currentWave + 1}`;
        btnStartWave.disabled = false;
      } else {
        btnStartWave.textContent = '✓ Final Wave';
        btnStartWave.disabled = true;
      }
    }

    // TODO: Implement actual wave spawning with WaveManager
    console.log('Wave started - spawning enemies...');
  }

  destroy(): void {
    console.log('🛑 Runtime Scene - Destroying...');
    
    // Cleanup deployment phase first (if active)
    if (this.deploymentPhase) {
      try {
        this.deploymentPhase.destroy();
        this.deploymentPhase = undefined;
      } catch (err) {
        console.warn('Failed to destroy deployment phase:', err);
      }
    }

    // Hide wave preview
    if (this.wavePreview) {
      try {
        this.wavePreview.hide();
      } catch (err) {
        console.warn('Failed to hide wave preview:', err);
      }
    }

    // Stop game loop
    if (this.gameLoop) {
      this.gameLoop.stop();
    }

    // Destroy renderer
    if (this.renderer) {
      try {
        this.renderer.destroy();
      } catch (err) {
        console.warn('Failed to destroy renderer:', err);
      }
    }

    // Clear world
    if (this.world) {
      this.world.reset();
    }

    // Clear DOM
    document.body.innerHTML = '';
  }

  update(_deltaTime: number): void {
    // Game loop handles its own updates
  }
}

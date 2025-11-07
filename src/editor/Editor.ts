// Map Editor Scene (spec section 16)

import { Scene } from '../core/SceneManager';
import { HexGrid } from '../grid/HexGrid';
import { Tile } from '../grid/Tile';
import { HexCoord, TerrainType } from '../core/Types';
import { hexToKey, hexDistance, hexNeighbors } from '../core/HexUtils';
import { GraphBuilder } from '../pathfinding/GraphBuilder';
import { FlowField } from '../pathfinding/FlowField';
import * as PIXI from 'pixi.js';

type EditorTool = 'terrain' | 'structure' | 'spawn' | 'goal' | 'erase';
type TerrainBrush = 'ground' | 'wall' | 'water';

interface WaveConfig {
  delay: number;
  groups: Array<{
    unitRef: string;
    count: number;
    spawnIndex: number;
    interval: number;
  }>;
}

interface DefenderGroup {
  unitRef: string;
  count: number;
  structureId: string;
}

export class Editor implements Scene {
  name: 'editor' = 'editor';
  
  private app?: PIXI.Application;
  private grid?: HexGrid;
  private gridContainer?: PIXI.Container;
  private overlayContainer?: PIXI.Container;
  
  private currentTool: EditorTool = 'terrain';
  private currentTerrain: TerrainBrush = 'ground';
  private hexSize: number = 30;
  private gridRadius: number = 12;
  private zoomLevel: number = 1;
  
  private spawnPoints: HexCoord[] = [];
  private goalPoints: HexCoord[] = [];
  private structures: Map<string, { cells: HexCoord[]; type: string }> = new Map();
  private structureCounter: number = 0;
  private waves: WaveConfig[] = [];
  private defenders: DefenderGroup[] = [];
  
  private isDragging: boolean = false;
  private dragStart: { x: number; y: number } = { x: 0, y: 0 };

  async init(): Promise<void> {
    console.log('🛠️ Editor Scene - Initializing...');
    
    // Create UI with horizontal toolbar
    document.body.innerHTML = `
      <div id="editor-container" style="width: 100vw; height: 100vh; display: flex; flex-direction: column; background: #1a1a2e;">
        
        <!-- Top Toolbar - Horizontal -->
        <div id="toolbar" style="background: rgba(0,0,0,0.95); color: white; padding: 12px 20px; display: flex; align-items: center; gap: 15px; border-bottom: 2px solid #4fc3f7; font-family: Arial; flex-wrap: wrap;">
          <button id="btn-back" style="padding: 8px 16px; background: #666; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: bold;">← Menu</button>
          
          <div style="width: 2px; height: 30px; background: #444;"></div>
          
          <!-- Tools -->
          <button class="tool-btn" data-tool="terrain" style="padding: 8px 16px; background: #2196f3; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 13px;">🌍 Terrain</button>
          <button class="tool-btn" data-tool="structure" style="padding: 8px 16px; background: #333; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 13px;">🏰 Structure</button>
          <button class="tool-btn" data-tool="spawn" style="padding: 8px 16px; background: #333; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 13px;">📍 Spawn</button>
          <button class="tool-btn" data-tool="goal" style="padding: 8px 16px; background: #333; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 13px;">🎯 Goal</button>
          <button class="tool-btn" data-tool="erase" style="padding: 8px 16px; background: #333; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 13px;">🗑️ Erase</button>
          
          <div style="width: 2px; height: 30px; background: #444;"></div>
          
          <!-- Terrain brushes (show when terrain selected) -->
          <div id="terrain-options" style="display: flex; gap: 8px;">
            <button class="terrain-btn" data-terrain="ground" style="padding: 6px 12px; background: #4caf50; color: white; border: none; border-radius: 3px; cursor: pointer; font-size: 12px;">🟢 Ground</button>
            <button class="terrain-btn" data-terrain="wall" style="padding: 6px 12px; background: #424242; color: white; border: none; border-radius: 3px; cursor: pointer; font-size: 12px;">⬛ Wall</button>
            <button class="terrain-btn" data-terrain="water" style="padding: 6px 12px; background: #2196f3; color: white; border: none; border-radius: 3px; cursor: pointer; font-size: 12px;">🔵 Water</button>
          </div>
          
          <div style="flex: 1;"></div>
          
          <!-- Actions -->
          <button id="btn-defenders" style="padding: 8px 16px; background: #ff5722; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: bold;">🛡️ Defenders</button>
          <button id="btn-waves" style="padding: 8px 16px; background: #9c27b0; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: bold;">👾 Waves</button>
          <button id="btn-validate" style="padding: 8px 16px; background: #ff9800; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: bold;">✓ Validate</button>
          <button id="btn-export" style="padding: 8px 16px; background: #4caf50; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: bold;">� Save</button>
          <button id="btn-import" style="padding: 8px 16px; background: #2196f3; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: bold;">📂 Load</button>
          <input type="file" id="file-input" accept=".json" style="display: none;">
        </div>
        
        <!-- Main Content Area -->
        <div style="flex: 1; display: flex; position: relative;">
          
          <!-- Canvas -->
          <div id="canvas-container" style="flex: 1; position: relative; background: #0f0f1e;"></div>
          
          <!-- Right Panel - Stats & Info -->
          <div id="right-panel" style="width: 250px; background: rgba(0,0,0,0.9); color: white; padding: 15px; overflow-y: auto; font-family: Arial; font-size: 13px;">
            <h3 style="color: #4fc3f7; margin-top: 0;">Map Info</h3>
            
            <div style="margin-bottom: 15px; padding: 10px; background: rgba(79,195,247,0.1); border-radius: 4px;">
              <div><strong>Grid Radius:</strong></div>
              <div style="display: flex; gap: 8px; margin-top: 5px;">
                <input type="number" id="input-radius" value="12" min="5" max="20" style="flex: 1; padding: 5px; background: #333; color: white; border: 1px solid #666; border-radius: 3px;">
                <button id="btn-resize" style="padding: 5px 12px; background: #4fc3f7; color: white; border: none; border-radius: 3px; cursor: pointer;">Set</button>
              </div>
            </div>
            
            <div style="margin-bottom: 15px; padding: 10px; background: rgba(255,255,255,0.05); border-radius: 4px;">
              <h4 style="margin: 0 0 8px 0; color: #4fc3f7;">Statistics</h4>
              <div style="line-height: 1.8;">
                <div>📍 Spawns: <strong id="spawn-count">0</strong></div>
                <div>🎯 Goals: <strong id="goal-count">0</strong></div>
                <div>🏰 Structures: <strong id="structure-count">0</strong></div>
                <div>�️ Defenders: <strong id="defender-count">0</strong></div>
                <div>�👾 Waves: <strong id="wave-count">0</strong></div>
              </div>
            </div>
            
            <div style="margin-bottom: 15px; padding: 10px; background: rgba(79,195,247,0.1); border-radius: 4px;">
              <h4 style="margin: 0 0 8px 0; color: #4fc3f7;">Controls</h4>
              <div style="font-size: 11px; line-height: 1.6;">
                • <strong>Left Click:</strong> Place/Edit<br>
                • <strong>Right Drag:</strong> Pan camera<br>
                • <strong>Scroll:</strong> Zoom in/out<br>
                • <strong>ESC:</strong> Cancel action
              </div>
            </div>
            
            <button id="btn-clear" style="width: 100%; padding: 10px; background: #f44336; color: white; border: none; border-radius: 4px; cursor: pointer; margin-bottom: 10px;">�️ Clear All</button>
            <button id="btn-load-saved" style="width: 100%; padding: 10px; background: #ff9800; color: white; border: none; border-radius: 4px; cursor: pointer;">� Load Last Saved</button>
          </div>
        </div>
        
        <!-- Status Bar Bottom -->
        <div id="status-bar" style="background: rgba(0,0,0,0.9); color: white; padding: 8px 20px; font-family: monospace; font-size: 12px; border-top: 1px solid #333; display: flex; justify-content: space-between; align-items: center;">
          <span id="status-text">Ready - Select a tool to start</span>
          <span id="zoom-level" style="color: #4fc3f7;">Zoom: 100%</span>
        </div>
        
        <!-- Tutorial Overlay (hidden after first use) -->
        <div id="tutorial-overlay" style="position: absolute; top: 80px; left: 50%; transform: translateX(-50%); max-width: 600px; background: rgba(79,195,247,0.95); color: white; padding: 20px; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.3); z-index: 1000; font-family: Arial;">
          <h3 style="margin-top: 0; color: white;">📖 Map Editor Tutorial</h3>
          <div style="line-height: 1.8; font-size: 14px;">
            <strong>1. Terrain:</strong> Vẽ ground/wall/water bằng cách click vào hex<br>
            <strong>2. Structure:</strong> Đặt fortress (chiếm 7 hex) - click để đặt trung tâm<br>
            <strong>3. Spawn/Goal:</strong> Đặt điểm xuất phát và đích của enemies<br>
            <strong>4. Waves Editor:</strong> Thiết lập enemies spawn theo waves<br>
            <strong>5. Validate:</strong> Kiểm tra xem có đường đi từ spawn→goal không<br>
            <strong>6. Save:</strong> Lưu map vào file JSON<br>
            <br>
            <em style="color: #FFD700;">⚠️ Map cần ít nhất 1 spawn, 1 goal và 1 wave để chơi được!</em>
          </div>
          <button id="btn-close-tutorial" style="width: 100%; margin-top: 15px; padding: 10px; background: rgba(0,0,0,0.5); color: white; border: 1px solid white; border-radius: 4px; cursor: pointer; font-weight: bold;">Got it! ✓</button>
        </div>
        
        <!-- Wave Editor Modal -->
        <div id="wave-editor-modal" style="display: none; position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: rgba(0,0,0,0.85); z-index: 2000; align-items: center; justify-content: center;">
          <div style="background: #1a1a2e; color: white; padding: 30px; border-radius: 8px; max-width: 800px; max-height: 80vh; overflow-y: auto; font-family: Arial; border: 2px solid #4fc3f7;">
            <h2 style="color: #4fc3f7; margin-top: 0;">👾 Wave Editor</h2>
            
            <div style="margin-bottom: 20px; padding: 15px; background: rgba(79,195,247,0.1); border-radius: 4px; font-size: 13px;">
              <strong>How it works:</strong> Each wave contains groups of enemies that spawn from specific spawn points. Configure delay, enemy type, count, and spawn interval.
            </div>
            
            <div id="waves-list" style="margin-bottom: 20px;">
              <!-- Waves will be dynamically added here -->
            </div>
            
            <button id="btn-add-wave" style="padding: 10px 20px; background: #4caf50; color: white; border: none; border-radius: 4px; cursor: pointer; margin-right: 10px;">+ Add Wave</button>
            <button id="btn-close-wave-editor" style="padding: 10px 20px; background: #666; color: white; border: none; border-radius: 4px; cursor: pointer;">Close</button>
          </div>
        </div>
        
        <!-- Defenders Editor Modal -->
        <div id="defenders-editor-modal" style="display: none; position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: rgba(0,0,0,0.85); z-index: 2000; align-items: center; justify-content: center;">
          <div style="background: #1a1a2e; color: white; padding: 30px; border-radius: 8px; max-width: 800px; max-height: 80vh; overflow-y: auto; font-family: Arial; border: 2px solid #ff5722;">
            <h2 style="color: #ff5722; margin-top: 0;">🛡️ Defenders Editor</h2>
            
            <div style="margin-bottom: 20px; padding: 15px; background: rgba(255,87,34,0.1); border-radius: 4px; font-size: 13px;">
              <strong>How it works:</strong> Assign hero units (cavalry) to defend your fortresses. Each fortress can have multiple defender groups.
            </div>
            
            <div id="defenders-list" style="margin-bottom: 20px;">
              <!-- Defenders will be dynamically added here -->
            </div>
            
            <button id="btn-add-defender" style="padding: 10px 20px; background: #4caf50; color: white; border: none; border-radius: 4px; cursor: pointer; margin-right: 10px;">+ Add Defender Group</button>
            <button id="btn-close-defenders-editor" style="padding: 10px 20px; background: #666; color: white; border: none; border-radius: 4px; cursor: pointer;">Close</button>
          </div>
        </div>
      </div>
    `;

    // Initialize grid
    this.grid = new HexGrid({ radius: this.gridRadius });

    // Initialize PixiJS
    this.app = new PIXI.Application({
      width: window.innerWidth - 280,
      height: window.innerHeight,
      backgroundColor: 0x0f0f1e,
      antialias: true,
    });

    const container = document.getElementById('canvas-container');
    if (container) {
      container.appendChild(this.app.view as HTMLCanvasElement);
    }

    this.gridContainer = new PIXI.Container();
    this.overlayContainer = new PIXI.Container();
    
    this.app.stage.addChild(this.gridContainer);
    this.app.stage.addChild(this.overlayContainer);

    // Center view (account for right panel)
    this.app.stage.position.set((this.app.screen.width - 250) / 2, this.app.screen.height / 2);

    // Render initial grid
    this.renderGrid();

    // Setup UI handlers
    this.setupUI();
    this.setupCameraDrag();
    this.setupZoom();
    this.setupCanvasInteraction();

    console.log('✅ Editor ready!');
    this.setStatus('Editor ready. Select a tool to start. Drag to pan camera.');
  }

  private setupCameraDrag(): void {
    if (!this.app) return;

    const canvas = this.app.view as HTMLCanvasElement;
    
    // Use native canvas events for better control
    canvas.addEventListener('mousedown', (event: MouseEvent) => {
      if (event.button === 2) { // Right click
        this.isDragging = true;
        this.dragStart = { x: event.clientX, y: event.clientY };
        event.preventDefault();
      }
    });

    canvas.addEventListener('mousemove', (event: MouseEvent) => {
      if (this.isDragging) {
        const dx = event.clientX - this.dragStart.x;
        const dy = event.clientY - this.dragStart.y;
        
        if (this.app) {
          this.app.stage.position.x += dx;
          this.app.stage.position.y += dy;
        }
        
        this.dragStart = { x: event.clientX, y: event.clientY };
        event.preventDefault();
      }
    });

    canvas.addEventListener('mouseup', (event: MouseEvent) => {
      if (event.button === 2) {
        this.isDragging = false;
        event.preventDefault();
      }
    });

    canvas.addEventListener('mouseleave', () => {
      this.isDragging = false;
    });

    // Prevent context menu on right click
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  private renderGrid(): void {
    if (!this.gridContainer || !this.grid) return;

    this.gridContainer.removeChildren();

    const tiles = this.grid.getAllTiles();
    for (const tile of tiles) {
      const hex = this.drawHex(tile);
      this.gridContainer.addChild(hex);
    }

    this.renderOverlays();
  }

  private drawHex(tile: Tile): PIXI.Graphics {
    const { x, y } = this.hexToPixel(tile.pos);
    const hex = new PIXI.Graphics();

    // Fill color based on terrain/structure
    let fillColor = 0x4caf50; // ground - XANH LÁ
    let lineColor = 0x888888;
    let lineWidth = 2;

    if (tile.structureId) {
      // Structure - màu đỏ nổi bật
      fillColor = 0xd32f2f;
      lineColor = 0xff5252;
      lineWidth = 3;
    } else if (tile.terrain === 'wall') {
      fillColor = 0x424242; // wall - XÁM ĐẬM
    } else if (tile.terrain === 'water') {
      fillColor = 0x2196f3; // water - XANH NƯỚC BIỂN
    }

    hex.beginFill(fillColor, 0.8);
    hex.lineStyle(lineWidth, lineColor, 0.8);

    // Draw hexagon
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI / 3) * i;
      const hx = x + this.hexSize * Math.cos(angle);
      const hy = y + this.hexSize * Math.sin(angle);
      if (i === 0) hex.moveTo(hx, hy);
      else hex.lineTo(hx, hy);
    }
    hex.closePath();
    hex.endFill();

    // Interactive
    hex.eventMode = 'static';
    hex.cursor = 'pointer';
    
    (hex as any)._hexCoord = tile.pos;

    return hex;
  }

  private renderOverlays(): void {
    if (!this.overlayContainer) return;
    this.overlayContainer.removeChildren();

    // Draw spawn points
    for (const spawn of this.spawnPoints) {
      const marker = this.createMarker(spawn, 0x4caf50, '📍');
      this.overlayContainer.addChild(marker);
    }

    // Draw goal points
    for (const goal of this.goalPoints) {
      const marker = this.createMarker(goal, 0xf44336, '🎯');
      this.overlayContainer.addChild(marker);
    }
  }

  private createMarker(pos: HexCoord, color: number, icon: string): PIXI.Container {
    const container = new PIXI.Container();
    const { x, y } = this.hexToPixel(pos);

    const circle = new PIXI.Graphics();
    circle.beginFill(color, 0.7);
    circle.drawCircle(0, 0, 15);
    circle.endFill();

    const text = new PIXI.Text(icon, {
      fontSize: 20,
      align: 'center',
    });
    text.anchor.set(0.5);

    container.addChild(circle);
    container.addChild(text);
    container.position.set(x, y);

    return container;
  }

  private hexToPixel(hex: HexCoord): { x: number; y: number } {
    const x = this.hexSize * (3 / 2) * hex.q;
    const y = this.hexSize * Math.sqrt(3) * (hex.r + hex.q / 2);
    return { x, y };
  }

  private pixelToHex(x: number, y: number): HexCoord | null {
    if (!this.app) return null;

    // Adjust for stage position and zoom
    // Convert screen coordinates to world coordinates
    const worldX = (x - this.app.stage.position.x) / this.zoomLevel;
    const worldY = (y - this.app.stage.position.y) / this.zoomLevel;

    // Convert to hex coordinates
    const q = ((2 / 3) * worldX) / this.hexSize;
    const r = ((-1 / 3) * worldX + (Math.sqrt(3) / 3) * worldY) / this.hexSize;

    // Round to nearest hex
    const s = -q - r;
    let rq = Math.round(q);
    let rr = Math.round(r);
    const rs = Math.round(s);

    const qDiff = Math.abs(rq - q);
    const rDiff = Math.abs(rr - r);
    const sDiff = Math.abs(rs - s);

    if (qDiff > rDiff && qDiff > sDiff) {
      rq = -rr - rs;
    } else if (rDiff > sDiff) {
      rr = -rq - rs;
    }

    const coord = { q: rq, r: rr };

    // Check if in bounds
    if (this.grid && hexDistance({ q: 0, r: 0 }, coord) <= this.gridRadius) {
      return coord;
    }

    return null;
  }

  private setupCanvasInteraction(): void {
    if (!this.app || !this.gridContainer) return;

    const canvas = this.app.view as HTMLCanvasElement;
    
    canvas.addEventListener('mousedown', (event: MouseEvent) => {
      // Only handle left click for placing
      if (event.button === 0 && !this.isDragging) {
        const rect = canvas.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        
        const coord = this.pixelToHex(x, y);
        if (coord) {
          this.handleClick(coord);
        }
      }
    });
  }

  private handleClick(coord: HexCoord): void {
    if (!this.grid) return;

    const tile = this.grid.getTile(coord);
    if (!tile) return;

    switch (this.currentTool) {
      case 'terrain':
        this.placeTerrain(tile);
        break;
      case 'spawn':
        this.placeSpawn(coord);
        break;
      case 'goal':
        this.placeGoal(coord);
        break;
      case 'structure':
        this.placeStructure(coord);
        break;
      case 'erase':
        this.erase(coord);
        break;
    }

    this.updateStats();
    this.renderGrid();
  }

  private placeTerrain(tile: Tile): void {
    const terrainMap: Record<TerrainBrush, { terrain: TerrainType; passable: boolean }> = {
      ground: { terrain: 'ground', passable: true },
      wall: { terrain: 'wall', passable: false },
      water: { terrain: 'water', passable: false },
    };

    const config = terrainMap[this.currentTerrain];
    tile.terrain = config.terrain;
    tile.passable = config.passable;
    
    this.setStatus(`Placed ${this.currentTerrain} at ${hexToKey(tile.pos)}`);
  }

  private placeSpawn(coord: HexCoord): void {
    const key = hexToKey(coord);
    const exists = this.spawnPoints.some(p => hexToKey(p) === key);
    
    if (!exists) {
      this.spawnPoints.push({ ...coord });
      this.setStatus(`Added spawn point at ${key}`);
    }
  }

  private placeGoal(coord: HexCoord): void {
    const key = hexToKey(coord);
    const exists = this.goalPoints.some(p => hexToKey(p) === key);
    
    if (!exists) {
      this.goalPoints.push({ ...coord });
      this.setStatus(`Added goal point at ${key}`);
    }
  }

  private placeStructure(coord: HexCoord): void {
    if (!this.grid) return;

    // Structure chiếm 1 hex trung tâm + 6 hex xung quanh (ring radius 1)
    const centerTile = this.grid.getTile(coord);
    if (!centerTile) {
      this.setStatus('❌ Cannot place structure: position out of bounds');
      return;
    }

    // Get all cells (center + neighbors)
    const cells: HexCoord[] = [{ ...coord }];
    const neighbors = hexNeighbors(coord);
    
    // Validate: tất cả cells phải tồn tại và trống
    for (const neighbor of neighbors) {
      const tile = this.grid.getTile(neighbor);
      if (!tile) {
        this.setStatus('❌ Cannot place structure: extends beyond grid boundary');
        return;
      }
      if (tile.structureId) {
        this.setStatus('❌ Cannot place structure: overlaps existing structure');
        return;
      }
      // Check if spawn/goal exists at this position
      const key = hexToKey(neighbor);
      const hasSpawn = this.spawnPoints.some(p => hexToKey(p) === key);
      const hasGoal = this.goalPoints.some(p => hexToKey(p) === key);
      if (hasSpawn || hasGoal) {
        this.setStatus('❌ Cannot place structure: overlaps spawn/goal point');
        return;
      }
      cells.push({ ...neighbor });
    }

    // Check center tile
    if (centerTile.structureId) {
      this.setStatus('❌ Cannot place structure: center already occupied');
      return;
    }
    const centerKey = hexToKey(coord);
    if (this.spawnPoints.some(p => hexToKey(p) === centerKey) || 
        this.goalPoints.some(p => hexToKey(p) === centerKey)) {
      this.setStatus('❌ Cannot place structure: center has spawn/goal');
      return;
    }

    // All valid - place structure
    const id = `struct_${this.structureCounter++}`;
    this.structures.set(id, {
      cells: cells,
      type: 'fortress',
    });

    // Mark all tiles
    for (const cell of cells) {
      const tile = this.grid.getTile(cell);
      if (tile) {
        tile.structureId = id;
        tile.passable = false;
        tile.terrain = 'wall';
      }
    }

    this.setStatus(`✅ Placed fortress (7 hexes) at ${hexToKey(coord)}`);
  }

  private erase(coord: HexCoord): void {
    const key = hexToKey(coord);

    // Remove from spawns
    this.spawnPoints = this.spawnPoints.filter(p => hexToKey(p) !== key);

    // Remove from goals
    this.goalPoints = this.goalPoints.filter(p => hexToKey(p) !== key);

    // Remove structure
    const tile = this.grid?.getTile(coord);
    if (tile && tile.structureId) {
      this.structures.delete(tile.structureId);
      tile.structureId = null;
      tile.passable = true;
    }

    this.setStatus(`Erased at ${key}`);
  }

  private setupUI(): void {
    // Close tutorial button
    const btnCloseTutorial = document.getElementById('btn-close-tutorial');
    const tutorialPanel = document.getElementById('tutorial-overlay');
    btnCloseTutorial?.addEventListener('click', () => {
      if (tutorialPanel) {
        tutorialPanel.style.display = 'none';
      }
    });

    // Back button
    document.getElementById('btn-back')?.addEventListener('click', () => {
      const event = new CustomEvent('scene-change', { detail: { scene: 'menu' } });
      window.dispatchEvent(event);
    });

    // Tool buttons
    document.querySelectorAll('.tool-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const tool = (e.target as HTMLElement).dataset.tool as EditorTool;
        this.setTool(tool);
      });
    });

    // Terrain buttons
    document.querySelectorAll('.terrain-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const terrain = (e.target as HTMLElement).dataset.terrain as TerrainBrush;
        this.currentTerrain = terrain;
        
        // Highlight selected
        document.querySelectorAll('.terrain-btn').forEach(b => {
          (b as HTMLElement).style.opacity = '0.6';
        });
        (btn as HTMLElement).style.opacity = '1';
        
        this.setStatus(`Terrain brush: ${terrain}`);
      });
    });

    // Validate
    document.getElementById('btn-validate')?.addEventListener('click', () => this.validate());

    // Clear
    document.getElementById('btn-clear')?.addEventListener('click', () => {
      if (confirm('Clear all? This cannot be undone.')) {
        this.clear();
      }
    });

    // Export
    document.getElementById('btn-export')?.addEventListener('click', () => this.exportMap());

    // Import
    document.getElementById('btn-import')?.addEventListener('click', () => {
      document.getElementById('file-input')?.click();
    });

    document.getElementById('file-input')?.addEventListener('change', (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) this.importMap(file);
    });

    // Load from localStorage
    document.getElementById('btn-load-saved')?.addEventListener('click', () => this.loadFromLocalStorage());

    // Resize
    document.getElementById('btn-resize')?.addEventListener('click', () => this.resizeGrid());
    
    // Defenders editor
    document.getElementById('btn-defenders')?.addEventListener('click', () => this.openDefendersEditor());
    document.getElementById('btn-close-defenders-editor')?.addEventListener('click', () => this.closeDefendersEditor());
    document.getElementById('btn-add-defender')?.addEventListener('click', () => this.addDefender());
    
    // Wave editor
    document.getElementById('btn-waves')?.addEventListener('click', () => this.openWaveEditor());
    document.getElementById('btn-close-wave-editor')?.addEventListener('click', () => this.closeWaveEditor());
    document.getElementById('btn-add-wave')?.addEventListener('click', () => this.addWave());
  }

  private setTool(tool: EditorTool): void {
    this.currentTool = tool;
    
    // Update button styles
    document.querySelectorAll('.tool-btn').forEach(btn => {
      if ((btn as HTMLElement).dataset.tool === tool) {
        (btn as HTMLElement).style.background = '#2196f3';
      } else {
        (btn as HTMLElement).style.background = '#333';
      }
    });

    // Show/hide terrain options
    const terrainOptions = document.getElementById('terrain-options');
    if (terrainOptions) {
      terrainOptions.style.display = tool === 'terrain' ? 'block' : 'none';
    }

    this.setStatus(`Tool: ${tool}`);
  }

  private validate(): void {
    if (!this.grid) return;

    const errors: string[] = [];

    // Check spawns
    if (this.spawnPoints.length === 0) {
      errors.push('No spawn points');
    }

    // Check goals
    if (this.goalPoints.length === 0) {
      errors.push('No goal points');
    }

    // Check reachability
    if (this.spawnPoints.length > 0 && this.goalPoints.length > 0) {
      const graphBuilder = new GraphBuilder(this.grid);
      const graph = graphBuilder.buildGraph();
      const flowField = new FlowField(this.grid, graph);
      flowField.compute(this.goalPoints);

      let unreachable = 0;
      for (const spawn of this.spawnPoints) {
        if (!flowField.isReachable(spawn)) {
          unreachable++;
        }
      }

      if (unreachable > 0) {
        errors.push(`${unreachable} spawn(s) cannot reach goals`);
      }
    }

    if (errors.length === 0) {
      alert('✅ Map is valid!\n\nAll spawns can reach goals.');
      this.setStatus('✅ Map valid');
    } else {
      alert('❌ Map validation failed:\n\n' + errors.join('\n'));
      this.setStatus('❌ Validation failed');
    }
  }

  private clear(): void {
    this.spawnPoints = [];
    this.goalPoints = [];
    this.structures.clear();
    
    if (this.grid) {
      const tiles = this.grid.getAllTiles();
      for (const tile of tiles) {
        tile.terrain = 'ground';
        tile.passable = true;
        tile.structureId = null;
      }
    }

    this.updateStats();
    this.renderGrid();
    this.setStatus('Cleared all');
  }

  private resizeGrid(): void {
    const input = document.getElementById('input-radius') as HTMLInputElement;
    const newRadius = parseInt(input.value, 10);

    if (newRadius >= 5 && newRadius <= 20) {
      this.gridRadius = newRadius;
      this.grid = new HexGrid({ radius: this.gridRadius });
      this.spawnPoints = [];
      this.goalPoints = [];
      this.structures.clear();
      this.renderGrid();
      this.setStatus(`Resized to radius ${newRadius}`);
    }
  }

  private async exportMap(): Promise<void> {
    if (!this.grid) return;

    const mapData = {
      grid: { radius: this.gridRadius },
      spawnPoints: this.spawnPoints,
      goalPoints: this.goalPoints,
      structures: Array.from(this.structures.entries()).map(([id, data]) => ({
        id,
        ref: data.type,
        cells: data.cells,
      })),
      tiles: this.grid.getAllTiles()
        .filter(t => t.terrain !== 'ground' || !t.passable || t.structureId)
        .map(t => t.toJSON()),
      playerUnits: this.defenders.map(d => ({
        ref: d.unitRef,
        count: d.count,
        structureId: d.structureId
      })),
      waves: this.waves,
    };

    const json = JSON.stringify(mapData, null, 2);
    
    // Save to localStorage
    localStorage.setItem('hexTD_mapEditor', json);
    
    // Try to use File System Access API (Chrome/Edge only)
    try {
      if ('showSaveFilePicker' in window) {
        const handle = await (window as any).showSaveFilePicker({
          suggestedName: 'map.json',
          types: [{
            description: 'JSON Files',
            accept: { 'application/json': ['.json'] },
          }],
        });
        
        const writable = await handle.createWritable();
        await writable.write(json);
        await writable.close();
        
        this.setStatus('✅ Map saved to file');
      } else {
        // Fallback: copy to clipboard
        await navigator.clipboard.writeText(json);
        this.setStatus('✅ Map copied to clipboard! Paste into public/data/map.json');
        alert('✅ Map JSON copied to clipboard!\n\nPaste it into:\npublic/data/map.json');
      }
    } catch (err) {
      // User cancelled or clipboard failed - download as fallback
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      const a = document.createElement('a');
      a.href = url;
      a.download = `map.json`;
      a.click();
      
      URL.revokeObjectURL(url);
      this.setStatus('✅ Map downloaded (paste into public/data/map.json)');
    }
  }

  private async importMap(file: File): Promise<void> {
    try {
      const text = await file.text();
      const data = JSON.parse(text);

      this.gridRadius = data.grid?.radius || 12;
      this.grid = new HexGrid({ radius: this.gridRadius });

      if (data.tiles) {
        for (const tileData of data.tiles) {
          this.grid.setTile(tileData.pos, tileData);
        }
      }

      this.spawnPoints = data.spawnPoints || [];
      this.goalPoints = data.goalPoints || [];
      this.waves = data.waves || [];
      this.defenders = (data.playerUnits || []).map((u: any) => ({
        unitRef: u.ref,
        count: u.count,
        structureId: u.structureId
      }));

      this.structures.clear();
      if (data.structures) {
        for (const struct of data.structures) {
          this.structures.set(struct.id, {
            cells: struct.cells,
            type: struct.ref,
          });
        }
      }

      this.updateStats();
      this.renderGrid();
      this.setStatus('✅ Map imported');
    } catch (error) {
      alert('Failed to import map: ' + (error as Error).message);
      this.setStatus('❌ Import failed');
    }
  }

  private loadFromLocalStorage(): void {
    const saved = localStorage.getItem('hexTD_mapEditor');
    if (!saved) {
      alert('No saved map found in localStorage');
      this.setStatus('❌ No saved map found');
      return;
    }

    try {
      const data = JSON.parse(saved);

      this.gridRadius = data.grid?.radius || 12;
      this.grid = new HexGrid({ radius: this.gridRadius });

      if (data.tiles) {
        for (const tileData of data.tiles) {
          this.grid.setTile(tileData.pos, tileData);
        }
      }

      this.spawnPoints = data.spawnPoints || [];
      this.goalPoints = data.goalPoints || [];
      this.waves = data.waves || [];
      this.defenders = (data.playerUnits || []).map((u: any) => ({
        unitRef: u.ref,
        count: u.count,
        structureId: u.structureId
      }));

      this.structures.clear();
      if (data.structures) {
        for (const struct of data.structures) {
          this.structures.set(struct.id, {
            cells: struct.cells,
            type: struct.ref,
          });
        }
      }

      this.updateStats();
      this.renderGrid();
      this.setStatus('✅ Loaded from localStorage');
    } catch (error) {
      alert('Failed to load saved map: ' + (error as Error).message);
      this.setStatus('❌ Load failed');
    }
  }

  private updateStats(): void {
    document.getElementById('spawn-count')!.textContent = this.spawnPoints.length.toString();
    document.getElementById('goal-count')!.textContent = this.goalPoints.length.toString();
    document.getElementById('structure-count')!.textContent = this.structures.size.toString();
    document.getElementById('defender-count')!.textContent = this.defenders.length.toString();
    document.getElementById('wave-count')!.textContent = this.waves.length.toString();
  }

  private setStatus(text: string): void {
    const statusText = document.getElementById('status-text');
    if (statusText) {
      statusText.textContent = text;
    }
  }

  // ==================== DEFENDERS EDITOR ====================
  
  private openDefendersEditor(): void {
    if (this.structures.size === 0) {
      alert('⚠️ No fortresses placed yet!\n\nPlace at least one fortress before configuring defenders.');
      return;
    }
    
    const modal = document.getElementById('defenders-editor-modal');
    if (modal) {
      modal.style.display = 'flex';
      this.renderDefendersList();
    }
  }

  private closeDefendersEditor(): void {
    const modal = document.getElementById('defenders-editor-modal');
    if (modal) modal.style.display = 'none';
    this.updateStats();
  }

  private addDefender(): void {
    if (this.structures.size === 0) {
      alert('No fortresses available. Place a fortress first.');
      return;
    }
    
    // Get first structure ID
    const firstStructureId = Array.from(this.structures.keys())[0];
    
    const newDefender: DefenderGroup = {
      unitRef: 'cavalry_knight',
      count: 3,
      structureId: firstStructureId
    };
    this.defenders.push(newDefender);
    this.renderDefendersList();
  }

  private removeDefender(index: number): void {
    if (confirm(`Delete defender group ${index + 1}?`)) {
      this.defenders.splice(index, 1);
      this.renderDefendersList();
    }
  }

  private renderDefendersList(): void {
    const container = document.getElementById('defenders-list');
    if (!container) return;

    if (this.defenders.length === 0) {
      container.innerHTML = `
        <div style="padding: 20px; text-align: center; color: #999; background: rgba(255,255,255,0.05); border-radius: 4px;">
          No defenders configured. Click "Add Defender Group" to start.<br>
          <small style="color: #666;">Defenders will spawn at fortresses to protect against enemies.</small>
        </div>
      `;
      return;
    }

    const structureOptions = Array.from(this.structures.entries())
      .map(([id, data]) => {
        const centerHex = data.cells[0];
        return `<option value="${id}">Fortress ${id} (${centerHex.q}, ${centerHex.r})</option>`;
      })
      .join('');

    container.innerHTML = this.defenders.map((defender, defIdx) => `
      <div style="margin-bottom: 15px; padding: 15px; background: rgba(255,255,255,0.08); border-radius: 4px; border-left: 3px solid #ff5722;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
          <h4 style="margin: 0; color: #ff5722;">Defender Group ${defIdx + 1}</h4>
          <button onclick="window.editorRemoveDefender(${defIdx})" style="padding: 5px 12px; background: #f44336; color: white; border: none; border-radius: 3px; cursor: pointer; font-size: 12px;">Delete</button>
        </div>
        
        <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px;">
          <div>
            <label style="display: block; margin-bottom: 5px; color: #aaa; font-size: 12px;">Unit Type:</label>
            <select onchange="window.editorUpdateDefenderUnit(${defIdx}, this.value)"
              style="width: 100%; padding: 6px; background: #222; color: white; border: 1px solid #666; border-radius: 3px; font-size: 13px;">
              <option value="cavalry_knight" ${defender.unitRef === 'cavalry_knight' ? 'selected' : ''}>🐴 Cavalry Knight</option>
              <option value="cavalry_lancer" ${defender.unitRef === 'cavalry_lancer' ? 'selected' : ''}>🗡️ Cavalry Lancer</option>
              <option value="cavalry_archer" ${defender.unitRef === 'cavalry_archer' ? 'selected' : ''}>🏹 Cavalry Archer</option>
            </select>
          </div>
          
          <div>
            <label style="display: block; margin-bottom: 5px; color: #aaa; font-size: 12px;">Count:</label>
            <input type="number" value="${defender.count}" min="1" max="20"
              onchange="window.editorUpdateDefenderCount(${defIdx}, this.value)"
              style="width: 100%; padding: 6px; background: #222; color: white; border: 1px solid #666; border-radius: 3px; font-size: 13px;">
          </div>
          
          <div>
            <label style="display: block; margin-bottom: 5px; color: #aaa; font-size: 12px;">Fortress:</label>
            <select onchange="window.editorUpdateDefenderStructure(${defIdx}, this.value)"
              style="width: 100%; padding: 6px; background: #222; color: white; border: 1px solid #666; border-radius: 3px; font-size: 13px;">
              ${structureOptions}
            </select>
          </div>
        </div>
      </div>
    `).join('');

    // Attach global callbacks
    (window as any).editorRemoveDefender = (idx: number) => this.removeDefender(idx);
    (window as any).editorUpdateDefenderUnit = (idx: number, value: string) => {
      this.defenders[idx].unitRef = value;
    };
    (window as any).editorUpdateDefenderCount = (idx: number, value: string) => {
      this.defenders[idx].count = parseInt(value, 10);
    };
    (window as any).editorUpdateDefenderStructure = (idx: number, value: string) => {
      this.defenders[idx].structureId = value;
    };
  }

  // ==================== WAVE EDITOR ====================
  
  private openWaveEditor(): void {
    const modal = document.getElementById('wave-editor-modal');
    if (modal) {
      modal.style.display = 'flex';
      this.renderWavesList();
    }
  }

  private closeWaveEditor(): void {
    const modal = document.getElementById('wave-editor-modal');
    if (modal) modal.style.display = 'none';
    this.updateStats();
  }

  private addWave(): void {
    const newWave: WaveConfig = {
      delay: this.waves.length === 0 ? 5 : 10,
      groups: []
    };
    this.waves.push(newWave);
    this.renderWavesList();
  }

  private removeWave(index: number): void {
    if (confirm(`Delete wave ${index + 1}?`)) {
      this.waves.splice(index, 1);
      this.renderWavesList();
    }
  }

  private addEnemyGroup(waveIndex: number): void {
    this.waves[waveIndex].groups.push({
      unitRef: 'wolf_runner',
      count: 5,
      spawnIndex: 0,
      interval: 0.5
    });
    this.renderWavesList();
  }

  private removeEnemyGroup(waveIndex: number, groupIndex: number): void {
    this.waves[waveIndex].groups.splice(groupIndex, 1);
    this.renderWavesList();
  }

  private renderWavesList(): void {
    const container = document.getElementById('waves-list');
    if (!container) return;

    if (this.waves.length === 0) {
      container.innerHTML = `
        <div style="padding: 20px; text-align: center; color: #999; background: rgba(255,255,255,0.05); border-radius: 4px;">
          No waves configured. Click "Add Wave" to start.
        </div>
      `;
      return;
    }

    container.innerHTML = this.waves.map((wave, waveIdx) => `
      <div style="margin-bottom: 20px; padding: 15px; background: rgba(255,255,255,0.08); border-radius: 4px; border-left: 3px solid #4fc3f7;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
          <h3 style="margin: 0; color: #4fc3f7;">Wave ${waveIdx + 1}</h3>
          <button onclick="window.editorRemoveWave(${waveIdx})" style="padding: 5px 12px; background: #f44336; color: white; border: none; border-radius: 3px; cursor: pointer; font-size: 12px;">Delete Wave</button>
        </div>
        
        <div style="margin-bottom: 15px; display: flex; align-items: center; gap: 10px;">
          <label style="font-size: 13px;"><strong>Delay (seconds):</strong></label>
          <input type="number" value="${wave.delay}" min="0" step="1" 
            onchange="window.editorUpdateWaveDelay(${waveIdx}, this.value)"
            style="padding: 5px 10px; background: #333; color: white; border: 1px solid #666; border-radius: 3px; width: 80px;">
        </div>
        
        <div style="margin-bottom: 10px; padding-left: 10px;">
          <strong style="font-size: 13px; color: #4fc3f7;">Enemy Groups:</strong>
          ${wave.groups.length === 0 ? '<p style="color: #999; font-size: 12px; margin: 5px 0;">No enemies. Click "Add Enemy Group".</p>' : ''}
          ${wave.groups.map((group, groupIdx) => `
            <div style="margin-top: 10px; padding: 10px; background: rgba(0,0,0,0.3); border-radius: 4px; font-size: 12px;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                <strong style="color: #fff;">Group ${groupIdx + 1}</strong>
                <button onclick="window.editorRemoveGroup(${waveIdx}, ${groupIdx})" style="padding: 3px 8px; background: #f44336; color: white; border: none; border-radius: 2px; cursor: pointer; font-size: 11px;">Remove</button>
              </div>
              
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                <div>
                  <label style="display: block; margin-bottom: 3px; color: #aaa;">Enemy Type:</label>
                  <select onchange="window.editorUpdateGroupUnit(${waveIdx}, ${groupIdx}, this.value)"
                    style="width: 100%; padding: 5px; background: #222; color: white; border: 1px solid #666; border-radius: 3px;">
                    <option value="wolf_runner" ${group.unitRef === 'wolf_runner' ? 'selected' : ''}>🐺 Wolf Runner</option>
                    <option value="boss_shielded" ${group.unitRef === 'boss_shielded' ? 'selected' : ''}>👾 Boss Shielded</option>
                  </select>
                </div>
                
                <div>
                  <label style="display: block; margin-bottom: 3px; color: #aaa;">Count:</label>
                  <input type="number" value="${group.count}" min="1" max="100"
                    onchange="window.editorUpdateGroupCount(${waveIdx}, ${groupIdx}, this.value)"
                    style="width: 100%; padding: 5px; background: #222; color: white; border: 1px solid #666; border-radius: 3px;">
                </div>
                
                <div>
                  <label style="display: block; margin-bottom: 3px; color: #aaa;">Spawn Point:</label>
                  <select onchange="window.editorUpdateGroupSpawn(${waveIdx}, ${groupIdx}, this.value)"
                    style="width: 100%; padding: 5px; background: #222; color: white; border: 1px solid #666; border-radius: 3px;">
                    ${this.spawnPoints.map((sp, spIdx) => `
                      <option value="${spIdx}" ${group.spawnIndex === spIdx ? 'selected' : ''}>Spawn ${spIdx + 1} (${sp.q}, ${sp.r})</option>
                    `).join('')}
                  </select>
                </div>
                
                <div>
                  <label style="display: block; margin-bottom: 3px; color: #aaa;">Interval (sec):</label>
                  <input type="number" value="${group.interval}" min="0.1" max="10" step="0.1"
                    onchange="window.editorUpdateGroupInterval(${waveIdx}, ${groupIdx}, this.value)"
                    style="width: 100%; padding: 5px; background: #222; color: white; border: 1px solid #666; border-radius: 3px;">
                </div>
              </div>
            </div>
          `).join('')}
        </div>
        
        <button onclick="window.editorAddGroup(${waveIdx})" style="padding: 6px 12px; background: #4caf50; color: white; border: none; border-radius: 3px; cursor: pointer; font-size: 12px; margin-top: 10px;">+ Add Enemy Group</button>
      </div>
    `).join('');

    // Attach global callbacks
    (window as any).editorRemoveWave = (idx: number) => this.removeWave(idx);
    (window as any).editorAddGroup = (waveIdx: number) => this.addEnemyGroup(waveIdx);
    (window as any).editorRemoveGroup = (waveIdx: number, groupIdx: number) => this.removeEnemyGroup(waveIdx, groupIdx);
    (window as any).editorUpdateWaveDelay = (waveIdx: number, value: string) => {
      this.waves[waveIdx].delay = parseFloat(value);
    };
    (window as any).editorUpdateGroupUnit = (waveIdx: number, groupIdx: number, value: string) => {
      this.waves[waveIdx].groups[groupIdx].unitRef = value;
    };
    (window as any).editorUpdateGroupCount = (waveIdx: number, groupIdx: number, value: string) => {
      this.waves[waveIdx].groups[groupIdx].count = parseInt(value, 10);
    };
    (window as any).editorUpdateGroupSpawn = (waveIdx: number, groupIdx: number, value: string) => {
      this.waves[waveIdx].groups[groupIdx].spawnIndex = parseInt(value, 10);
    };
    (window as any).editorUpdateGroupInterval = (waveIdx: number, groupIdx: number, value: string) => {
      this.waves[waveIdx].groups[groupIdx].interval = parseFloat(value);
    };
  }

  // ==================== ZOOM ====================
  
  private setupZoom(): void {
    const canvas = this.app?.view as HTMLCanvasElement;
    if (!canvas) return;

    canvas.addEventListener('wheel', (event: WheelEvent) => {
      event.preventDefault();

      const zoomDelta = event.deltaY > 0 ? 0.9 : 1.1;
      const newZoom = this.zoomLevel * zoomDelta;

      // Clamp zoom
      if (newZoom < 0.5 || newZoom > 2) return;

      // Get mouse position in canvas
      const rect = canvas.getBoundingClientRect();
      const mouseX = event.clientX - rect.left;
      const mouseY = event.clientY - rect.top;

      // Calculate world position before zoom
      const worldXBefore = (mouseX - this.app!.stage.position.x) / this.zoomLevel;
      const worldYBefore = (mouseY - this.app!.stage.position.y) / this.zoomLevel;

      // Apply zoom
      this.zoomLevel = newZoom;
      this.app!.stage.scale.set(this.zoomLevel, this.zoomLevel);

      // Calculate world position after zoom
      const worldXAfter = (mouseX - this.app!.stage.position.x) / this.zoomLevel;
      const worldYAfter = (mouseY - this.app!.stage.position.y) / this.zoomLevel;

      // Adjust position to keep mouse over same point
      this.app!.stage.position.x += (worldXAfter - worldXBefore) * this.zoomLevel;
      this.app!.stage.position.y += (worldYAfter - worldYBefore) * this.zoomLevel;

      // Update zoom display
      const zoomText = document.getElementById('zoom-level');
      if (zoomText) {
        zoomText.textContent = `Zoom: ${Math.round(this.zoomLevel * 100)}%`;
      }
    });
  }

  destroy(): void {
    console.log('🛑 Editor Scene - Destroying...');
    
    if (this.app) {
      this.app.destroy(true);
    }

    document.body.innerHTML = '';
  }

  update(_deltaTime: number): void {
    // Editor is static, no updates needed
  }
}

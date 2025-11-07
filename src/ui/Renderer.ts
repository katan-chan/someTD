// Renderer - Hex grid and unit rendering with PixiJS

import * as PIXI from 'pixi.js';
import { HexGrid } from '../grid/HexGrid';
import { Entity } from '../ecs/Entity';
import { TransformComponent, FactionComponent } from '../ecs/components/Component';

export class Renderer {
  private app: PIXI.Application;
  private grid: HexGrid;
  private hexSize: number = 30;
  private gridContainer: PIXI.Container;
  private unitsContainer: PIXI.Container;
  private isDragging: boolean = false;
  private dragStart: { x: number; y: number } = { x: 0, y: 0 };

  constructor(grid: HexGrid) {
    this.grid = grid;
    
    this.app = new PIXI.Application({
      width: 1200,
      height: 800,
      backgroundColor: 0x0f0f1e,
      antialias: true,
    });
    this.gridContainer = new PIXI.Container();
    this.unitsContainer = new PIXI.Container();
  }

  /**
   * Get the PIXI application instance (for deployment phase overlay)
   */
  getApp(): PIXI.Application {
    return this.app;
  }

  /**
   * Hide/show the main grid (for deployment phase overlay)
   */
  setGridVisible(visible: boolean): void {
    this.gridContainer.visible = visible;
  }

  async init(container: HTMLElement): Promise<void> {
    container.appendChild(this.app.view as HTMLCanvasElement);
    
    // Disable right-click context menu on canvas
    (this.app.view as HTMLCanvasElement).addEventListener('contextmenu', (e) => {
      e.preventDefault();
    });
    
    // Add containers at origin (0,0) - stage position will handle centering
    this.app.stage.addChild(this.gridContainer);
    this.app.stage.addChild(this.unitsContainer);

    // Center view - stage pivot should be at (0,0) for proper zoom
    this.app.stage.pivot.set(0, 0);
    this.app.stage.position.set(this.app.screen.width / 2, this.app.screen.height / 2);

    this.setupCameraDrag();
    this.renderGrid();
  }

  private setupCameraDrag(): void {
    // Don't set hitArea - let children handle their own events
    // this.app.stage.hitArea = this.app.screen; // REMOVED - blocks child events
    this.app.stage.eventMode = 'static';

    this.app.stage.on('pointerdown', (event: any) => {
      // Only drag with RIGHT mouse button (button 2)
      if (event.button === 2) {
        this.isDragging = true;
        this.dragStart = { x: event.global.x, y: event.global.y };
      }
    });

    this.app.stage.on('pointermove', (event: any) => {
      if (this.isDragging) {
        const dx = event.global.x - this.dragStart.x;
        const dy = event.global.y - this.dragStart.y;
        
        this.app.stage.position.x += dx;
        this.app.stage.position.y += dy;
        
        this.dragStart = { x: event.global.x, y: event.global.y };
      }
    });

    this.app.stage.on('pointerup', () => {
      this.isDragging = false;
    });

    this.app.stage.on('pointerupoutside', () => {
      this.isDragging = false;
    });

    // Mouse wheel zoom - zoom toward mouse position
    (this.app.view as HTMLCanvasElement).addEventListener('wheel', (event: WheelEvent) => {
      event.preventDefault();
      
      const zoomFactor = event.deltaY > 0 ? 0.9 : 1.1;
      const newScale = this.app.stage.scale.x * zoomFactor;
      
      // Limit zoom range: 0.3x to 2.5x
      if (newScale >= 0.3 && newScale <= 2.5) {
        // Get mouse position relative to stage
        const mouseX = event.clientX;
        const mouseY = event.clientY;
        
        // Convert mouse position to world coordinates before zoom
        const worldPosBeforeZoom = {
          x: (mouseX - this.app.stage.position.x) / this.app.stage.scale.x,
          y: (mouseY - this.app.stage.position.y) / this.app.stage.scale.y
        };
        
        // Apply zoom
        this.app.stage.scale.x = newScale;
        this.app.stage.scale.y = newScale;
        
        // Convert mouse position to world coordinates after zoom
        const worldPosAfterZoom = {
          x: (mouseX - this.app.stage.position.x) / this.app.stage.scale.x,
          y: (mouseY - this.app.stage.position.y) / this.app.stage.scale.y
        };
        
        // Adjust stage position to keep mouse point fixed
        this.app.stage.position.x += (worldPosAfterZoom.x - worldPosBeforeZoom.x) * this.app.stage.scale.x;
        this.app.stage.position.y += (worldPosAfterZoom.y - worldPosBeforeZoom.y) * this.app.stage.scale.y;
      }
    });
  }

  /**
   * PUBLIC: Render the hex grid with terrain colors
   * Can be called after structures are applied to update colors
   */
  renderGrid(): void {
    this.gridContainer.removeChildren();

    const tiles = this.grid.getAllTiles();
    let fortressCount = 0;
    let fortressPassable = 0;
    let fortressNonPassable = 0;
    
    console.log(`🔍 Checking ${tiles.length} tiles for structures...`);
    let structuredTiles = 0;
    
    for (const tile of tiles) {
      if (tile.structureId) {
        structuredTiles++;
        console.log(`   Found structure tile at (${tile.pos.q},${tile.pos.r}): structureId="${tile.structureId}", passable=${tile.passable}, terrain="${tile.terrain}"`);
      }
      
      const { x, y } = this.hexToPixel(tile.pos);
      const hex = this.drawHexagon(x, y, this.hexSize);
      
      // Color based on terrain and structure
      // IMPORTANT: Check structureId FIRST, before terrain!
      let color = 0x2a2a4a; // Default ground
      
      if (tile.structureId) {
        // Structure cells - check if fortress or wall
        fortressCount++;
        if (tile.passable) {
          color = 0xf44336; // Red for fortress center (passable part)
          fortressPassable++;
        } else {
          color = 0x555555; // Gray for fortress walls (non-passable)
          fortressNonPassable++;
        }
      } else if (tile.terrain === 'wall') {
        color = 0x555555; // Dark gray wall
      } else if (tile.terrain === 'water') {
        color = 0x1e90ff; // Blue water
      } else if (!tile.passable) {
        color = 0x1a1a2a; // Very dark for impassable
      }

      hex.tint = color;
      this.gridContainer.addChild(hex);
    }
    
    console.log(`🔍 Found ${structuredTiles} tiles with structureId`);
    console.log(`🏰 Fortress rendering: ${fortressCount} total (${fortressPassable} red passable, ${fortressNonPassable} gray walls)`);
  }

  /**
   * Render spawn and goal points on the grid
   */
  renderMapPoints(spawnPoints: Array<{q: number, r: number}>, goalPoints: Array<{q: number, r: number}>): void {
    // Draw spawn points (red circles with 📍)
    for (const spawn of spawnPoints) {
      const { x, y } = this.hexToPixel(spawn);
      
      const circle = new PIXI.Graphics();
      circle.beginFill(0xff5252, 0.6);
      circle.drawCircle(0, 0, this.hexSize * 0.6);
      circle.endFill();
      circle.position.set(x, y);
      
      this.gridContainer.addChild(circle);
      
      // Add text label
      const text = new PIXI.Text('📍', {
        fontSize: 20,
        fill: 0xffffff,
      });
      text.anchor.set(0.5);
      text.position.set(x, y);
      this.gridContainer.addChild(text);
    }

    // Draw goal points (green circles with 🎯)
    for (const goal of goalPoints) {
      const { x, y } = this.hexToPixel(goal);
      
      const circle = new PIXI.Graphics();
      circle.beginFill(0x4caf50, 0.6);
      circle.drawCircle(0, 0, this.hexSize * 0.6);
      circle.endFill();
      circle.position.set(x, y);
      
      this.gridContainer.addChild(circle);
      
      // Add text label
      const text = new PIXI.Text('🎯', {
        fontSize: 20,
        fill: 0xffffff,
      });
      text.anchor.set(0.5);
      text.position.set(x, y);
      this.gridContainer.addChild(text);
    }
  }

  private drawHexagon(x: number, y: number, size: number): PIXI.Graphics {
    const hex = new PIXI.Graphics();
    hex.lineStyle(1, 0x666666, 0.5);
    hex.beginFill(0xffffff);

    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI / 3) * i;
      const hx = x + size * Math.cos(angle);
      const hy = y + size * Math.sin(angle);
      if (i === 0) {
        hex.moveTo(hx, hy);
      } else {
        hex.lineTo(hx, hy);
      }
    }
    hex.closePath();
    hex.endFill();

    return hex;
  }

  renderUnits(entities: Entity[]): void {
    this.unitsContainer.removeChildren();

    for (const entity of entities) {
      const transform = entity.getComponent<TransformComponent>('transform');
      const faction = entity.getComponent<FactionComponent>('faction');
      
      if (transform) {
        const { x, y } = this.hexToPixel(transform.pos);
        const unit = new PIXI.Graphics();
        
        // Color by faction
        let color = 0xffffff;
        if (faction) {
          if (faction.faction === 'player') color = 0x4caf50;
          if (faction.faction === 'enemy') color = 0xf44336;
        }

        unit.beginFill(color);
        unit.drawCircle(0, 0, 10);
        unit.endFill();
        unit.position.set(x, y);

        this.unitsContainer.addChild(unit);
      }
    }
  }

  private hexToPixel(hex: { q: number; r: number }): { x: number; y: number } {
    const x = this.hexSize * (3 / 2) * hex.q;
    const y = this.hexSize * Math.sqrt(3) * (hex.r + hex.q / 2);
    return { x, y };
  }

  resize(width: number, height: number): void {
    this.app.renderer.resize(width, height);
    this.app.stage.position.set(width / 2, height / 2);
  }

  destroy(): void {
    this.app.destroy(true);
  }
}

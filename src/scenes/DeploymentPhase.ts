// Deployment Phase - REFACTORED VERSION
// Main orchestrator that delegates to specialized modules

import * as PIXI from 'pixi.js';
import { HexGrid } from '../grid/HexGrid';
import { HexCoord } from '../core/Types';
import { DefenderType } from './deployment/DeploymentTypes';
import { UnitCategorizer } from './deployment/UnitCategorizer';
import { ZoneCalculator } from './deployment/ZoneCalculator';
import { UIRenderer } from './deployment/UIRenderer';

export class DeploymentPhase {
  private app: PIXI.Application;
  private grid: HexGrid;
  private hexSize: number = 30;
  
  // Data
  private defenderTypes: DefenderType[] = [];
  private selectedType: DefenderType | null = null;
  
  // Zones
  private zoneCalculator: ZoneCalculator;
  
  // Callbacks
  private onComplete?: (placements: Array<{ unitRef: string; pos: HexCoord }>) => void;
  private onCancel?: () => void;
  
  // Rendering
  private highlightContainer: PIXI.Container;

  constructor(
    app: PIXI.Application,
    grid: HexGrid,
    defenders: Array<{ unitRef: string; count: number; name: string }>,
    deploymentZone: HexCoord[],
    fortressCells: HexCoord[]
  ) {
    this.app = app;
    this.grid = grid;
    this.highlightContainer = new PIXI.Container();
    
    // Initialize zone calculator
    this.zoneCalculator = new ZoneCalculator(grid, fortressCells, deploymentZone);

    // Group defenders by unitRef and categorize
    this.initializeDefenderTypes(defenders);
  }

  private initializeDefenderTypes(defenders: Array<{ unitRef: string; count: number; name: string }>): void {
    const grouped = new Map<string, { unitRef: string; name: string; count: number }>();
    
    for (const def of defenders) {
      const existing = grouped.get(def.unitRef);
      if (existing) {
        existing.count += def.count;
      } else {
        grouped.set(def.unitRef, { unitRef: def.unitRef, name: def.name, count: def.count });
      }
    }

    let id = 0;
    for (const [_, def] of grouped) {
      const category = UnitCategorizer.categorize(def.unitRef);
      const icon = UnitCategorizer.getIcon(category);
      
      this.defenderTypes.push({
        id: `type_${id++}`,
        unitRef: def.unitRef,
        name: def.name,
        total: def.count,
        placed: 0,
        placements: [],
        icon: icon,
        category: category
      });

      console.log(`✅ Created type: ${def.unitRef} → ${category} ${icon}`);
    }

    console.log(`\n📊 Deployment Summary:`);
    console.table(this.defenderTypes.map(t => ({
      UnitRef: t.unitRef,
      Category: t.category,
      Icon: t.icon,
      Total: t.total
    })));
    console.log(`✅ Total defender types: ${this.defenderTypes.length}\n`);
  }

  async init(
    onComplete: (placements: Array<{ unitRef: string; pos: HexCoord }>) => void,
    onCancel?: () => void
  ): Promise<void> {
    this.onComplete = onComplete;
    this.onCancel = onCancel;

    this.app.stage.addChild(this.highlightContainer);
    this.renderDeploymentZone();
    this.renderUI();

    console.log('✅ Deployment ready!');
  }

  private renderDeploymentZone(): void {
    this.highlightContainer.removeChildren();

    // Get all occupied cells
    const occupiedCells = new Set<string>();
    for (const type of this.defenderTypes) {
      for (const pos of type.placements) {
        occupiedCells.add(`${pos.q},${pos.r}`);
      }
    }

    // ONLY show cells if a type is selected
    if (this.selectedType) {
      const cellsToShow = this.zoneCalculator.getZoneForCategory(this.selectedType.category);
      console.log(`🎯 Showing ${cellsToShow.length} cells for ${this.selectedType.name} (${this.selectedType.category})`);

      // Create a set of fortress cells for quick lookup
      const fortressCells = this.zoneCalculator.getFortressCells();
      const fortressCellSet = new Set(
        fortressCells.map(c => `${c.q},${c.r}`)
      );
      console.log(`🏰 Fortress cells: ${fortressCells.length}, allowing non-passable fortress cells`);

      let drawnCount = 0;
      let skippedOccupied = 0;
      let skippedNotPassable = 0;

      // Draw available cells
      for (const cell of cellsToShow) {
        const cellKey = `${cell.q},${cell.r}`;
        const isFortress = fortressCellSet.has(cellKey);
        
        // Skip if already occupied
        if (occupiedCells.has(cellKey)) {
          skippedOccupied++;
          continue;
        }
        
        // For fortress cells, allow even if not passable (archers can deploy on walls)
        // For other cells, must be passable
        if (!isFortress) {
          const tile = this.grid.getTile(cell);
          if (!tile || !tile.passable) {
            skippedNotPassable++;
            continue;
          }
        }

        this.createDeploymentHex(cell);
        drawnCount++;
      }

      console.log(`📊 Drew ${drawnCount} hexes (skipped: ${skippedOccupied} occupied, ${skippedNotPassable} not passable)`);
    }

    // Draw placed units
    this.renderPlacedUnits();
  }

  private createDeploymentHex(cell: HexCoord): void {
    const { x, y } = this.hexToPixel(cell);
    const hex = new PIXI.Graphics();
    
    // Initial style
    this.drawHexShape(hex, x, y, 0x8bc34a, 0.2, 2, 0.8);

    // Make clickable
    hex.eventMode = 'static';
    hex.cursor = 'pointer';
    hex.on('pointerdown', (event: any) => {
      event.stopPropagation();
      this.handleCellClick(cell);
    });

    // Hover effects
    hex.on('pointerover', () => {
      if (!this.selectedType || this.selectedType.placed >= this.selectedType.total) return;
      hex.clear();
      this.drawHexShape(hex, x, y, 0xffeb3b, 0.3, 3, 1);
    });

    hex.on('pointerout', () => {
      hex.clear();
      this.drawHexShape(hex, x, y, 0x8bc34a, 0.2, 2, 0.8);
    });

    this.highlightContainer.addChild(hex);
  }

  private drawHexShape(
    graphics: PIXI.Graphics, 
    x: number, 
    y: number, 
    color: number, 
    fillAlpha: number,
    lineWidth: number,
    lineAlpha: number
  ): void {
    graphics.lineStyle(lineWidth, color, lineAlpha);
    graphics.beginFill(color, fillAlpha);

    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI / 3) * i;
      const px = x + this.hexSize * Math.cos(angle);
      const py = y + this.hexSize * Math.sin(angle);
      if (i === 0) graphics.moveTo(px, py);
      else graphics.lineTo(px, py);
    }
    
    graphics.closePath();
    graphics.endFill();
  }

  private renderPlacedUnits(): void {
    for (const type of this.defenderTypes) {
      for (const pos of type.placements) {
        const { x, y } = this.hexToPixel(pos);

        // Circle background
        const circle = new PIXI.Graphics();
        circle.lineStyle(3, 0x4caf50, 1);
        circle.beginFill(0x4caf50, 0.4);
        circle.drawCircle(x, y, this.hexSize * 0.6);
        circle.endFill();

        // Make clickable to remove
        circle.eventMode = 'static';
        circle.cursor = 'pointer';
        circle.on('pointerdown', (event: any) => {
          event.stopPropagation();
          this.removeUnit(type, pos);
        });

        // Hover effect - highlight in red
        circle.on('pointerover', () => {
          circle.clear();
          circle.lineStyle(3, 0xf44336, 1);
          circle.beginFill(0xf44336, 0.4);
          circle.drawCircle(x, y, this.hexSize * 0.6);
          circle.endFill();
        });

        circle.on('pointerout', () => {
          circle.clear();
          circle.lineStyle(3, 0x4caf50, 1);
          circle.beginFill(0x4caf50, 0.4);
          circle.drawCircle(x, y, this.hexSize * 0.6);
          circle.endFill();
        });

        // Icon
        const text = new PIXI.Text(type.icon, {
          fontSize: this.hexSize * 0.8,
          fill: 0xffffff,
        });
        text.anchor.set(0.5);
        text.position.set(x, y);
        
        // Make icon also clickable to remove
        text.eventMode = 'static';
        text.cursor = 'pointer';
        text.on('pointerdown', (event: any) => {
          event.stopPropagation();
          this.removeUnit(type, pos);
        });

        this.highlightContainer.addChild(circle);
        this.highlightContainer.addChild(text);
      }
    }
  }

  private renderUI(): void {
    console.log('🎨 Rendering UI with types:', this.defenderTypes.map(t => ({
      name: t.name,
      category: t.category,
      icon: t.icon
    })));
    
    UIRenderer.render(
      this.defenderTypes,
      this.selectedType,
      (id) => this.selectType(id),
      () => this.complete(),
      () => this.autoPlace(),
      () => this.clearAll(),
      () => {
        console.log('🔙 Back button clicked in DeploymentPhase');
        console.log('   onCancel callback exists?', !!this.onCancel);
        if (this.onCancel) {
          console.log('   🎯 Calling onCancel callback...');
          this.onCancel();
        } else {
          console.error('   ❌ onCancel callback is undefined!');
        }
      }
    );
  }

  private handleCellClick(cell: HexCoord): void {
    if (!this.selectedType) {
      console.log(`⚠️ No type selected`);
      return;
    }

    if (this.selectedType.placed >= this.selectedType.total) {
      console.log(`⚠️ ${this.selectedType.name} already fully placed`);
      return;
    }

    // Check if cell is in valid zone for this unit category
    const validZone = this.zoneCalculator.getZoneForCategory(this.selectedType.category);
    const inValidZone = validZone.some(c => c.q === cell.q && c.r === cell.r);

    if (!inValidZone) {
      console.log(`❌ Cell (${cell.q},${cell.r}) not in valid zone for ${this.selectedType.name} (${this.selectedType.category})`);
      return;
    }

    // Check if cell is already occupied
    const occupied = this.defenderTypes.some(t => t.placements.some(p => p.q === cell.q && p.r === cell.r));
    if (occupied) {
      console.log(`❌ Cell (${cell.q},${cell.r}) already occupied`);
      return;
    }

    // Check if cell is fortress cell (archers can deploy on non-passable fortress)
    const fortressCells = this.zoneCalculator.getFortressCells();
    const isFortress = fortressCells.some(c => c.q === cell.q && c.r === cell.r);

    // For non-fortress cells, must be passable
    if (!isFortress) {
      const tile = this.grid.getTile(cell);
      if (!tile || !tile.passable) {
        console.log(`❌ Cell (${cell.q},${cell.r}) not passable`);
        return;
      }
    }

    // All checks passed - place unit
    console.log(`✅ Placed ${this.selectedType.name} at (${cell.q},${cell.r}) ${isFortress ? '(fortress)' : ''}`);
    this.selectedType.placements.push(cell);
    this.selectedType.placed++;

    if (this.selectedType.placed >= this.selectedType.total) {
      this.selectedType = null; // Auto-deselect when full
    }

    this.renderDeploymentZone();
    this.renderUI();
  }

  private removeUnit(type: DefenderType, pos: HexCoord): void {
    const index = type.placements.findIndex(p => p.q === pos.q && p.r === pos.r);
    if (index >= 0) {
      type.placements.splice(index, 1);
      type.placed--;
      console.log(`�️ Removed ${type.name} from (${pos.q},${pos.r}) - Now ${type.placed}/${type.total}`);
      
      // If this type was full and now has space, allow reselecting it
      if (this.selectedType === null && type.placed < type.total) {
        console.log(`💡 Hint: You can now select ${type.name} again`);
      }
      
      this.renderDeploymentZone();
      this.renderUI();
    } else {
      console.warn(`⚠️ Could not find unit at (${pos.q},${pos.r})`);
    }
  }

  private selectType(id: string): void {
    const type = this.defenderTypes.find(t => t.id === id);
    if (!type) return;

    if (type.placed >= type.total) {
      console.log(`⚠️ ${type.name} already fully placed`);
      return;
    }

    this.selectedType = type;
    console.log(`\n✅ Selected Unit:
  - Name: ${type.name}
  - UnitRef: ${type.unitRef}
  - Category: ${type.category}
  - Icon: ${type.icon}
  - Placed: ${type.placed}/${type.total}\n`);
    
    // Redraw zone for new category
    this.renderDeploymentZone();
    this.renderUI();
  }

  private autoPlace(): void {
    console.log(`🤖 Auto-placing...`);

    for (const type of this.defenderTypes) {
      if (type.placed >= type.total) continue;

      const validZone = this.zoneCalculator.getZoneForCategory(type.category);
      const available = validZone.filter(cell => {
        const tile = this.grid.getTile(cell);
        const occupied = this.defenderTypes.some(t => t.placements.some(p => p.q === cell.q && p.r === cell.r));
        return tile && tile.passable && !occupied;
      });

      let placed = 0;
      for (const cell of available) {
        if (type.placed >= type.total) break;
        
        type.placements.push(cell);
        type.placed++;
        placed++;
      }

      console.log(`   ✅ ${type.name}: placed ${placed} units in ${type.category} zone`);
    }

    this.renderDeploymentZone();
    this.renderUI();
  }

  private clearAll(): void {
    console.log('🗑️ Clearing all');
    for (const type of this.defenderTypes) {
      type.placements = [];
      type.placed = 0;
    }
    this.selectedType = null;
    this.renderDeploymentZone();
    this.renderUI();
  }

  private complete(): void {
    const placements: Array<{ unitRef: string; pos: HexCoord }> = [];
    for (const type of this.defenderTypes) {
      for (const pos of type.placements) {
        placements.push({ unitRef: type.unitRef, pos });
      }
    }

    console.log('✅ Deployment complete:', placements);
    if (this.onComplete) this.onComplete(placements);
  }

  private hexToPixel(hex: HexCoord): { x: number; y: number } {
    const x = this.hexSize * (3 / 2) * hex.q;
    const y = this.hexSize * Math.sqrt(3) * (hex.r + hex.q / 2);
    return { x, y };
  }

  destroy(): void {
    this.selectedType = null;
    if (this.highlightContainer) {
      this.app.stage.removeChild(this.highlightContainer);
      this.highlightContainer.destroy({ children: true });
    }
    console.log('🗑️ Deployment destroyed');
  }
}

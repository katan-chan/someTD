// Map Selector Scene - Choose map before playing

import { Scene } from '../core/SceneManager';
import * as PIXI from 'pixi.js';

interface MapMetadata {
  name: string;
  filename: string;
  spawns: number;
  goals: number;
  waves: number;
  defenders: number;
  thumbnail?: string;
}

export class MapSelector implements Scene {
  name: 'map-selector' = 'map-selector';
  private app?: PIXI.Application;
  private availableMaps: MapMetadata[] = [];
  private selectedMap: string | null = null;

  async init(): Promise<void> {
    console.log('🗺️ Map Selector Scene - Initializing...');

    // Create UI
    document.body.innerHTML = `
      <div id="map-selector-container" style="width: 100vw; height: 100vh; display: flex; flex-direction: column; background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); font-family: Arial;">
        
        <!-- Header -->
        <div style="padding: 30px 50px; background: rgba(0,0,0,0.5); border-bottom: 2px solid #4fc3f7;">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <div>
              <h1 style="color: #4fc3f7; margin: 0 0 10px 0; font-size: 36px;">🗺️ Select Map</h1>
              <p style="color: #aaa; margin: 0; font-size: 14px;">Choose a map to play or test your designs</p>
            </div>
            <button id="btn-back" style="padding: 12px 24px; background: #666; color: white; border: none; border-radius: 6px; cursor: pointer; font-size: 16px; font-weight: bold;">← Back to Menu</button>
          </div>
        </div>

        <!-- Maps Grid -->
        <div style="flex: 1; padding: 40px 50px; overflow-y: auto;">
          
          <!-- Loading State -->
          <div id="loading-state" style="text-align: center; padding: 100px 20px;">
            <div style="font-size: 48px; margin-bottom: 20px;">⏳</div>
            <div style="color: #4fc3f7; font-size: 20px;">Loading maps...</div>
          </div>

          <!-- Error State -->
          <div id="error-state" style="display: none; text-align: center; padding: 100px 20px;">
            <div style="font-size: 48px; margin-bottom: 20px;">❌</div>
            <div style="color: #f44336; font-size: 20px; margin-bottom: 20px;">Failed to load maps</div>
            <button id="btn-retry" style="padding: 10px 20px; background: #4fc3f7; color: white; border: none; border-radius: 4px; cursor: pointer;">Retry</button>
          </div>

          <!-- Maps List -->
          <div id="maps-container" style="display: none;">
            <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 25px;">
              <!-- Maps will be inserted here -->
            </div>
          </div>

          <!-- Empty State -->
          <div id="empty-state" style="display: none; text-align: center; padding: 100px 20px;">
            <div style="font-size: 48px; margin-bottom: 20px;">📭</div>
            <div style="color: #999; font-size: 20px; margin-bottom: 10px;">No maps found</div>
            <div style="color: #666; font-size: 14px; margin-bottom: 30px;">Create your first map in the Editor!</div>
            <button id="btn-go-editor" style="padding: 12px 24px; background: #4fc3f7; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 16px;">Go to Editor</button>
          </div>
        </div>

        <!-- Bottom Actions -->
        <div id="action-bar" style="display: none; padding: 20px 50px; background: rgba(0,0,0,0.7); border-top: 1px solid #333;">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <div style="color: #4fc3f7; font-size: 16px;">
              <strong id="selected-map-name">No map selected</strong>
            </div>
            <div style="display: flex; gap: 15px;">
              <button id="btn-play" disabled style="padding: 12px 32px; background: #4caf50; color: white; border: none; border-radius: 6px; cursor: pointer; font-size: 18px; font-weight: bold;">▶ Play</button>
            </div>
          </div>
        </div>
      </div>
    `;

    this.setupUI();
    await this.loadMaps();
  }

  private setupUI(): void {
    // Back button (dispatch global scene change so SceneManager handles switching)
    document.getElementById('btn-back')?.addEventListener('click', () => {
      const ev = new CustomEvent('scene-change', { detail: { scene: 'menu' } });
      window.dispatchEvent(ev);
    });

    // Go to editor button
    document.getElementById('btn-go-editor')?.addEventListener('click', () => {
      const ev = new CustomEvent('scene-change', { detail: { scene: 'editor' } });
      window.dispatchEvent(ev);
    });

    // Retry button
    document.getElementById('btn-retry')?.addEventListener('click', () => {
      this.loadMaps();
    });

    // Play button: save selection and notify SceneManager via event
    document.getElementById('btn-play')?.addEventListener('click', () => {
      if (this.selectedMap) {
        // Store selected map in localStorage for Runtime to load
        localStorage.setItem('hexTD_selectedMap', this.selectedMap);
        const ev = new CustomEvent('scene-change', { detail: { scene: 'runtime' } });
        window.dispatchEvent(ev);
      }
    });
  }

  private async loadMaps(): Promise<void> {
    // Show loading
    this.showState('loading');

    try {
      // Try to load from backend first
      const response = await fetch('/api/maps');
      
      if (response.ok) {
        const maps = await response.json();
        await this.loadMapsFromBackend(maps);
      } else {
        // Fallback: load from localStorage
        await this.loadMapsFromLocalStorage();
      }
    } catch (error) {
      console.error('Failed to load maps:', error);
      // Fallback: load from localStorage
      await this.loadMapsFromLocalStorage();
    }
  }

  private async loadMapsFromBackend(maps: any[]): Promise<void> {
    console.log(`📋 Loading ${maps.length} maps from backend`);

    this.availableMaps = [];

    for (const mapFile of maps) {
      try {
        const response = await fetch(`/api/maps/${mapFile.name}`);
        if (!response.ok) continue;

        const mapData = await response.json();
        
        this.availableMaps.push({
          name: mapFile.name.replace('.json', ''),
          filename: mapFile.name,
          spawns: mapData.spawnPoints?.length || 0,
          goals: mapData.goalPoints?.length || 0,
          waves: mapData.waves?.length || 0,
          defenders: mapData.playerUnits?.length || 0
        });
      } catch (error) {
        console.warn(`Failed to load map ${mapFile.name}:`, error);
      }
    }

    this.renderMaps();
  }

  private async loadMapsFromLocalStorage(): Promise<void> {
    console.log('📋 Loading maps from localStorage');

    this.availableMaps = [];

    // Check if there's a saved map in localStorage
    const savedMap = localStorage.getItem('hexTD_mapEditor');
    if (savedMap) {
      try {
        const mapData = JSON.parse(savedMap);
        this.availableMaps.push({
          name: 'Last Edited Map',
          filename: 'localStorage',
          spawns: mapData.spawnPoints?.length || 0,
          goals: mapData.goalPoints?.length || 0,
          waves: mapData.waves?.length || 0,
          defenders: mapData.playerUnits?.length || 0
        });
      } catch (error) {
        console.error('Failed to parse localStorage map:', error);
      }
    }

    // Also check public/data/map.json
    try {
      const response = await fetch('/data/map.json');
      if (response.ok) {
        const mapData = await response.json();
        this.availableMaps.push({
          name: 'Default Map',
          filename: 'data/map.json',
          spawns: mapData.spawnPoints?.length || 0,
          goals: mapData.goalPoints?.length || 0,
          waves: mapData.waves?.length || 0,
          defenders: mapData.playerUnits?.length || 0
        });
      }
    } catch (error) {
      console.warn('Could not load default map:', error);
    }

    this.renderMaps();
  }

  private renderMaps(): void {
    if (this.availableMaps.length === 0) {
      this.showState('empty');
      return;
    }

    this.showState('maps');

    const container = document.querySelector('#maps-container > div');
    if (!container) return;

    container.innerHTML = this.availableMaps.map((map) => `
      <div class="map-card" data-filename="${map.filename}" style="
        background: rgba(255,255,255,0.05);
        border: 2px solid transparent;
        border-radius: 8px;
        padding: 20px;
        cursor: pointer;
        transition: all 0.3s ease;
      ">
        <div style="margin-bottom: 15px;">
          <h3 style="color: #4fc3f7; margin: 0 0 8px 0; font-size: 20px;">${map.name}</h3>
          <div style="color: #999; font-size: 12px;">${map.filename}</div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 15px;">
          <div style="padding: 10px; background: rgba(0,0,0,0.3); border-radius: 4px;">
            <div style="color: #4fc3f7; font-size: 11px; margin-bottom: 3px;">SPAWNS</div>
            <div style="color: white; font-size: 18px; font-weight: bold;">📍 ${map.spawns}</div>
          </div>
          <div style="padding: 10px; background: rgba(0,0,0,0.3); border-radius: 4px;">
            <div style="color: #4fc3f7; font-size: 11px; margin-bottom: 3px;">GOALS</div>
            <div style="color: white; font-size: 18px; font-weight: bold;">🎯 ${map.goals}</div>
          </div>
          <div style="padding: 10px; background: rgba(0,0,0,0.3); border-radius: 4px;">
            <div style="color: #4fc3f7; font-size: 11px; margin-bottom: 3px;">WAVES</div>
            <div style="color: white; font-size: 18px; font-weight: bold;">👾 ${map.waves}</div>
          </div>
          <div style="padding: 10px; background: rgba(0,0,0,0.3); border-radius: 4px;">
            <div style="color: #4fc3f7; font-size: 11px; margin-bottom: 3px;">DEFENDERS</div>
            <div style="color: white; font-size: 18px; font-weight: bold;">🛡️ ${map.defenders}</div>
          </div>
        </div>

        <div style="
          padding: 10px;
          background: rgba(76,175,80,0.2);
          border: 1px solid #4caf50;
          border-radius: 4px;
          text-align: center;
          color: #4caf50;
          font-weight: bold;
          font-size: 14px;
        ">
          Click to Select
        </div>
      </div>
    `).join('');

    // Add click handlers
    document.querySelectorAll('.map-card').forEach(card => {
      card.addEventListener('click', (e) => {
        const filename = (e.currentTarget as HTMLElement).dataset.filename!;
        this.selectMap(filename);
      });

      // Hover effects
      card.addEventListener('mouseenter', () => {
        (card as HTMLElement).style.borderColor = '#4fc3f7';
        (card as HTMLElement).style.background = 'rgba(79,195,247,0.1)';
        (card as HTMLElement).style.transform = 'translateY(-5px)';
      });

      card.addEventListener('mouseleave', () => {
        if (this.selectedMap !== (card as HTMLElement).dataset.filename) {
          (card as HTMLElement).style.borderColor = 'transparent';
          (card as HTMLElement).style.background = 'rgba(255,255,255,0.05)';
          (card as HTMLElement).style.transform = 'translateY(0)';
        }
      });
    });
  }

  private selectMap(filename: string): void {
    this.selectedMap = filename;

    // Update UI
    const selectedMapName = this.availableMaps.find(m => m.filename === filename)?.name || filename;
    const nameElement = document.getElementById('selected-map-name');
    if (nameElement) {
      nameElement.textContent = `Selected: ${selectedMapName}`;
    }

    const playButton = document.getElementById('btn-play') as HTMLButtonElement;
    if (playButton) {
      playButton.disabled = false;
      playButton.style.opacity = '1';
      playButton.style.cursor = 'pointer';
    }

    // Show action bar
    const actionBar = document.getElementById('action-bar');
    if (actionBar) {
      actionBar.style.display = 'block';
    }

    // Update card styles
    document.querySelectorAll('.map-card').forEach(card => {
      const cardFilename = (card as HTMLElement).dataset.filename;
      if (cardFilename === filename) {
        (card as HTMLElement).style.borderColor = '#4caf50';
        (card as HTMLElement).style.background = 'rgba(76,175,80,0.15)';
        (card as HTMLElement).style.transform = 'translateY(-5px)';
      } else {
        (card as HTMLElement).style.borderColor = 'transparent';
        (card as HTMLElement).style.background = 'rgba(255,255,255,0.05)';
        (card as HTMLElement).style.transform = 'translateY(0)';
      }
    });
  }

  private showState(state: 'loading' | 'error' | 'empty' | 'maps'): void {
    document.getElementById('loading-state')!.style.display = state === 'loading' ? 'block' : 'none';
    document.getElementById('error-state')!.style.display = state === 'error' ? 'block' : 'none';
    document.getElementById('empty-state')!.style.display = state === 'empty' ? 'block' : 'none';
    document.getElementById('maps-container')!.style.display = state === 'maps' ? 'block' : 'none';
  }

  setPixiApp(app: PIXI.Application): void {
    this.app = app;
  }

  destroy(): void {
    console.log('🛑 Map Selector Scene - Destroying...');
    if (this.app) {
      this.app.stage.removeChildren();
    }
    document.body.innerHTML = '';
  }
}

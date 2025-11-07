// Map Loader - Load map data

import { HexCoord, WaveDef } from '../core/Types';
import { TileData } from '../grid/Tile';

export interface MapData {
  grid: {
    radius: number;
  };
  tiles?: TileData[];
  structures?: Array<{
    id: string;
    ref: string;
    cells: HexCoord[];
  }>;
  spawnPoints: HexCoord[];
  goalPoints: HexCoord[];
  playerUnits?: Array<{
    ref: string;
    pos: HexCoord;
    count?: number;
  }>;
  waves: WaveDef[];
}

export class MapLoader {
  static async load(url: string): Promise<MapData> {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to load map from ${url}`);
    }
    return await response.json();
  }
}

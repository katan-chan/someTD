// Graph Builder - Builds pathfinding graph with TileNodes and SuperNodes (spec section 7)

import { HexGrid } from '../grid/HexGrid';
import { Tile } from '../grid/Tile';
import { HexCoord } from '../core/Types';
import { hexToKey } from '../core/HexUtils';

export type NodeType = 'tile' | 'super';

export interface GraphNode {
  id: string;
  type: NodeType;
  tiles: Tile[]; // For SuperNode, all tiles in footprint; for TileNode, single tile
}

export interface GraphEdge {
  from: string;
  to: string;
  weight: number;
}

/**
 * Graph for pathfinding
 * - TileNode: individual passable tiles
 * - SuperNode: group of tiles with same structureId
 * - Edges: Tile-Tile (6 directions), Super-Tile (outer ring only)
 * - NO Super-Super edges (as per spec)
 */
export class PathfindingGraph {
  private nodes: Map<string, GraphNode> = new Map();
  private adjacency: Map<string, Map<string, number>> = new Map(); // nodeId -> (neighborId -> weight)

  /**
   * Get node by ID
   */
  getNode(id: string): GraphNode | undefined {
    return this.nodes.get(id);
  }

  /**
   * Get all neighbors of a node with weights
   */
  getNeighbors(nodeId: string): Map<string, number> {
    return this.adjacency.get(nodeId) || new Map();
  }

  /**
   * Get all nodes
   */
  getAllNodes(): GraphNode[] {
    return Array.from(this.nodes.values());
  }

  /**
   * Add node
   */
  addNode(node: GraphNode): void {
    this.nodes.set(node.id, node);
    if (!this.adjacency.has(node.id)) {
      this.adjacency.set(node.id, new Map());
    }
  }

  /**
   * Add edge
   */
  addEdge(from: string, to: string, weight: number): void {
    if (!this.adjacency.has(from)) {
      this.adjacency.set(from, new Map());
    }
    this.adjacency.get(from)!.set(to, weight);
  }

  /**
   * Remove node and all its edges
   */
  removeNode(nodeId: string): void {
    this.nodes.delete(nodeId);
    this.adjacency.delete(nodeId);
    
    // Remove edges pointing to this node
    for (const neighbors of this.adjacency.values()) {
      neighbors.delete(nodeId);
    }
  }

  /**
   * Clear graph
   */
  clear(): void {
    this.nodes.clear();
    this.adjacency.clear();
  }

  /**
   * Get edge weight
   */
  getEdgeWeight(from: string, to: string): number | undefined {
    return this.adjacency.get(from)?.get(to);
  }

  /**
   * Check if edge exists
   */
  hasEdge(from: string, to: string): boolean {
    return this.adjacency.get(from)?.has(to) ?? false;
  }
}

/**
 * Graph Builder - constructs pathfinding graph from hex grid
 */
export class GraphBuilder {
  private grid: HexGrid;
  private graph: PathfindingGraph;

  constructor(grid: HexGrid) {
    this.grid = grid;
    this.graph = new PathfindingGraph();
  }

  /**
   * Build complete graph
   */
  buildGraph(): PathfindingGraph {
    this.graph.clear();
    
    // 1. Create TileNodes for all passable tiles
    this.buildTileNodes();
    
    // 2. Create SuperNodes for structures
    this.buildSuperNodes();
    
    // 3. Build Tile-Tile edges
    this.buildTileTileEdges();
    
    // 4. Build Super-Tile edges
    this.buildSuperTileEdges();

    return this.graph;
  }

  /**
   * Build TileNodes for all passable tiles
   */
  private buildTileNodes(): void {
    const tiles = this.grid.getPassableTiles();
    
    for (const tile of tiles) {
      // Only create TileNode if tile is NOT part of a structure
      if (tile.structureId === null) {
        const node: GraphNode = {
          id: `tile_${hexToKey(tile.pos)}`,
          type: 'tile',
          tiles: [tile],
        };
        this.graph.addNode(node);
      }
    }
  }

  /**
   * Build SuperNodes for structures
   */
  private buildSuperNodes(): void {
    const structureIds = new Set<string>();
    
    // Find all unique structure IDs
    for (const tile of this.grid.getAllTiles()) {
      if (tile.structureId !== null) {
        structureIds.add(tile.structureId);
      }
    }

    // Create SuperNode for each structure
    for (const structureId of structureIds) {
      const footprint = this.grid.getTilesByStructure(structureId);
      if (footprint.length > 0) {
        const node: GraphNode = {
          id: `super_${structureId}`,
          type: 'super',
          tiles: footprint,
        };
        this.graph.addNode(node);
      }
    }
  }

  /**
   * Build Tile-Tile edges (6 directions, weight = avg moveCost)
   */
  private buildTileTileEdges(): void {
    const tiles = this.grid.getPassableTiles().filter(t => t.structureId === null);

    for (const tile of tiles) {
      const neighbors = this.grid.getPassableNeighbors(tile.pos);
      const fromId = `tile_${hexToKey(tile.pos)}`;

      for (const neighbor of neighbors) {
        // Only connect to tiles NOT in structures
        if (neighbor.structureId === null) {
          const toId = `tile_${hexToKey(neighbor.pos)}`;
          
          // Weight = average moveCost (as per spec section 7)
          const weight = (tile.moveCost + neighbor.moveCost) / 2;
          
          this.graph.addEdge(fromId, toId, weight);
        }
      }
    }
  }

  /**
   * Build Super-Tile edges (SuperNode <-> outer ring tiles)
   * Weight = moveCost(Tile) as per spec
   */
  private buildSuperTileEdges(): void {
    const structureIds = new Set<string>();
    
    for (const tile of this.grid.getAllTiles()) {
      if (tile.structureId !== null) {
        structureIds.add(tile.structureId);
      }
    }

    for (const structureId of structureIds) {
      const superNodeId = `super_${structureId}`;
      const outerRing = this.grid.getStructureOuterRing(structureId);

      for (const ringTile of outerRing) {
        // Only connect to passable tiles NOT in other structures
        if (ringTile.passable && ringTile.structureId === null) {
          const tileNodeId = `tile_${hexToKey(ringTile.pos)}`;
          
          // Bidirectional edges
          // Super -> Tile: weight = moveCost(Tile)
          this.graph.addEdge(superNodeId, tileNodeId, ringTile.moveCost);
          
          // Tile -> Super: weight = moveCost(Tile)
          this.graph.addEdge(tileNodeId, superNodeId, ringTile.moveCost);
        }
      }
    }
  }

  /**
   * Rebuild graph (after structure changes)
   */
  rebuildGraph(): PathfindingGraph {
    return this.buildGraph();
  }

  /**
   * Update local edges around changed tiles (optimization)
   * For now, just rebuild entire graph (can optimize later)
   */
  updateLocalGraph(_changedTiles: HexCoord[]): PathfindingGraph {
    // Simple implementation: full rebuild
    // TODO: Optimize to only update affected nodes/edges
    return this.buildGraph();
  }

  /**
   * Get current graph
   */
  getGraph(): PathfindingGraph {
    return this.graph;
  }
}

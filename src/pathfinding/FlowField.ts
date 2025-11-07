// Flow Field - Multi-source Dijkstra for efficient pathfinding (spec section 8)

import { HexGrid } from '../grid/HexGrid';
import { Tile } from '../grid/Tile';
import { HexCoord } from '../core/Types';
import { hexToKey } from '../core/HexUtils';
import { PathfindingGraph } from './GraphBuilder';

/**
 * Priority queue for Dijkstra (simple binary heap)
 */
class PriorityQueue<T> {
  private heap: Array<{ item: T; priority: number }> = [];

  push(item: T, priority: number): void {
    this.heap.push({ item, priority });
    this.bubbleUp(this.heap.length - 1);
  }

  pop(): T | undefined {
    if (this.heap.length === 0) return undefined;
    
    const result = this.heap[0].item;
    const last = this.heap.pop()!;
    
    if (this.heap.length > 0) {
      this.heap[0] = last;
      this.bubbleDown(0);
    }
    
    return result;
  }

  isEmpty(): boolean {
    return this.heap.length === 0;
  }

  private bubbleUp(index: number): void {
    while (index > 0) {
      const parentIndex = Math.floor((index - 1) / 2);
      if (this.heap[index].priority >= this.heap[parentIndex].priority) break;
      
      [this.heap[index], this.heap[parentIndex]] = [this.heap[parentIndex], this.heap[index]];
      index = parentIndex;
    }
  }

  private bubbleDown(index: number): void {
    while (true) {
      const leftChild = 2 * index + 1;
      const rightChild = 2 * index + 2;
      let smallest = index;

      if (leftChild < this.heap.length && this.heap[leftChild].priority < this.heap[smallest].priority) {
        smallest = leftChild;
      }
      if (rightChild < this.heap.length && this.heap[rightChild].priority < this.heap[smallest].priority) {
        smallest = rightChild;
      }

      if (smallest === index) break;

      [this.heap[index], this.heap[smallest]] = [this.heap[smallest], this.heap[index]];
      index = smallest;
    }
  }
}

/**
 * Flow Field - distance map from goals
 */
export class FlowField {
  private grid: HexGrid;
  private graph: PathfindingGraph;
  private distances: Map<string, number> = new Map(); // nodeId -> distance
  private tileDistances: Map<string, number> = new Map(); // tileKey -> distance
  private nextNode: Map<string, string> = new Map(); // nodeId -> next node towards goal

  constructor(grid: HexGrid, graph: PathfindingGraph) {
    this.grid = grid;
    this.graph = graph;
  }

  /**
   * Compute flow field from multiple goal points (multi-source Dijkstra)
   * Goals can be tile coordinates
   */
  compute(goals: HexCoord[]): void {
    this.distances.clear();
    this.tileDistances.clear();
    this.nextNode.clear();

    if (goals.length === 0) return;

    const pq = new PriorityQueue<string>();
    const visited = new Set<string>();

    // Initialize: add all goal nodes with distance 0
    for (const goal of goals) {
      const tile = this.grid.getTile(goal);
      if (!tile || !tile.passable) continue;

      const nodeId = tile.structureId 
        ? `super_${tile.structureId}`
        : `tile_${hexToKey(goal)}`;

      if (this.graph.getNode(nodeId)) {
        this.distances.set(nodeId, 0);
        pq.push(nodeId, 0);
      }
    }

    // Dijkstra's algorithm (reversed - from goals outward)
    while (!pq.isEmpty()) {
      const current = pq.pop()!;
      
      if (visited.has(current)) continue;
      visited.add(current);

      const currentDist = this.distances.get(current)!;
      const neighbors = this.graph.getNeighbors(current);

      for (const [neighborId, edgeWeight] of neighbors.entries()) {
        const newDist = currentDist + edgeWeight;
        const oldDist = this.distances.get(neighborId) ?? Infinity;

        if (newDist < oldDist) {
          this.distances.set(neighborId, newDist);
          this.nextNode.set(neighborId, current); // Points towards goal
          pq.push(neighborId, newDist);
        }
      }
    }

    // Build tile-level distance map for quick queries
    this.buildTileDistances();
  }

  /**
   * Build distance map at tile level (for movement queries)
   */
  private buildTileDistances(): void {
    // For TileNodes
    for (const [nodeId, dist] of this.distances.entries()) {
      if (nodeId.startsWith('tile_')) {
        const tileKey = nodeId.substring(5); // Remove 'tile_' prefix
        this.tileDistances.set(tileKey, dist);
      }
    }

    // For SuperNodes, assign distance to all tiles in footprint
    for (const node of this.graph.getAllNodes()) {
      if (node.type === 'super') {
        const dist = this.distances.get(node.id);
        if (dist !== undefined) {
          for (const tile of node.tiles) {
            const key = hexToKey(tile.pos);
            // Use minimum distance if tile already has one
            const existing = this.tileDistances.get(key);
            if (existing === undefined || dist < existing) {
              this.tileDistances.set(key, dist);
            }
          }
        }
      }
    }
  }

  /**
   * Get distance to goal from tile
   */
  getDistance(coord: HexCoord): number {
    const key = hexToKey(coord);
    return this.tileDistances.get(key) ?? Infinity;
  }

  /**
   * Get best neighbor to move towards goal
   * Returns undefined if no valid path
   */
  getBestNeighbor(coord: HexCoord): Tile | undefined {
    const neighbors = this.grid.getPassableNeighbors(coord);
    let bestNeighbor: Tile | undefined;
    let bestDist = Infinity;

    for (const neighbor of neighbors) {
      const dist = this.getDistance(neighbor.pos);
      if (dist < bestDist) {
        bestDist = dist;
        bestNeighbor = neighbor;
      }
    }

    return bestNeighbor;
  }

  /**
   * Get all neighbors within delta distance (for fan-out)
   */
  getFanOutNeighbors(coord: HexCoord, delta: number): Tile[] {
    const neighbors = this.grid.getPassableNeighbors(coord);
    const bestDist = this.getBestNeighborDistance(coord);
    
    if (bestDist === Infinity) return [];

    return neighbors.filter(n => {
      const dist = this.getDistance(n.pos);
      return dist <= bestDist + delta;
    });
  }

  /**
   * Get best neighbor distance
   */
  private getBestNeighborDistance(coord: HexCoord): number {
    const best = this.getBestNeighbor(coord);
    return best ? this.getDistance(best.pos) : Infinity;
  }

  /**
   * Check if tile is reachable from goals
   */
  isReachable(coord: HexCoord): boolean {
    return this.getDistance(coord) < Infinity;
  }

  /**
   * Get all reachable tiles
   */
  getReachableTiles(): HexCoord[] {
    const result: HexCoord[] = [];
    for (const [key, dist] of this.tileDistances.entries()) {
      if (dist < Infinity) {
        const [q, r] = key.split(',').map(Number);
        result.push({ q, r });
      }
    }
    return result;
  }

  /**
   * Get direction vector towards goal (for rendering)
   */
  getDirectionVector(coord: HexCoord): { dx: number; dy: number } | null {
    const best = this.getBestNeighbor(coord);
    if (!best) return null;

    const dq = best.pos.q - coord.q;
    const dr = best.pos.r - coord.r;

    // Convert to pixel offset (approximate)
    const dx = dq * 1.5;
    const dy = dr * Math.sqrt(3) + dq * Math.sqrt(3) / 2;

    const len = Math.sqrt(dx * dx + dy * dy);
    return len > 0 ? { dx: dx / len, dy: dy / len } : null;
  }

  /**
   * Check if any goals are reachable
   */
  hasReachableGoals(): boolean {
    return this.tileDistances.size > 0;
  }

  /**
   * Get distance map (for debugging/visualization)
   */
  getDistanceMap(): Map<string, number> {
    return new Map(this.tileDistances);
  }
}

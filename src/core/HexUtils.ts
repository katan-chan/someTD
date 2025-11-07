// Hex grid utility functions

import { HexCoord } from './Types';

// Six directions in axial coordinates
export const HEX_DIRECTIONS: HexCoord[] = [
  { q: 1, r: 0 },   // East
  { q: 1, r: -1 },  // Northeast
  { q: 0, r: -1 },  // Northwest
  { q: -1, r: 0 },  // West
  { q: -1, r: 1 },  // Southwest
  { q: 0, r: 1 },   // Southeast
];

// Add two hex coordinates
export function hexAdd(a: HexCoord, b: HexCoord): HexCoord {
  return { q: a.q + b.q, r: a.r + b.r };
}

// Subtract two hex coordinates
export function hexSubtract(a: HexCoord, b: HexCoord): HexCoord {
  return { q: a.q - b.q, r: a.r - b.r };
}

// Get distance between two hex coordinates
export function hexDistance(a: HexCoord, b: HexCoord): number {
  const dq = Math.abs(a.q - b.q);
  const dr = Math.abs(a.r - b.r);
  const ds = Math.abs(a.q + a.r - b.q - b.r);
  return Math.max(dq, dr, ds);
}

// Get all neighbors of a hex coordinate
export function hexNeighbors(coord: HexCoord): HexCoord[] {
  return HEX_DIRECTIONS.map(dir => hexAdd(coord, dir));
}

// Get neighbor in specific direction (0-5)
export function hexNeighbor(coord: HexCoord, direction: number): HexCoord {
  return hexAdd(coord, HEX_DIRECTIONS[direction]);
}

// Check if two hex coordinates are equal
export function hexEqual(a: HexCoord, b: HexCoord): boolean {
  return a.q === b.q && a.r === b.r;
}

// Convert hex coordinate to string key for maps
export function hexToKey(coord: HexCoord): string {
  return `${coord.q},${coord.r}`;
}

// Convert string key back to hex coordinate
export function keyToHex(key: string): HexCoord {
  const [q, r] = key.split(',').map(Number);
  return { q, r };
}

// Get all hex coordinates within radius (including center)
export function hexesInRadius(center: HexCoord, radius: number): HexCoord[] {
  const results: HexCoord[] = [];
  for (let q = -radius; q <= radius; q++) {
    const r1 = Math.max(-radius, -q - radius);
    const r2 = Math.min(radius, -q + radius);
    for (let r = r1; r <= r2; r++) {
      results.push({ q: center.q + q, r: center.r + r });
    }
  }
  return results;
}

// Get ring at specific radius (excluding center)
export function hexRing(center: HexCoord, radius: number): HexCoord[] {
  if (radius === 0) return [center];
  
  const results: HexCoord[] = [];
  let hex = hexAdd(center, { q: 0, r: -radius }); // Start at north
  
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < radius; j++) {
      results.push({ ...hex });
      hex = hexNeighbor(hex, i);
    }
  }
  
  return results;
}

// Convert axial to cube coordinates (for easier calculations)
export function axialToCube(hex: HexCoord): { x: number; y: number; z: number } {
  const x = hex.q;
  const z = hex.r;
  const y = -x - z;
  return { x, y, z };
}

// Rotate hex coordinate around origin by 60° increments
export function hexRotate(coord: HexCoord, steps: number): HexCoord {
  const cube = axialToCube(coord);
  let { x, y, z } = cube;
  
  // Normalize steps to 0-5
  steps = ((steps % 6) + 6) % 6;
  
  for (let i = 0; i < steps; i++) {
    [x, y, z] = [-z, -x, -y];
  }
  
  return { q: x, r: z };
}

// Get hex coordinates on line between two points (for line of sight, etc.)
export function hexLine(a: HexCoord, b: HexCoord): HexCoord[] {
  const n = hexDistance(a, b);
  if (n === 0) return [a];
  
  const results: HexCoord[] = [];
  const cubeA = axialToCube(a);
  const cubeB = axialToCube(b);
  
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = Math.round(cubeA.x + (cubeB.x - cubeA.x) * t);
    const z = Math.round(cubeA.z + (cubeB.z - cubeA.z) * t);
    results.push({ q: x, r: z });
  }
  
  return results;
}

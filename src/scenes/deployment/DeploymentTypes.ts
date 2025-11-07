// Type definitions for deployment system

import { HexCoord } from '../../core/Types';

export interface DefenderType {
  id: string;
  unitRef: string;
  name: string;
  total: number;
  placed: number;
  placements: HexCoord[];
  icon: string;
  category: UnitCategory; // NEW: Add category
}

export enum UnitCategory {
  ARCHER = 'archer',
  CAVALRY = 'cavalry',
  KNIGHT = 'knight',
  HERO = 'hero',
  DEFAULT = 'default'
}

export interface DeploymentZoneRules {
  category: UnitCategory;
  description: string;
  minRing: number;
  maxRing: number;
  excludeFortress: boolean;
}

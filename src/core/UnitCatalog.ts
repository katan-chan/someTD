// Unit Catalog - Unit stats and configurations (spec section 6)

import { UnitStats } from './Types';

export interface UnitCatalogEntry {
  ref: string;
  name: string;
  type: 'enemy' | 'player';
  stats: UnitStats;
  behavior?: string;
  special?: Record<string, any>;
}

export const UNIT_CATALOG: Record<string, UnitCatalogEntry> = {
  // === ENEMIES ===
  
  'wolf_runner': {
    ref: 'wolf_runner',
    name: 'Wolf Runner',
    type: 'enemy',
    stats: {
      hp: 80,
      maxHp: 80,
      armor: 0,
      moveSpeed: 2.5,
      attackDamage: 15,
      attackSpeed: 0.67, // 1 attack per 1.5s
      attackRange: 1
    },
    behavior: 'runner',
    special: {
      rerouteOnSlow: true,
      slowThreshold: 0.5 // Reroute if slowed by 50%+
    }
  },

  'boss_shielded': {
    ref: 'boss_shielded',
    name: 'Shielded Boss',
    type: 'enemy',
    stats: {
      hp: 500,
      maxHp: 500,
      armor: 10,
      moveSpeed: 1.0,
      attackDamage: 40,
      attackSpeed: 0.5, // 1 attack per 2s
      attackRange: 2
    },
    behavior: 'boss',
    special: {
      shield: {
        segments: 6,
        anglePerSegment: 60,
        hpPerSegment: 50
      },
      phases: [
        { hpThreshold: 0.66, behavior: 'normal' },
        { hpThreshold: 0.33, behavior: 'rally' },
        { hpThreshold: 0, behavior: 'berserk' }
      ]
    }
  },

  // === PLAYER UNITS (Defenders) ===
  
  'cavalry_knight': {
    ref: 'cavalry_knight',
    name: 'Cavalry Knight',
    type: 'player',
    stats: {
      hp: 150,
      maxHp: 150,
      armor: 5,
      moveSpeed: 3.0,
      attackDamage: 25,
      attackSpeed: 1.0, // 1 attack per 1s
      attackRange: 1
    },
    behavior: 'defender',
    special: {
      chargeBonus: 1.5 // 50% bonus damage on first hit after moving
    }
  },

  'cavalry_lancer': {
    ref: 'cavalry_lancer',
    name: 'Cavalry Lancer',
    type: 'player',
    stats: {
      hp: 120,
      maxHp: 120,
      armor: 3,
      moveSpeed: 3.5,
      attackDamage: 30,
      attackSpeed: 0.83, // 1 attack per 1.2s
      attackRange: 2
    },
    behavior: 'defender',
    special: {
      piercing: true, // Ignore 50% of armor
      chargeBonus: 2.0 // 100% bonus damage on charge
    }
  },

  'cavalry_archer': {
    ref: 'cavalry_archer',
    name: 'Cavalry Archer',
    type: 'player',
    stats: {
      hp: 100,
      maxHp: 100,
      armor: 2,
      moveSpeed: 2.8,
      attackDamage: 20,
      attackSpeed: 1.25, // 1 attack per 0.8s
      attackRange: 4
    },
    behavior: 'defender',
    special: {
      kiting: true, // Keep distance from enemies
      volley: {
        enabled: true,
        targets: 3,
        cooldown: 10
      }
    }
  }
};

/**
 * Get unit stats by ref
 */
export function getUnitStats(unitRef: string): UnitStats | null {
  const entry = UNIT_CATALOG[unitRef];
  return entry ? { ...entry.stats } : null;
}

/**
 * Get full unit catalog entry
 */
export function getUnitEntry(unitRef: string): UnitCatalogEntry | null {
  return UNIT_CATALOG[unitRef] || null;
}

/**
 * Get all enemy units
 */
export function getEnemyUnits(): UnitCatalogEntry[] {
  return Object.values(UNIT_CATALOG).filter(u => u.type === 'enemy');
}

/**
 * Get all player units
 */
export function getPlayerUnits(): UnitCatalogEntry[] {
  return Object.values(UNIT_CATALOG).filter(u => u.type === 'player');
}

// Knight Pattern - Heavy melee units that guard the fortress perimeter

import { UnitCategory } from '../DeploymentTypes';

export class KnightPattern {
  /**
   * Check if a unitRef matches the Knight pattern
   * IMPORTANT: cavalry_knight should match Knight (melee near fortress)
   */
  static matches(unitRef: string): boolean {
    const ref = unitRef.toLowerCase();
    
    // Knight keywords - INCLUDING cavalry_knight
    if (ref.includes('knight')) return true;
    if (ref.includes('guardian')) return true;
    if (ref.includes('defender')) return true;
    if (ref.includes('shield')) return true;
    if (ref.includes('guard')) return true;
    if (ref.includes('sentinel')) return true;
    if (ref.includes('paladin')) return true;
    
    return false;
  }

  /**
   * Get category
   */
  static getCategory(): UnitCategory {
    return UnitCategory.KNIGHT;
  }

  /**
   * Get icon
   */
  static getIcon(): string {
    return '⚔️';
  }

  /**
   * Get deployment rules description
   */
  static getRules(): string {
    return 'Chỉ 1 ô quanh thành';
  }

  /**
   * Priority level (higher = check first)
   * Knight should be checked BEFORE generic cavalry (to catch cavalry_knight)
   * But AFTER lancer and archer
   */
  static getPriority(): number {
    return 80; // Higher than cavalry (50), lower than lancer (90) and archer (100)
  }
}

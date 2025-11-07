// Archer Pattern - Units that attack from range with arrows/bolts

import { UnitCategory } from '../DeploymentTypes';

export class ArcherPattern {
  /**
   * Check if a unitRef matches the Archer pattern
   * IMPORTANT: cavalry_archer should match Archer, not Cavalry
   */
  static matches(unitRef: string): boolean {
    const ref = unitRef.toLowerCase();
    
    // Explicit archer keywords
    if (ref.includes('archer')) return true;
    if (ref.includes('bow')) return true;
    if (ref.includes('crossbow')) return true;
    if (ref.includes('bowman')) return true;
    if (ref.includes('marksman')) return true;
    if (ref.includes('ranger')) return true;
    
    return false;
  }

  /**
   * Get category
   */
  static getCategory(): UnitCategory {
    return UnitCategory.ARCHER;
  }

  /**
   * Get icon
   */
  static getIcon(): string {
    return '🏹';
  }

  /**
   * Get deployment rules description
   */
  static getRules(): string {
    return 'Trong thành + 1 ô quanh';
  }

  /**
   * Priority level (higher = check first)
   * Archers should be checked BEFORE cavalry to catch cavalry_archer
   */
  static getPriority(): number {
    return 100;
  }
}

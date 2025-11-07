// Hero Pattern - Special powerful units that can deploy anywhere

import { UnitCategory } from '../DeploymentTypes';

export class HeroPattern {
  /**
   * Check if a unitRef matches the Hero pattern
   */
  static matches(unitRef: string): boolean {
    const ref = unitRef.toLowerCase();
    
    // Hero keywords
    if (ref.includes('hero')) return true;
    if (ref.includes('champion')) return true;
    if (ref.includes('leader')) return true;
    if (ref.includes('commander')) return true;
    if (ref.includes('tactician')) return true;
    if (ref.includes('general')) return true;
    
    return false;
  }

  /**
   * Get category
   */
  static getCategory(): UnitCategory {
    return UnitCategory.HERO;
  }

  /**
   * Get icon
   */
  static getIcon(): string {
    return '👑';
  }

  /**
   * Get deployment rules description
   */
  static getRules(): string {
    return 'Mọi nơi';
  }

  /**
   * Priority level (higher = check first)
   * Heroes should be checked FIRST to catch them early
   */
  static getPriority(): number {
    return 200;
  }
}

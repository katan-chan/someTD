// Lancer Pattern - Light cavalry with lances, fight at medium range

import { UnitCategory } from '../DeploymentTypes';

export class LancerPattern {
  /**
   * Check if a unitRef matches the Lancer pattern
   */
  static matches(unitRef: string): boolean {
    const ref = unitRef.toLowerCase();
    
    // Lancer keywords - cavalry with lances
    if (ref.includes('lancer')) return true;
    if (ref.includes('lance') && ref.includes('cavalry')) return true;
    
    return false;
  }

  /**
   * Get category
   */
  static getCategory(): UnitCategory {
    return UnitCategory.CAVALRY; // Lancers use cavalry deployment (far from fortress)
  }

  /**
   * Get icon
   */
  static getIcon(): string {
    return '🐴';
  }

  /**
   * Get deployment rules description
   */
  static getRules(): string {
    return 'Xa thành 1-2 ô (ngoài thành)';
  }

  /**
   * Priority level (higher = check first)
   * Lancer should be checked BEFORE general cavalry pattern
   */
  static getPriority(): number {
    return 90; // Higher than cavalry (50) but lower than archer (100)
  }
}

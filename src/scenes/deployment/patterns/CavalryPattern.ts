// Cavalry Pattern - Fast mounted units that fight far from fortress

import { UnitCategory } from '../DeploymentTypes';

export class CavalryPattern {
  /**
   * Check if a unitRef matches the Cavalry pattern
   * NOTE: This is now a FALLBACK for generic cavalry
   * Specific types (lancer, archer, knight) are checked first by priority
   */
  static matches(unitRef: string): boolean {
    const ref = unitRef.toLowerCase();
    
    // Generic cavalry keywords only
    // Specific patterns (lancer, archer, knight) are handled by their own patterns
    if (ref.includes('cavalry') && !ref.includes('archer') && !ref.includes('lancer') && !ref.includes('knight')) {
      return true;
    }
    if (ref.includes('horseman')) return true;
    if (ref.includes('rider')) return true;
    
    return false;
  }

  /**
   * Get category
   */
  static getCategory(): UnitCategory {
    return UnitCategory.CAVALRY;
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
   * Cavalry should be checked AFTER archer to avoid catching cavalry_archer
   * But BEFORE knight to catch cavalry_knight
   */
  static getPriority(): number {
    return 50;
  }
}

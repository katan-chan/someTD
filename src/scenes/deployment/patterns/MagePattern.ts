// Mage Pattern - Magic users (could add later if needed)

import { UnitCategory } from '../DeploymentTypes';

export class MagePattern {
  /**
   * Check if a unitRef matches the Mage pattern
   */
  static matches(unitRef: string): boolean {
    const ref = unitRef.toLowerCase();
    
    // Magic keywords
    if (ref.includes('mage')) return true;
    if (ref.includes('wizard')) return true;
    if (ref.includes('sorcerer')) return true;
    if (ref.includes('warlock')) return true;
    if (ref.includes('enchanter')) return true;
    
    return false;
  }

  /**
   * Get category
   * For now, mages use default category (can be changed later)
   */
  static getCategory(): UnitCategory {
    return UnitCategory.DEFAULT;
  }

  /**
   * Get icon
   */
  static getIcon(): string {
    return '🔮';
  }

  /**
   * Get deployment rules description
   */
  static getRules(): string {
    return 'Mọi nơi';
  }

  /**
   * Priority level
   */
  static getPriority(): number {
    return 30;
  }
}

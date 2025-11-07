// Categorize units based on unitRef patterns
// NOW USES PATTERN REGISTRY SYSTEM

import { UnitCategory } from './DeploymentTypes';
import { PatternRegistry } from './patterns/PatternRegistry';

export class UnitCategorizer {
  /**
   * Determine the category of a unit based on its unitRef
   * Delegates to PatternRegistry for pattern matching
   */
  static categorize(unitRef: string): UnitCategory {
    return PatternRegistry.categorize(unitRef);
  }

  /**
   * Get icon for a unit category
   */
  static getIcon(category: UnitCategory): string {
    return PatternRegistry.getIconByCategory(category);
  }

  /**
   * Get icon directly from unitRef (for backward compatibility)
   */
  static getIconFromRef(unitRef: string): string {
    return PatternRegistry.getIcon(unitRef);
  }

  /**
   * List all registered patterns (for debugging)
   */
  static listPatterns(): void {
    PatternRegistry.listPatterns();
  }

  /**
   * Test a unitRef against all patterns (for debugging)
   */
  static testUnit(unitRef: string): void {
    PatternRegistry.testUnit(unitRef);
  }
}

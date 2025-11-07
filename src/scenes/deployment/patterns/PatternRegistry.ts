// Pattern Registry - Central management for all unit patterns

import { UnitCategory } from '../DeploymentTypes';
import { HeroPattern } from './HeroPattern';
import { ArcherPattern } from './ArcherPattern';
import { LancerPattern } from './LancerPattern';
import { CavalryPattern } from './CavalryPattern';
import { KnightPattern } from './KnightPattern';
import { MagePattern } from './MagePattern';

export class PatternRegistry {
  /**
   * All registered patterns, sorted by priority (highest first)
   * 
   * PRIORITY ORDER (most specific → most generic):
   * 1. Hero (200)     - Check heroes first
   * 2. Archer (100)   - cavalry_archer → Archer
   * 3. Lancer (90)    - cavalry_lancer → Lancer
   * 4. Knight (80)    - cavalry_knight → Knight  
   * 5. Cavalry (50)   - Generic cavalry (fallback)
   * 6. Mage (30)      - Magic users
   */
  private static patterns: Array<typeof HeroPattern | typeof ArcherPattern | typeof LancerPattern | typeof CavalryPattern | typeof KnightPattern | typeof MagePattern> = [
    HeroPattern,      // Priority 200
    ArcherPattern,    // Priority 100 - cavalry_archer matches here
    LancerPattern,    // Priority 90  - cavalry_lancer matches here
    KnightPattern,    // Priority 80  - cavalry_knight matches here (CHANGED from 40 to 80)
    CavalryPattern,   // Priority 50  - Generic cavalry only
    MagePattern,      // Priority 30
  ].sort((a, b) => b.getPriority() - a.getPriority());

  /**
   * Categorize a unit based on its unitRef
   * Returns the FIRST matching pattern
   */
  static categorize(unitRef: string): UnitCategory {
    console.log(`\n🔍 PatternRegistry: Categorizing "${unitRef}"`);

    for (const pattern of this.patterns) {
      if (pattern.matches(unitRef)) {
        const category = pattern.getCategory();
        console.log(`   ✅ MATCHED: ${pattern.name} → ${category} (Priority: ${pattern.getPriority()})`);
        return category;
      }
    }

    console.log(`   ⚪ NO MATCH: Using DEFAULT category`);
    return UnitCategory.DEFAULT;
  }

  /**
   * Get icon for a unit
   */
  static getIcon(unitRef: string): string {
    for (const pattern of this.patterns) {
      if (pattern.matches(unitRef)) {
        return pattern.getIcon();
      }
    }
    return '⚪'; // Default icon
  }

  /**
   * Get icon by category
   */
  static getIconByCategory(category: UnitCategory): string {
    switch (category) {
      case UnitCategory.HERO: return HeroPattern.getIcon();
      case UnitCategory.ARCHER: return ArcherPattern.getIcon();
      case UnitCategory.CAVALRY: return CavalryPattern.getIcon();
      case UnitCategory.KNIGHT: return KnightPattern.getIcon();
      default: return '⚪';
    }
  }

  /**
   * Get deployment rules for a category
   */
  static getRules(category: UnitCategory): string {
    switch (category) {
      case UnitCategory.HERO: return HeroPattern.getRules();
      case UnitCategory.ARCHER: return ArcherPattern.getRules();
      case UnitCategory.CAVALRY: return CavalryPattern.getRules();
      case UnitCategory.KNIGHT: return KnightPattern.getRules();
      default: return 'Mọi nơi';
    }
  }

  /**
   * List all registered patterns (for debugging)
   */
  static listPatterns(): void {
    console.log('\n📋 Registered Patterns:');
    for (const pattern of this.patterns) {
      console.log(`   ${pattern.getIcon()} ${pattern.name} (Priority: ${pattern.getPriority()}) → ${pattern.getCategory()}`);
    }
  }

  /**
   * Test a unitRef against all patterns (for debugging)
   */
  static testUnit(unitRef: string): void {
    console.log(`\n🧪 Testing "${unitRef}":`);
    for (const pattern of this.patterns) {
      const matches = pattern.matches(unitRef);
      console.log(`   ${matches ? '✅' : '❌'} ${pattern.name} (Priority: ${pattern.getPriority()})`);
    }
  }
}

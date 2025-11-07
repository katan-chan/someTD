// Test utility for pattern matching
// Run this in browser console to test patterns

import { PatternRegistry } from './PatternRegistry';

export class PatternTester {
  /**
   * Test multiple unit refs at once
   */
  static testUnits(unitRefs: string[]): void {
    console.log('\n🧪 PATTERN MATCHING TEST\n');
    console.log('═'.repeat(80));
    
    const results = unitRefs.map(unitRef => {
      const category = PatternRegistry.categorize(unitRef);
      const icon = PatternRegistry.getIcon(unitRef);
      
      return {
        'Unit Ref': unitRef,
        'Category': category,
        'Icon': icon,
      };
    });
    
    console.table(results);
    console.log('═'.repeat(80));
  }

  /**
   * Test current game units (cavalry variants)
   */
  static testCavalryUnits(): void {
    console.log('\n🐴 TESTING CAVALRY VARIANTS\n');
    
    const cavalryUnits = [
      'cavalry_archer',
      'cavalry_lancer', 
      'cavalry_knight',
      'cavalry',
      'light_cavalry',
      'heavy_cavalry',
    ];
    
    this.testUnits(cavalryUnits);
  }

  /**
   * Test expected behavior
   */
  static testExpectedBehavior(): void {
    console.log('\n✅ EXPECTED BEHAVIOR TEST\n');
    
    const tests = [
      { unitRef: 'cavalry_archer', expected: 'archer', icon: '🏹' },
      { unitRef: 'cavalry_lancer', expected: 'cavalry', icon: '🐴' },
      { unitRef: 'cavalry_knight', expected: 'knight', icon: '⚔️' },
      { unitRef: 'hero_tactician', expected: 'hero', icon: '👑' },
    ];
    
    console.log('Testing against expected values...\n');
    
    let passed = 0;
    let failed = 0;
    
    for (const test of tests) {
      const actualCategory = PatternRegistry.categorize(test.unitRef);
      const actualIcon = PatternRegistry.getIcon(test.unitRef);
      
      const categoryMatch = actualCategory === test.expected;
      const iconMatch = actualIcon === test.icon;
      const success = categoryMatch && iconMatch;
      
      if (success) {
        console.log(`✅ ${test.unitRef}`);
        console.log(`   Expected: ${test.expected} ${test.icon}`);
        console.log(`   Got:      ${actualCategory} ${actualIcon}`);
        passed++;
      } else {
        console.log(`❌ ${test.unitRef}`);
        console.log(`   Expected: ${test.expected} ${test.icon}`);
        console.log(`   Got:      ${actualCategory} ${actualIcon}`);
        failed++;
      }
      console.log('');
    }
    
    console.log('═'.repeat(80));
    console.log(`Results: ${passed} passed, ${failed} failed`);
    console.log('═'.repeat(80));
  }

  /**
   * Show all patterns with priorities
   */
  static showPatternPriorities(): void {
    console.log('\n📊 PATTERN PRIORITIES\n');
    PatternRegistry.listPatterns();
  }

  /**
   * Run all tests
   */
  static runAll(): void {
    this.showPatternPriorities();
    this.testCavalryUnits();
    this.testExpectedBehavior();
  }
}

// Auto-export to window for console access
if (typeof window !== 'undefined') {
  (window as any).PatternTester = PatternTester;
  console.log('✅ PatternTester loaded! Use: PatternTester.runAll()');
}

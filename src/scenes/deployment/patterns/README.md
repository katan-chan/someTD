# Pattern System - Unit Categorization

Hệ thống pattern-based để phân loại unit types trong deployment phase.

## 📁 Cấu trúc

```
patterns/
├── ArcherPattern.ts      - 🏹 Units đánh từ xa (archers, bowmen)
├── CavalryPattern.ts     - 🐴 Units cưỡi ngựa nhanh (cavalry, lancers)
├── KnightPattern.ts      - ⚔️ Units melee nặng gần thành (knights, guards)
├── HeroPattern.ts        - 👑 Special heroes có thể đặt mọi nơi
├── MagePattern.ts        - 🔮 Magic users (future use)
├── PatternRegistry.ts    - Central registry quản lý tất cả patterns
└── index.ts             - Export file
```

## 🎯 Cách hoạt động

### 1. Mỗi Pattern là một file riêng

```typescript
export class ArcherPattern {
  static matches(unitRef: string): boolean {
    // Check if unitRef matches this pattern
  }
  
  static getCategory(): UnitCategory {
    // Return category enum
  }
  
  static getIcon(): string {
    // Return emoji icon
  }
  
  static getRules(): string {
    // Return deployment rules
  }
  
  static getPriority(): number {
    // Higher number = check first
  }
}
```

### 2. Pattern Registry quản lý thứ tự check

```typescript
PatternRegistry.patterns = [
  HeroPattern,      // Priority 200 - Check first
  ArcherPattern,    // Priority 100 - Before cavalry
  CavalryPattern,   // Priority 50  - Before knight
  KnightPattern,    // Priority 40  - After cavalry
  MagePattern,      // Priority 30  - Last
];
```

**QUAN TRỌNG**: Thứ tự check theo priority giải quyết conflicts:
- ✅ `cavalry_archer` → Match `ArcherPattern` (priority 100) trước `CavalryPattern` (priority 50)
- ✅ `cavalry_knight` → Match `CavalryPattern` (priority 50) trước `KnightPattern` (priority 40)
- ✅ `hero_tactician` → Match `HeroPattern` (priority 200) trước tất cả

## 🔧 Thêm pattern mới

### Bước 1: Tạo file pattern

```typescript
// patterns/NewPattern.ts
import { UnitCategory } from '../DeploymentTypes';

export class NewPattern {
  static matches(unitRef: string): boolean {
    const ref = unitRef.toLowerCase();
    return ref.includes('newtype');
  }

  static getCategory(): UnitCategory {
    return UnitCategory.NEW_CATEGORY;
  }

  static getIcon(): string {
    return '🆕';
  }

  static getRules(): string {
    return 'Custom deployment rules';
  }

  static getPriority(): number {
    return 60; // Set appropriate priority
  }
}
```

### Bước 2: Register trong PatternRegistry

```typescript
// patterns/PatternRegistry.ts
import { NewPattern } from './NewPattern';

private static patterns = [
  HeroPattern,
  ArcherPattern,
  NewPattern,       // Add here
  CavalryPattern,
  // ...
].sort((a, b) => b.getPriority() - a.getPriority());
```

### Bước 3: Export trong index.ts

```typescript
// patterns/index.ts
export { NewPattern } from './NewPattern';
```

## 🧪 Debug & Testing

### List tất cả patterns

```typescript
import { UnitCategorizer } from './UnitCategorizer';

UnitCategorizer.listPatterns();
// Output:
// 📋 Registered Patterns:
//    👑 HeroPattern (Priority: 200) → hero
//    🏹 ArcherPattern (Priority: 100) → archer
//    🐴 CavalryPattern (Priority: 50) → cavalry
//    ⚔️ KnightPattern (Priority: 40) → knight
//    🔮 MagePattern (Priority: 30) → default
```

### Test một unit cụ thể

```typescript
UnitCategorizer.testUnit('cavalry_archer');
// Output:
// 🧪 Testing "cavalry_archer":
//    ❌ HeroPattern (Priority: 200)
//    ✅ ArcherPattern (Priority: 100)  ← MATCHES FIRST!
//    ✅ CavalryPattern (Priority: 50)
//    ❌ KnightPattern (Priority: 40)
//    ❌ MagePattern (Priority: 30)
```

## ✅ Lợi ích của hệ thống này

1. **Separation of Concerns**: Mỗi pattern một file, dễ quản lý
2. **Priority-based**: Tự động resolve conflicts bằng priority
3. **Easy to extend**: Thêm pattern mới chỉ cần tạo file + register
4. **Testable**: Có thể test từng pattern riêng
5. **Debuggable**: Console logs rõ ràng cho việc debug
6. **Type-safe**: TypeScript đảm bảo structure đúng

## 📊 Current Patterns

| Pattern | Icon | Priority | Zone | Keywords |
|---------|------|----------|------|----------|
| Hero | 👑 | 200 | Mọi nơi | hero, tactician, leader |
| Archer | 🏹 | 100 | Fortress + 1 ring | archer, bow, crossbow |
| Cavalry | 🐴 | 50 | Rings 1-2 outside | cavalry, lancer, horseman |
| Knight | ⚔️ | 40 | Ring 1 only | knight (!cavalry), guard, shield |
| Mage | 🔮 | 30 | Default | mage, wizard, sorcerer |

## 🐛 Troubleshooting

### Problem: Unit được phân loại sai

1. Check console logs: `🔍 PatternRegistry: Categorizing "unit_name"`
2. Xem pattern nào match first: `✅ MATCHED: PatternName`
3. Nếu sai pattern match trước:
   - Tăng priority của pattern đúng
   - Hoặc thêm điều kiện exclude trong pattern sai

### Problem: Unit không match pattern nào

1. Check console: `⚪ NO MATCH: Using DEFAULT category`
2. Thêm keyword vào pattern phù hợp
3. Hoặc tạo pattern mới nếu cần

## 🎮 Example Usage

```typescript
// In DeploymentPhase.ts
const category = UnitCategorizer.categorize('cavalry_knight');
// → Returns UnitCategory.CAVALRY (priority 50 matches first)

const icon = UnitCategorizer.getIconFromRef('cavalry_knight');
// → Returns '🐴'

const zone = zoneCalculator.getZoneForCategory(category);
// → Returns cells in rings 1-2, excluding fortress
```

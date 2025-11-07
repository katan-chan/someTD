// Catalog Loader - Load unit/structure/skill definitions

import { UnitDef, StructureDef, SkillDef } from '../core/Types';

export interface Catalog {
  units: Record<string, UnitDef>;
  structures: Record<string, StructureDef>;
  skills: Record<string, SkillDef>;
}

export class CatalogLoader {
  static async load(url: string): Promise<Catalog> {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to load catalog from ${url}`);
    }
    return await response.json();
  }
}

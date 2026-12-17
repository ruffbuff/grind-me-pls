/**
 * Normalises GGG's skill-tree export (`data.json`) into {@link TreeData}. The only place that knows GGG's quirks,
 * deliberately tolerant of fields that come and go across patches:
 *  - node positions are baked (`node.x`/`node.y`), read as-is;
 *  - edges are split across `in` + `out`, merged here;
 *  - arc geometry lives in a top-level `edges` table;
 *  - attribute choices and the picks of a variant node live in a global `skillOverrides` table;
 *  - ascendancy ids are internal (`Ranger1`), mapped to display names;
 *  - centre/ring dimensions are absent, filled from atlas frame sizes.
 */
import type { TreeData } from '../types.js';
export interface GggTreeJson {
    groups: Record<string, GggGroup>;
    nodes: Record<string, GggNode>;
    classes: GggClass[];
    edges?: GggEdge[];
    skillOverrides?: Record<string, GggSkillOverride>;
    jewelSlots?: (string | number)[];
    min_x: number;
    min_y: number;
    max_x: number;
    max_y: number;
    /** Not in GGG's own export; tree-extractor derives both from GGPK. */
    maxBasicPoints?: number;
    maxWeaponSetPoints?: number;
}
interface GggEdge {
    from: string | number;
    to: string | number;
    orbit?: number;
    orbitX?: number;
    orbitY?: number;
}
interface GggGroup {
    x: number;
    y: number;
    orbits?: number[];
    nodes?: (string | number)[];
}
interface GggNode {
    skill?: number;
    name?: string;
    /** tree-extractor gives the marked-up name apart; GGG's export writes the markup in `name`. */
    nameMarkup?: string;
    icon?: string;
    stats?: string[];
    statsMarkup?: string[];
    x?: number;
    y?: number;
    group?: number;
    orbit?: number;
    orbitIndex?: number;
    in?: (string | number)[];
    out?: (string | number)[];
    isNotable?: boolean;
    isKeystone?: boolean;
    isMastery?: boolean;
    isJewelSocket?: boolean;
    noRadius?: boolean;
    isGenericAttribute?: boolean;
    isAscendancyStart?: boolean;
    isMultipleChoice?: boolean;
    isMultipleChoiceOption?: boolean;
    isMultipleChoiceVariant?: boolean;
    variantEffects?: {
        effect: number | string;
        stats?: string[];
        statsMarkup?: string[];
    }[];
    isFreeAllocate?: boolean;
    containJewelSocket?: boolean;
    applyToArmour?: boolean;
    activeEffectImage?: string;
    ascendancyId?: string;
    classStartIndex?: number[];
    flavourText?: string[] | string;
    recipe?: string[];
    unlockConstraint?: {
        ascendancy?: string;
        nodes?: number[];
    };
}
interface GggSkillOverride {
    id?: string;
    skill?: number;
    name?: string;
    nameMarkup?: string;
    icon?: string;
    stats?: string[];
    statsMarkup?: string[];
    flavourText?: string[] | string;
}
interface GggAscendancy {
    id: string;
    name?: string;
    offsetX?: number;
    offsetY?: number;
    replaces?: string;
    overridePairs?: Record<string | number, number>;
}
interface GggClass {
    name: string;
    base_str: number;
    base_dex: number;
    base_int: number;
    image?: string;
    ascendancies?: GggAscendancy[];
    overridePairs?: Record<string | number, number>;
}
/**
 * @param raw     parsed GGG `data.json`
 * @param version tree/patch version (e.g. "0_5"), not stored in the file
 */
export declare function normalizeGggTree(raw: GggTreeJson, version: string): TreeData;
export {};
//# sourceMappingURL=normalize.d.ts.map
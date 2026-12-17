/**
 * The passive-point side of an allocation, as Path of Building counts it (`PassiveSpec:CountAllocNodes` and the
 * `ExtraPoints` mod): which allocated nodes cost a point, and how many extra points the allocated nodes grant.
 */
import type { TreeData, WeaponSet } from '../types.js';
import type { VariantChoices } from './variants.js';
/** Ascendancy points a character can earn. Not in the game data; PoB hardcodes it too. */
export declare const ASCENDANCY_POINT_LIMIT = 8;
export interface PointUsage {
    /** Main-tree nodes that cost a point: weapon-set nodes included, the class start and free nodes not. */
    main: number;
    /**
     * Basic points spent, PoB's `normalPassives`. A weapon-set point is spent once for a node in every set, so only the
     * most used set is paid from the basic budget: `main` less every set's count but the largest. Compare it with
     * `TreeData.points.basic` plus {@link passivePointBonus}.
     */
    basic: number;
    /**
     * Ascendancy nodes that cost an ascendancy point: neither the ascendancy start nor a multiple-choice option. With
     * `ascendId`, only that ascendancy's nodes (a replacing one counts the nodes it plays on). Compare it with
     * {@link ASCENDANCY_POINT_LIMIT}.
     */
    ascendancy: number;
    /**
     * The nodes counted in `main` that are tagged with each weapon set. PoB also counts free nodes that carry a set
     * (Master at Arms' Weapon Mastery); the game doesn't, and neither does this.
     */
    weaponSets: Record<WeaponSet, number>;
}
/**
 * Counts an allocation's points as PoB's `CountAllocNodes` and `EstimatePlayerProgress` do. Compare `basic` with
 * `TreeData.points.basic` plus {@link passivePointBonus}, each set with `TreeData.points.weaponSet` plus
 * `weaponSetPointBonus`, and `ascendancy` with {@link ASCENDANCY_POINT_LIMIT}.
 */
export declare function pointUsage(data: TreeData, allocation: {
    allocated: readonly number[];
    weaponSets?: Readonly<Record<number, WeaponSet>>;
    ascendId?: string;
}): PointUsage;
/**
 * Passive points the allocated nodes grant ("Grants 4 Passive Skill Points"), read off each node's effective stats, so a
 * variant node speaks through its pick. As PoB's `ExtraPoints`, they raise the main-tree budget.
 */
export declare function passivePointBonus(data: TreeData, allocated: Iterable<number>, variantChoices?: VariantChoices): number;
//# sourceMappingURL=points.d.ts.map
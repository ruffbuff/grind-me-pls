/**
 * What the allocated nodes say about weapon sets, read off their stat lines as PoB's ModParser does: whether a third
 * set exists and how many passive points turn into weapon-set points. A variant node speaks through its pick, so pass
 * the build's `variantChoices` (without them it counts as its first pick).
 */
import type { TreeData, WeaponSet } from '../types.js';
import type { VariantChoices } from './variants.js';
/** Every weapon set, in order. The third exists only with a node that grants it, see {@link weaponSetCount}. */
export declare const WEAPON_SETS: readonly WeaponSet[];
/**
 * How many weapon sets `allocated` gives: 3 while a node granting an additional set is allocated, else 2, as PoB's
 * `GetWeaponSetCount`. The engine never prunes set III nodes when the count drops (neither does PoB): gating the set III
 * paint mode is the caller's call.
 */
export declare function weaponSetCount(data: TreeData, allocated: Iterable<number>, variantChoices?: VariantChoices): 2 | 3;
/**
 * Passive points the allocated nodes turn into weapon-set points ("6 Passive Skill Points become Weapon Set Skill
 * Points"), summed. As in PoB, each set may then hold `maxWeaponSetPoints` plus this many nodes; the basic budget stays
 * as it is, since the most used set is paid from it anyway.
 */
export declare function weaponSetPointBonus(data: TreeData, allocated: Iterable<number>, variantChoices?: VariantChoices): number;
//# sourceMappingURL=weaponSets.d.ts.map
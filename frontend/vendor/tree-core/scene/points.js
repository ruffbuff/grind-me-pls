/**
 * The passive-point side of an allocation, as Path of Building counts it (`PassiveSpec:CountAllocNodes` and the
 * `ExtraPoints` mod): which allocated nodes cost a point, and how many extra points the allocated nodes grant.
 */
import { ascendancyNodeOwner } from './ascendancy.js';
import { effectiveStatLines } from './variants.js';
import { WEAPON_SETS } from './weaponSets.js';
/** PoB's `ExtraPoints` mod: "Grants 4 Passive Skill Points" (Pathfinder's paths, ascendancy point nodes). */
const GRANTS_PASSIVE_POINTS = /^grants (\d+) passive skill points?$/i;
/** Ascendancy points a character can earn. Not in the game data; PoB hardcodes it too. */
export const ASCENDANCY_POINT_LIMIT = 8;
/**
 * Counts an allocation's points as PoB's `CountAllocNodes` and `EstimatePlayerProgress` do. Compare `basic` with
 * `TreeData.points.basic` plus {@link passivePointBonus}, each set with `TreeData.points.weaponSet` plus
 * `weaponSetPointBonus`, and `ascendancy` with {@link ASCENDANCY_POINT_LIMIT}.
 */
export function pointUsage(data, allocation) {
    const usage = { main: 0, basic: 0, ascendancy: 0, weaponSets: Object.fromEntries(WEAPON_SETS.map((set) => [set, 0])) };
    const ascendancyOwner = allocation.ascendId ? ascendancyNodeOwner(data, allocation.ascendId) : undefined;
    for (const id of new Set(allocation.allocated)) {
        const node = data.nodes[id];
        if (!node || node.classesStart?.length || node.isAscendancyStart || node.isFreeAllocate) {
            continue;
        }
        if (node.ascendancyName) {
            const counted = !node.isMultipleChoiceOption && (ascendancyOwner === undefined || node.ascendancyName === ascendancyOwner);
            usage.ascendancy += counted ? 1 : 0;
            continue;
        }
        usage.main++;
        const set = allocation.weaponSets?.[id];
        // Only a node that costs a point counts towards its set, so `main` less the sets never goes below what was spent.
        if (set !== undefined) {
            usage.weaponSets[set]++;
        }
    }
    const setCounts = Object.values(usage.weaponSets);
    usage.basic = usage.main - setCounts.reduce((sum, used) => sum + used, 0) + Math.max(...setCounts);
    return usage;
}
/**
 * Passive points the allocated nodes grant ("Grants 4 Passive Skill Points"), read off each node's effective stats, so a
 * variant node speaks through its pick. As PoB's `ExtraPoints`, they raise the main-tree budget.
 */
export function passivePointBonus(data, allocated, variantChoices) {
    return effectiveStatLines(data, allocated, variantChoices).reduce((sum, line) => sum + Number(GRANTS_PASSIVE_POINTS.exec(line)?.[1] ?? 0), 0);
}
//# sourceMappingURL=points.js.map
/**
 * An item's mods as the tooltip reads them: each looked up by its key, with the values it rolled, and every rolled
 * value summed by stat, as the game sums the stats of an item's mods before it writes or applies them.
 */
import type { ItemTooltipInput, TooltipMod } from './types.js';
/** A mod of the item, looked up, with its values, one per roll. */
export interface ItemMod {
    id: string;
    mod: TooltipMod;
    /** The values it was given; a mod whose every roll is fixed has its own; `null` for a range not rolled, and for a mod with no rolls. */
    values: readonly number[] | null;
    /** Whether it was given values, as against a mod with nothing to roll. */
    rolled: boolean;
}
/** The item's implicit and explicit mods, looked up. */
export interface ItemMods {
    implicits: ItemMod[];
    explicits: ItemMod[];
}
/** What {@link itemMods} reads of the input. */
export type ItemModsInput = Pick<ItemTooltipInput, 'item' | 'mods' | 'implicits' | 'explicits'>;
/**
 * The item's mods, looked up in `mods`. The implicits are the base's own (`item.implicits`) when the input names none.
 *
 * @throws when a mod is not in `mods`, or is given another number of values than it has rolls.
 */
export declare function itemMods({ item, mods, implicits, explicits }: ItemModsInput): ItemMods;
/** The rolled values of `mods` summed by stat, in the order the stats first come. A mod without values adds none. */
export declare function statTotals(mods: readonly ItemMod[]): Map<string, number>;
//# sourceMappingURL=itemMods.d.ts.map
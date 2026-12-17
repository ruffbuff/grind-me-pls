/**
 * An item's properties as its tooltip shows them: the base's defences, damage and spirit with the item's local mods and
 * its quality applied, and what it requires. The stats are GGG's `local_*` ids, which apply to the item itself and not
 * to the character. The formulas and their rounding follow Path of Building (`Classes/Item.lua`, `BuildModList`), which
 * matches the game; where PoB reads a mod by its text, this reads the stat the mod rolls.
 */
import type { ItemFlaskProperties } from './flaskProperties.js';
import type { ItemModsInput } from './itemMods.js';
import type { ItemTooltipInput } from './types.js';
/** A value of the item, and whether its mods or quality change it from the base's: the game draws that one in blue. */
export interface ItemValue {
    value: number;
    modified: boolean;
}
/** Damage from one hit of the weapon, low to high. */
export interface ItemDamage {
    min: number;
    max: number;
    modified: boolean;
}
export type ItemElement = 'fire' | 'cold' | 'lightning';
/** What an item's tooltip shows above its mods. A property the item does not have is `null`. */
export interface ItemProperties {
    physical: ItemDamage | null;
    /** Fire, cold and lightning damage, in that order, each only when the weapon deals it. */
    elemental: (ItemDamage & {
        element: ItemElement;
    })[];
    chaos: ItemDamage | null;
    /** In percent: 5 is 5%. */
    critChance: ItemValue | null;
    attacksPerSecond: ItemValue | null;
    /** In seconds: a crossbow's. */
    reloadTime: ItemValue | null;
    /** In percent: a shield's. */
    block: ItemValue | null;
    armour: ItemValue | null;
    evasion: ItemValue | null;
    energyShield: ItemValue | null;
    ward: ItemValue | null;
    spirit: ItemValue | null;
    /** A flask's or a charm's recovery, duration and charges; `null` on any other item. */
    flask: ItemFlaskProperties | null;
    /** The character level and the attributes the item needs; 0 for none. */
    requirements: {
        level: number;
        str: number;
        dex: number;
        int: number;
    };
}
/** What {@link itemProperties} reads of the tooltip's input. */
export type ItemPropertiesInput = ItemModsInput & Pick<ItemTooltipInput, 'quality' | 'augments' | 'augmentSlots'>;
/**
 * The properties of an item as its tooltip shows them: the base's values with the rolled values of its mods, the stats
 * of its socketed augments and its quality applied. A value differs from the base's when the explicits, the augments or the quality change it; the implicits are the
 * base's own. A mod given no values (its range) changes none of them, unless it has nothing to roll; it still raises
 * the level requirement.
 *
 * @throws as {@link itemMods} does, for a mod it cannot look up.
 */
export declare function itemProperties(input: ItemPropertiesInput): ItemProperties;
//# sourceMappingURL=itemProperties.d.ts.map
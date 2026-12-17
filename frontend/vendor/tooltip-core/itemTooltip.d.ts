/**
 * An item's tooltip, laid out as the game lays it out: in its rarity's frame, the name (a rare's over its base), then
 * the sections, a separator between each: the class line, the quality and the properties; what it requires; the lines
 * of its socketed augments; its implicit mods; its explicit mods; "Corrupted"; a unique's flavour text. Checked against
 * the game's tooltips of normal, magic, rare and unique items: weapons, armour, a shield, a sceptre and belts.
 * The texts are the game's (`ClientStrings`), the mod lines its stat descriptions, rendered at the values the mods rolled
 * and summed by stat, as the game writes an item's mods.
 */
import type { ItemTooltipInput, Tooltip, TooltipData, TooltipRarity } from './types.js';
/** The `ItemFrameType` row each rarity is framed in. */
export declare const RARITY_FRAMES: Readonly<Record<TooltipRarity, string>>;
/**
 * @throws when the data has no frame for the rarity, or lacks a game text the tooltip reads (tooltip data from before
 * item tooltips); as `itemMods` and {@link modLines} do, for a mod it cannot look up or render.
 */
export declare function itemTooltip(input: ItemTooltipInput, data: TooltipData): Tooltip;
//# sourceMappingURL=itemTooltip.d.ts.map
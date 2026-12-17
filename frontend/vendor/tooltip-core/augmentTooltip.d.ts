/**
 * An augment's tooltip (a rune, soul core or idol), laid out as the game lays it out: in the currency frame, the stack
 * size, the type and the limit, then the level it requires, "Socket-bound", the effects, the flavour text and the
 * description, a separator between each. Checked against the game's own tooltips; the texts are the game's
 * (`ClientStrings`). The bonded effects, which the game shows only on the item an augment is socketed in, are added on
 * request, as the game words them there ("Bonded: ...").
 */
import type { AugmentSocket, Tooltip, TooltipAugment, TooltipData } from './types.js';
/** What {@link augmentTooltip} is given: the `kind: 'augment'` input of `buildTooltip`. */
export interface AugmentTooltipInput {
    name: string;
    augment: TooltipAugment;
    socketed?: boolean | AugmentSocket;
    bonded?: boolean;
}
/**
 * An augment's lines in an item's socket: given the item's slots, those for the item only (a line with no slot always
 * shows), every line without them; with `bonded`, the bonded lines under them, each after the game's "Bonded:" label,
 * as an item shows its socketed augment's. Without `withSlot`, each line without its slot ("+14% to Fire Resistance").
 */
export declare function socketedLines(augment: TooltipAugment, slots: readonly string[] | null, bonded: boolean, data: TooltipData, withSlot?: boolean): string[];
/** The stats of `entries` (an augment's `effectStats` or `bondedStats`) an item of `slots` takes, as {@link socketedLines} keeps the lines. */
export declare function slotStats(entries: readonly {
    slot: string;
    stats: {
        stat: string;
        value: number;
    }[];
}[], slots: readonly string[] | null): {
    stat: string;
    value: number;
}[];
/**
 * @throws when the data has no currency frame or lacks a game text the tooltip reads (tooltip data from before
 * augments), or when the augment is an entry of an older rune-extractor, without the fields the tooltip reads.
 */
export declare function augmentTooltip({ name, augment, socketed, bonded }: AugmentTooltipInput, data: TooltipData): Tooltip;
//# sourceMappingURL=augmentTooltip.d.ts.map
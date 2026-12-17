/**
 * A flask's or a charm's properties as its tooltip shows them: the life or mana it recovers over how long, how long a
 * charm lasts, the charges it holds and uses, with its local mods and quality applied. The stats are GGG's `local_*`
 * ids; the formulas follow Path of Building (`Classes/Item.lua`): quality raises a flask's recovery and a charm's
 * duration, not a flask's. The recovery is rounded where Path of Building floors it, as the game's tooltips show.
 */
import type { ItemValue } from './itemProperties.js';
import type { TooltipItem } from './types.js';
/** What a flask's or a charm's tooltip shows above its mods. */
export interface ItemFlaskProperties {
    kind: 'life' | 'mana' | 'charm';
    /** The life or mana a flask recovers over its duration; `null` on a charm. */
    recovery: ItemValue | null;
    /** In seconds: a flask's recovery time, a charm's duration. */
    duration: ItemValue;
    chargesUsed: ItemValue;
    chargesMax: ItemValue;
}
type Totals = ReadonlyMap<string, number>;
/** The flask's or the charm's properties, `null` on any other item; `base` holds the implicits' stats alone. */
export declare function flaskProperties(item: TooltipItem, totals: Totals, base: Totals, quality: number): ItemFlaskProperties | null;
export {};
//# sourceMappingURL=flaskProperties.d.ts.map
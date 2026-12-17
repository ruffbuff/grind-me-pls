/**
 * A gem's tooltip, laid out as poe2db lays it out: the icon by the title, the gem's rows (tier, level, cost, cast time,
 * ...), its description under the separator, the stat lines of each of its skills in the game's order with each stat
 * set under its label, the quality bonus, the flavour text and the game's line on how a gem is used. The rows follow
 * Path of Building's order (`Classes/GemTooltip.lua`); the labels and value templates are the game's own (`ClientStrings`).
 */
import type { Tooltip, TooltipData, TooltipGem, TooltipGemRequirement, TooltipGemScaling, TooltipSupportPanel, TooltipSupportRequirement } from './types.js';
/** What {@link gemTooltip} is given: the `kind: 'gem'` input of `buildTooltip`. */
export interface GemTooltipInput {
    gem: TooltipGem;
    scaling?: TooltipGemScaling;
    requirement?: TooltipGemRequirement;
    level?: number;
    supportPanel?: TooltipSupportPanel;
    supportBrackets?: Partial<TooltipSupportRequirement> | null;
}
export declare function gemTooltip({ gem, scaling, requirement, level, supportPanel, supportBrackets }: GemTooltipInput, data: TooltipData): Tooltip;
//# sourceMappingURL=gemTooltip.d.ts.map
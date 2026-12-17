/**
 * What a node shows under a build: a class or ascendancy override, then an attribute or variant pick. Geometry and kind
 * flags always stay the base node's.
 */
import { activeOverrides } from './ascendancy.js';
import { allocatedVariantOption } from './variants.js';
const ATTRIBUTE_OPTION_NAME = { str: 'Strength', dex: 'Dexterity', int: 'Intelligence' };
/** The attribute option a build assigned to a generic +attribute node, if any. */
export function chosenAttributeOption(node, allocation) {
    if (!node.isAttribute || !node.options) {
        return undefined;
    }
    const choice = allocation?.attributeChoices?.[node.skill];
    if (!choice) {
        return undefined;
    }
    const wanted = ATTRIBUTE_OPTION_NAME[choice];
    return node.options.find((option) => option.name === wanted);
}
/**
 * `node` showing `source`'s name and stat lines: their marked-up forms, its flavour text and its anointment recipe go
 * with them, or none when it has none.
 */
function withText(node, source) {
    const shown = { ...node, name: source.name, stats: source.stats };
    const nameMarkup = 'nameMarkup' in source ? source.nameMarkup : undefined;
    const recipe = 'recipe' in source ? source.recipe : undefined;
    if (source.flavourText) {
        shown.flavourText = source.flavourText;
    }
    else {
        delete shown.flavourText;
    }
    if (nameMarkup) {
        shown.nameMarkup = nameMarkup;
    }
    else {
        delete shown.nameMarkup;
    }
    if (recipe) {
        shown.recipe = recipe;
    }
    else {
        delete shown.recipe;
    }
    if (source.statsMarkup) {
        shown.statsMarkup = source.statsMarkup;
    }
    else {
        delete shown.statsMarkup;
    }
    return shown;
}
function withOverride(data, node, target) {
    const override = target !== undefined ? data.nodes[target] : undefined;
    if (!override) {
        return node;
    }
    // Normalisation fills a missing icon with '': keep the base node's then, or the renderer finds no sprite.
    return { ...withText(node, override), icon: override.icon || node.icon };
}
/** The node a class (or the active ascendancy over the nodes it plays on) shows at this position: the override's name/stats/icon replace the base's, geometry and kind flags stay. */
export function classOverrideNode(data, classId, node, ascendId) {
    return withOverride(data, node, activeOverrides(data, classId, ascendId)(node.skill));
}
/** {@link shownNode} for many nodes of one build: resolves the build's overrides once. */
export function nodeShower(data, allocation) {
    const overrideOf = activeOverrides(data, allocation?.classId, allocation?.ascendId);
    return (node) => {
        const shown = withOverride(data, node, overrideOf(node.skill));
        // A pick wins over the override. A node is either an attribute node or a variant node, never both.
        const pick = chosenAttributeOption(node, allocation) ?? allocatedVariantOption(node, allocation);
        return pick ? { ...withText(shown, pick), icon: pick.icon || shown.icon } : shown;
    };
}
/**
 * The node a build shows at `skill`: the class or ascendancy override (`classId`, `ascendId`), then the Str/Dex/Int
 * pick of an attribute node or the pick of an allocated variant node. Without an allocation, the base node.
 * `undefined` for an unknown id.
 */
export function shownNode(data, skill, allocation) {
    const node = data.nodes[skill];
    return node ? nodeShower(data, allocation)(node) : undefined;
}
/** Nodes that only ever appear as some class's or ascendancy's override of another node. They are never drawn themselves. */
export function overrideTargetIds(data) {
    const targets = new Set();
    for (const cls of data.classes) {
        for (const pairs of [cls.overridePairs, ...cls.ascendancies.map((asc) => asc.overridePairs)]) {
            for (const target of Object.values(pairs ?? {})) {
                targets.add(target);
            }
        }
    }
    return targets;
}
//# sourceMappingURL=shownNode.js.map
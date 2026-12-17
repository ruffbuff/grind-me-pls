/**
 * An item's properties as its tooltip shows them: the base's defences, damage and spirit with the item's local mods and
 * its quality applied, and what it requires. The stats are GGG's `local_*` ids, which apply to the item itself and not
 * to the character. The formulas and their rounding follow Path of Building (`Classes/Item.lua`, `BuildModList`), which
 * matches the game; where PoB reads a mod by its text, this reads the stat the mod rolls.
 */
import { slotStats } from './augmentTooltip.js';
import { flaskProperties } from './flaskProperties.js';
import { itemMods, statTotals } from './itemMods.js';
const ELEMENTS = ['fire', 'cold', 'lightning'];
/** Half away from zero, as PoB's `round` (`floor(v + 0.5)`) for the positive values here. */
const round = (value, decimals = 0) => Math.floor(value * 10 ** decimals + 0.5) / 10 ** decimals;
/** The weapon implicits that give part of its base damage to another type, or add to it, unseen in the tooltip. */
const HIDDEN = 'local_weapon_implicit_hidden_';
const sum = (totals, ...stats) => stats.reduce((total, stat) => total + (totals.get(stat) ?? 0), 0);
const has = (totals, stat) => (totals.get(stat) ?? 0) !== 0;
const scaled = (base, increased, quality = 0) => round(base * (1 + increased / 100) * (1 + quality / 100));
function weaponValues(weapon, totals, quality) {
    // Base damage another type takes from the physical: a quarterstaff's lightning, a dagger's cold.
    const share = (type) => sum(totals, `${HIDDEN}%_base_damage_is_${type}`) / 100;
    const physicalShare = 1 - Math.min([...ELEMENTS, 'chaos'].map(share).reduce((a, b) => a + b, 0), 1);
    const base = (type, end, damage) => Math.floor(damage * share(type)) + sum(totals, `${HIDDEN}added_${end}_${type}_damage`);
    const flat = (type, end) => sum(totals, `local_${end}_added_${type}_damage`);
    const physicalQuality = has(totals, 'local_quality_does_not_increase_damage') ? 0 : quality;
    const physicalIncreased = sum(totals, 'local_physical_damage_+%');
    const physical = (damage, end) => scaled(Math.floor(damage * physicalShare) + flat('physical', end), physicalIncreased, physicalQuality);
    const ends = (type) => [
        base(type, 'minimum', weapon.damageMin) + flat(type, 'minimum'),
        base(type, 'maximum', weapon.damageMax) + flat(type, 'maximum'),
    ];
    const attackSpeed = sum(totals, 'local_attack_speed_+%');
    const attackRate = weapon.attackTime > 0 ? round(1000 / weapon.attackTime, 2) : null;
    return {
        physical: has(totals, 'local_weapon_no_physical_damage')
            ? null
            : [physical(weapon.damageMin, 'minimum'), physical(weapon.damageMax, 'maximum')],
        elemental: { fire: ends('fire'), cold: ends('cold'), lightning: ends('lightning') },
        chaos: ends('chaos'),
        critChance: round((weapon.critical / 100 + sum(totals, 'local_critical_strike_chance') / 100) * (1 + sum(totals, 'local_critical_strike_chance_+%') / 100), 2),
        attacksPerSecond: attackRate === null ? null : round(attackRate * (1 + attackSpeed / 100), 2),
        // Attack speed speeds up reloading too.
        reloadTime: weapon.reloadTime > 0
            ? round(round(weapon.reloadTime / 1000, 2) / (1 + (sum(totals, 'local_reload_speed_+%') + attackSpeed) / 100), 2)
            : null,
    };
}
function values(item, totals, quality) {
    const armour = item.armour ?? { armour: 0, evasion: 0, energyShield: 0, ward: 0, block: 0 };
    const all = 'local_armour_and_evasion_and_energy_shield_+%';
    const noWeapon = {
        physical: null,
        elemental: { fire: [0, 0], cold: [0, 0], lightning: [0, 0] },
        chaos: [0, 0],
        critChance: null,
        attacksPerSecond: null,
        reloadTime: null,
    };
    return {
        ...(item.weapon ? weaponValues(item.weapon, totals, quality) : noWeapon),
        block: Math.floor((armour.block + sum(totals, 'local_additional_block_chance_%')) * (1 + sum(totals, 'local_block_chance_+%') / 100)),
        armour: scaled(armour.armour + sum(totals, 'local_base_physical_damage_reduction_rating'), sum(totals, 'local_physical_damage_reduction_rating_+%', 'local_armour_and_evasion_+%', 'local_armour_and_energy_shield_+%', all), quality),
        evasion: scaled(armour.evasion + sum(totals, 'local_base_evasion_rating'), sum(totals, 'local_evasion_rating_+%', 'local_armour_and_evasion_+%', 'local_evasion_and_energy_shield_+%', all), quality),
        energyShield: has(totals, 'local_hidden_no_energy_shield')
            ? 0
            : scaled(armour.energyShield + sum(totals, 'local_energy_shield'), sum(totals, 'local_energy_shield_+%', 'local_armour_and_energy_shield_+%', 'local_evasion_and_energy_shield_+%', all), quality),
        ward: scaled(armour.ward + sum(totals, 'local_ward'), sum(totals, 'local_ward_+%'), quality),
        spirit: has(totals, 'local_cannot_give_spirit') ? 0 : scaled(item.spirit, sum(totals, 'local_spirit_+%')),
    };
}
/** A value the item has (above 0), marked modified where it differs from the base's. */
function shown(value, base) {
    return value !== null && value > 0 ? { value, modified: value !== base } : null;
}
function damage(ends, base) {
    return ends !== null && ends[0] > 0 && ends[1] > 0
        ? { min: ends[0], max: ends[1], modified: ends[0] !== base?.[0] || ends[1] !== base[1] }
        : null;
}
function requirements(item, levels, totals) {
    if (has(totals, 'local_no_attribute_requirements')) {
        return { level: levelOf(item, levels, totals), str: 0, dex: 0, int: 0 };
    }
    const all = sum(totals, 'local_attribute_requirements_+%');
    const attribute = (base, flat, increased) => Math.floor((base + flat) * (1 + (all + increased) / 100));
    const strAndInt = sum(totals, 'local_strength_and_intelligence_requirement_+');
    return {
        level: levelOf(item, levels, totals),
        str: attribute(item.req.str, sum(totals, 'local_strength_requirement_+') + strAndInt, sum(totals, 'local_strength_requirement_+%')),
        dex: attribute(item.req.dex, sum(totals, 'local_dexterity_requirement_+'), 0),
        int: attribute(item.req.int, sum(totals, 'local_intelligence_requirement_+') + strAndInt, sum(totals, 'local_intelligence_requirement_+%')),
    };
}
/**
 * The base's drop level, raised by each prefix and suffix to four fifths of its level and by each socketed augment to
 * the level it requires, as Path of Building raises it (`Item.lua`): an implicit or a unique's mod does not raise it.
 */
function levelOf(item, { mods, augments }, totals) {
    return Math.max(item.dropLevel, ...mods.map((level) => Math.floor(level * 0.8)), ...augments) + sum(totals, 'local_level_requirement_+');
}
/**
 * The properties of an item as its tooltip shows them: the base's values with the rolled values of its mods, the stats
 * of its socketed augments and its quality applied. A value differs from the base's when the explicits, the augments or the quality change it; the implicits are the
 * base's own. A mod given no values (its range) changes none of them, unless it has nothing to roll; it still raises
 * the level requirement.
 *
 * @throws as {@link itemMods} does, for a mod it cannot look up.
 */
export function itemProperties(input) {
    const { implicits, explicits } = itemMods(input);
    const totals = statTotals([...implicits, ...explicits]);
    // A socketed augment's stats apply as the item's own: a rune's increase to its physical damage. Without the item's
    // slots, only a line that names none: which of a rune's weapon and armour lines the item takes is the slots' to say.
    for (const { augment, bonded = false } of input.augments ?? []) {
        const slots = input.augmentSlots ?? [];
        // An augment of an older rune-extractor has no stats.
        for (const { stat, value } of [...slotStats(augment.effectStats ?? [], slots), ...(bonded ? slotStats(augment.bondedStats ?? [], slots) : [])]) {
            totals.set(stat, (totals.get(stat) ?? 0) + value);
        }
    }
    const quality = input.quality ?? 0;
    const item = values(input.item, totals, quality);
    // The base as it drops, its implicits on it: what the explicits and the quality change is drawn as modified.
    const implicitTotals = statTotals(implicits);
    const base = values(input.item, implicitTotals, 0);
    return {
        physical: damage(item.physical, base.physical),
        elemental: ELEMENTS.flatMap((element) => {
            const ends = damage(item.elemental[element], base.elemental[element]);
            return ends ? [{ ...ends, element }] : [];
        }),
        chaos: damage(item.chaos, base.chaos),
        critChance: shown(item.critChance, base.critChance),
        attacksPerSecond: shown(item.attacksPerSecond, base.attacksPerSecond),
        reloadTime: shown(item.reloadTime, base.reloadTime),
        block: shown(item.block, base.block),
        armour: shown(item.armour, base.armour),
        evasion: shown(item.evasion, base.evasion),
        energyShield: shown(item.energyShield, base.energyShield),
        ward: shown(item.ward, base.ward),
        spirit: shown(item.spirit, base.spirit),
        flask: flaskProperties(input.item, totals, implicitTotals, quality),
        requirements: requirements(input.item, {
            // A prefix or a suffix only, as Path of Building counts them: a base's implicit does not raise it.
            mods: explicits.filter(({ mod }) => mod.generationType === 'Prefix' || mod.generationType === 'Suffix').map(({ mod }) => mod.level),
            augments: (input.augments ?? []).flatMap(({ augment }) => augment.levelRequirement ?? []),
        }, totals),
    };
}
//# sourceMappingURL=itemProperties.js.map
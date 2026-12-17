/**
 * The game's UI texts a tooltip reads, by what they are for. Each value is a `ClientStrings.Id`; the extractor keeps
 * these rows and nothing else.
 */
import type { TooltipData } from './types.js';
export declare const TOOLTIP_STRINGS: {
    readonly level: "Level";
    readonly tier: "Tier";
    readonly requires: "ItemRequirementsLabel";
    readonly supportRequirements: "SupportGemRequirementsLabel";
    readonly str: "SupportGemCountShortStrength";
    readonly dex: "SupportGemCountShortDexterity";
    readonly int: "SupportGemCountShortIntelligence";
    readonly costAndReservationMultiplier: "ItemDisplaySkillGemCostAndReservationMultiplier";
    readonly costMultiplier: "ItemDisplaySkillGemCostMultiplier";
    readonly reservationMultiplier: "ItemDisplaySkillGemReservationMultiplier";
    readonly reservation: "ItemDisplaySkillGemManaReserved";
    readonly supportReservation: "ItemDisplaySkillGemReservationFromSupport";
    readonly spirit: "ItemDisplayGemReservationSpirit";
    readonly cost: "ItemDisplaySkillGemManaCost";
    readonly cooldown: "ItemDisplaySkillGemCooldownTime";
    readonly cooldownValue: "ItemDisplaySkillGemCooldownValue";
    readonly cooldownUses: "ItemDisplaySkillGemCooldownValueCount";
    readonly attackSpeed: "ItemDisplaySkillGemAttackSpeedMultiplier";
    readonly attackTime: "ItemDisplaySkillGemAttackTimeOverride";
    readonly attackDamage: "ItemDisplaySkillGemAttackDamageEffectiveness";
    readonly ofBase: "PercentageOfBase";
    readonly castTime: "ItemDisplaySkillGemCastTime";
    readonly seconds: "ItemDisplaySkillGemCastTimeValue";
    readonly critChance: "ItemDisplaySkillGemCriticalStrikeChance";
    readonly quality: "ItemDescriptionGemQualityStatDivider";
    readonly activeGem: "ItemDescriptionActiveSkillGem";
    readonly supportGem: "ItemDescriptionSupportSkillGem";
    readonly metaGem: "ItemDescriptionMetaSkillGem";
    readonly stackSize: "ItemDisplayStackSize";
    readonly limitedTo: "JewelItemLimit";
    readonly augmentDescription: "ItemDescriptionSoulCore";
    readonly socketBound: "SoulCoreCannotBeRemoved";
    readonly bonded: "ItemDisplayShamanOnly";
    readonly supportable: "SupportGemUtilityPopupTitle";
    readonly unsupportable: "UnsupportableSkills";
    readonly itemQuality: "Quality";
    readonly physicalDamage: "ItemDisplayWeaponPhysicalDamage";
    readonly fireDamage: "ItemDisplayWeaponFireDamage";
    readonly coldDamage: "ItemDisplayWeaponColdDamage";
    readonly lightningDamage: "ItemDisplayWeaponLightningDamage";
    readonly chaosDamage: "ItemDisplayWeaponChaosDamage";
    readonly damageRange: "ItemDisplayWeaponDamageRange";
    readonly weaponCritChance: "ItemDisplayWeaponCriticalStrikeChance";
    readonly attacksPerSecond: "ItemDisplayWeaponAttacksPerSecond";
    readonly reloadTime: "ItemDisplayWeaponReloadTime";
    readonly blockChance: "ItemDisplayShieldBlockChance";
    readonly armour: "ItemDisplayArmourArmour";
    readonly evasion: "ItemDisplayArmourEvasionRating";
    readonly energyShield: "ItemDisplayArmourEnergyShield";
    readonly ward: "ItemDisplayArmourWard";
    readonly spiritValue: "ItemDisplaySpiritValue";
    readonly percentage: "Percentage";
    readonly strength: "StrengthShort";
    readonly dexterity: "DexterityShort";
    readonly intelligence: "IntelligenceShort";
    readonly corrupted: "ItemPopupCorrupted";
    readonly grantedSkill: "ItemDisplayGrantedSkill";
    readonly grantedSkillNoLevel: "ItemDisplayGrantedSkillNoScaling";
    readonly lifeRecovery1: "ItemDisplayFlaskLifeRecovery1Second";
    readonly lifeRecoveryN: "ItemDisplayFlaskLifeRecoveryNSeconds";
    readonly manaRecovery1: "ItemDisplayFlaskManaRecovery1Second";
    readonly manaRecoveryN: "ItemDisplayFlaskManaRecoveryNSeconds";
    readonly lasts1: "ItemDisplayFlaskBuffDuration1Second";
    readonly lastsN: "ItemDisplayFlaskBuffDurationNSeconds";
    readonly chargesUsed1: "ItemDisplayChargesConsumptionOnUse1Charge";
    readonly chargesUsedN: "ItemDisplayChargesConsumptionOnUseNCharges";
    readonly charges1: "ItemDisplayCharges1Charge";
    readonly chargesN: "ItemDisplayChargesNCharges";
    readonly flaskDescription: "ItemDescriptionFlask";
    readonly charmDescription: "ItemDescriptionFlaskUtility1";
    readonly grantedSkillMaxLevel: "ItemDisplayGrantsSkillModified";
    readonly itemLevel: "ItemDisplayStringItemLevel";
    readonly prefix: "UnifiedCraftingCategoryPrefix";
    readonly suffix: "UnifiedCraftingCategorySuffix";
    readonly implicit: "UnifiedCraftingCategoryImplicit";
    readonly unique: "ItemDisplayStringUnique";
};
export type TooltipString = keyof typeof TOOLTIP_STRINGS;
/** Whether the data has the game's text for `name`: tooltip data from before a text was added lacks it. */
export declare function hasClientString(name: TooltipString, data: TooltipData): boolean;
/**
 * The game's text for `name`, its `{0}`, `{1}`, ... filled from `values`, and its doubled braces read as one: the game
 * writes a literal brace as `{{`, so `<underline>{{Level {1} {0}}}` becomes `<underline>{Level 5 Firebolt}`.
 *
 * @throws when the data lacks the text: tooltip data from before gem tooltips.
 */
export declare function clientString(name: TooltipString, data: TooltipData, ...values: string[]): string;
//# sourceMappingURL=strings.d.ts.map
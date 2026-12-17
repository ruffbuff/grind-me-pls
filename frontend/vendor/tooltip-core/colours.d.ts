/** Which colour each part of a tooltip is drawn in. The game's client decides it, not its data. */
/** The colours of a tooltip's parts, as keys of {@link TooltipData.colours}. */
export declare const TOOLTIP_COLOURS: {
    /** A passive node's name. */
    readonly nodeTitle: "skillpopuptitle";
    /** A passive node's stat lines. */
    readonly nodeStats: "magic";
    /** A passive node's flavour text, in italics. */
    readonly nodeFlavour: "unique";
    /** A keyword popup's title. */
    readonly keywordTitle: "skillpopuptitle";
    /**
     * A keyword popup's text. No markup colour of the game's is this one: it is measured from GGG's own web passive tree,
     * and it is the colour of a gem's description too.
     */
    readonly keywordText: "#baad86";
    /**
     * A gem's name. No markup colour of the game's is this one (`gem` and `ItemFrameType` give a darker teal): it is
     * measured from the game's own gem tooltip, as are the gem colours below that are not markup tags.
     */
    readonly gemTitle: "#74cabf";
    /** The label of a gem's row ("Cost: "), its subtitle, and the label of a skill's or a stat set's tab. */
    readonly gemLabel: "#6f9a98";
    /** A gem's further tags and the "Requires: " label. */
    readonly gemTags: "#a19e9d";
    /** The value of a gem's row, and every number of its lines. */
    readonly gemValue: "valuedefault";
    /** The dash of a range, and the game's line on how a gem is used. */
    readonly gemMuted: "default";
    /** A gem's description, in italics: the colour of a keyword popup's text. */
    readonly gemDescription: "#baad86";
    /** A gem's stat lines and quality bonus. */
    readonly gemStats: "magic";
    /** A gem's flavour text, in italics. */
    readonly gemFlavour: "unique";
    /**
     * An augment's row labels ("Stack Size: ", "Limited to: ", "Requires: "), its type and its description. The augment
     * colours are measured from the game's tooltips of runes, soul cores and idols, each the markup colour it matches.
     */
    readonly augmentLabel: "default";
    /** The value of an augment's row ("1/10", "1 Ancient Augment", "Level 60"). */
    readonly augmentValue: "valuedefault";
    /** An augment's "Socket-bound". */
    readonly augmentSocketBound: "enchanted";
    /** An augment's effect lines. */
    readonly augmentEffects: "magic";
    /** An augment's flavour text, in italics. */
    readonly augmentFlavour: "unique";
    /** An augment's description, in italics. */
    readonly augmentDescription: "default";
    /** The title of a support gem's skill box ("Supportable Skills"): the gem's label colour. */
    readonly panelTitle: "#6f9a98";
    /**
     * A skill's name in a support gem's skill box, a further skill under it, and the frame round its icon: `#847b61` in
     * the game's screenshots, the markup colour `bracketvalues`.
     */
    readonly panelSkill: "bracketvalues";
    /** An item's class line and the labels of its rows ("Armour: ", "Requires: "). */
    readonly itemLabel: "default";
    /** The value of an item's row that no mod or quality changes, and what follows "Requires: ". */
    readonly itemValue: "valuedefault";
    /** A requirement the character does not meet. */
    readonly itemUnmet: "unmet";
    /** The value of an item's row that a mod or its quality changes, and its quality. */
    readonly itemAugmented: "augmented";
    /** An item's implicit and explicit mod lines. */
    readonly itemMods: "magic";
    /** The lines of the augments socketed in an item. */
    readonly itemAugments: "enchanted";
    /** An item's "Corrupted". */
    readonly itemCorrupted: "corrupted";
    /** A unique's flavour text, in italics. */
    readonly itemFlavour: "unique";
    /** A flask's or a charm's line on how it is used, in italics. */
    readonly itemDescription: "default";
    /** A weapon's fire, cold and lightning damage, each in its element's colour. */
    readonly itemFire: "fire";
    readonly itemCold: "cold";
    readonly itemLightning: "lightning";
    /** A weapon's chaos damage. */
    readonly itemChaos: "chaos";
};
//# sourceMappingURL=colours.d.ts.map
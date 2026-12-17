/**
 * GGG's text markup in names and stat lines: `[Key|Shown]` and `[Key]` link a keyword popup, `<tag>{text}` styles the
 * text. The player reads the text without it; a tooltip uses it to underline the word and open its popup.
 */
/** The text a player reads: `[ref|display]` -> `display`, `[ref]` -> `ref`, `<tag>{text}` -> `text`. */
export declare function plainText(text: string): string;
/**
 * A name as the player reads it, and as written when it carries markup. `markup` is the marked-up form when the source
 * gives it apart (tree-extractor); without it the name itself may carry the markup (GGG's export).
 */
export declare function markedName(name: string, markup?: string): {
    name: string;
    nameMarkup?: string;
};
/** As {@link markedName}, for stat lines: the shown lines, and the written ones when a line carries markup. */
export declare function markedStats(stats: string[] | undefined, markup?: string[]): {
    stats: string[];
    statsMarkup?: string[];
};
//# sourceMappingURL=markup.d.ts.map
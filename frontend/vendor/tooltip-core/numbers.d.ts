/**
 * The numbers of a gem tooltip's lines, picked out the way the game draws its values: each number in the value colour,
 * a range `(8-81)` with its dash drawn as an em dash in the muted colour. The text around them keeps its own colour.
 */
import type { Line } from './types.js';
export interface NumberColours {
    value: string;
    dash: string;
}
/** The line with every number of its plain runs split out; a linked word and an inline image stay as they are. */
export declare function pickNumbers(line: Line, colours: NumberColours): Line;
//# sourceMappingURL=numbers.d.ts.map
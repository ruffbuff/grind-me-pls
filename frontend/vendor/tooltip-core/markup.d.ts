/**
 * Reads the game's text markup into styled runs: `[Key|Shown]` and `[Key]` link a keyword popup, `<tag>{text}` colours
 * or styles the text inside (tags nest), `<rgb(r,g,b)>{text}` spells the colour out. A font tag (`<font:'fontin'>{...}`)
 * leaves the text as it is, the font is the renderer's. An inline image (`<<support_context_spell>>`) becomes a run with
 * the image's sprite, or is left out when the data has no image for it.
 */
import type { Line, Span, TooltipData } from './types.js';
type Style = Omit<Span, 'text' | 'keyword'>;
/** Splits on line breaks (a CRLF counts as one) and reads each line in `colour`, plus any `style` flags. */
export declare function markupLines(text: string, colour: string, data: TooltipData, style?: Omit<Style, 'colour'>): Line[];
/** A whole text in one colour, its lines joined: a label, a value, a tag list. */
export declare function markupInline(text: string, colour: string, data: TooltipData): Line;
export {};
//# sourceMappingURL=markup.d.ts.map
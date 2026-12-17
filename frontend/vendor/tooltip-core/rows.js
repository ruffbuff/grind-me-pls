/** A tooltip's "Label: value" row, shared by the kinds that draw one. */
import { markupInline } from './markup.js';
/** "Label: value", the label in `labelColour`, the value in `valueColour`, each with its keyword links. */
export function labelledRow(label, value, labelColour, valueColour, data) {
    return [...markupInline(label, labelColour, data), ...markupInline(value, valueColour, data)];
}
//# sourceMappingURL=rows.js.map
/**
 * Builds a tooltip from what it is given. The layout follows the game: which header a node kind draws, which colour each
 * part is in. The game's client decides these, not its data, so they are set here and checked against the game.
 */
import type { NodeKind } from '@poe2-toolkit/tree-core';
import type { PassiveFrame, Tooltip, TooltipData, TooltipInput } from './types.js';
/**
 * The header each node kind draws. Normal, notable, keystone and jewel sockets have art of their own; an ascendancy node
 * draws the notable or normal header (checked in game), everything else the normal one.
 */
export declare const NODE_FRAMES: Readonly<Record<NodeKind, PassiveFrame>>;
/**
 * The tooltip for a passive tree node, a gem, an augment, an item or a keyword popup. A linked word in it carries the key of its popup
 * ({@link Span.keyword}): `buildTooltip({ kind: 'keyword', id })` builds that one the same way.
 *
 * @throws when a keyword id is not in `data.keywords`, when a gem's or an augment's tooltip needs a game text
 * `data.strings` lacks, when an augment's or an item's needs a frame `data.frames` lacks, or when an item names a mod
 * its `mods` lack or gives one values without the `descriptions` to render them.
 */
export declare function buildTooltip(input: TooltipInput, data: TooltipData): Tooltip;
//# sourceMappingURL=buildTooltip.d.ts.map
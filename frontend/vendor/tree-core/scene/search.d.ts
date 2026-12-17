/** Node search by name or stat text, under the tree's rules for what can be a hit. */
import type { BuildAllocation, TreeData } from '../types.js';
/**
 * Nodes whose shown name or a shown stat line passes `matches`. How a query becomes the predicate (substring, regex,
 * minimum length) is up to the caller. A node matches on what the build shows ({@link shownNode}), and only a node on
 * screen can match: no override target, no class start or locked node, and of the ascendancy nodes only those of the
 * active disc (`allocation.ascendId`, a replacing ascendancy resolved to the disc it plays on).
 */
export declare function searchNodes(data: TreeData, matches: (text: string) => boolean, allocation?: BuildAllocation): Set<number>;
//# sourceMappingURL=search.d.ts.map
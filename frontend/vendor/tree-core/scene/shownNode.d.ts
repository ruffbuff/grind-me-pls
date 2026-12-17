/**
 * What a node shows under a build: a class or ascendancy override, then an attribute or variant pick. Geometry and kind
 * flags always stay the base node's.
 */
import type { BuildAllocation, NodeOption, TreeData, TreeNode } from '../types.js';
/** The attribute option a build assigned to a generic +attribute node, if any. */
export declare function chosenAttributeOption(node: TreeNode, allocation: BuildAllocation | undefined): NodeOption | undefined;
/** The node a class (or the active ascendancy over the nodes it plays on) shows at this position: the override's name/stats/icon replace the base's, geometry and kind flags stay. */
export declare function classOverrideNode(data: TreeData, classId: number | null | undefined, node: TreeNode, ascendId?: string | null): TreeNode;
/** {@link shownNode} for many nodes of one build: resolves the build's overrides once. */
export declare function nodeShower(data: TreeData, allocation: BuildAllocation | undefined): (node: TreeNode) => TreeNode;
/**
 * The node a build shows at `skill`: the class or ascendancy override (`classId`, `ascendId`), then the Str/Dex/Int
 * pick of an attribute node or the pick of an allocated variant node. Without an allocation, the base node.
 * `undefined` for an unknown id.
 */
export declare function shownNode(data: TreeData, skill: number, allocation?: BuildAllocation): TreeNode | undefined;
/** Nodes that only ever appear as some class's or ascendancy's override of another node. They are never drawn themselves. */
export declare function overrideTargetIds(data: TreeData): Set<number>;
//# sourceMappingURL=shownNode.d.ts.map
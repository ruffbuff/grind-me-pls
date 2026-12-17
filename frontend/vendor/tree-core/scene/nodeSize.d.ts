/** Node classification and world sizes. GGG ships none, so they follow PoB's `GetNodeTargetSize` cascade (first match wins); in PoE2 they are world units directly. */
import type { NodeKind, TreeNode } from '../types.js';
export interface NodeSize {
    icon: number;
    overlay: number;
    effect: number;
}
/** The flags {@link classifyNode} reads: a whole {@link TreeNode}, or only these, for a node known outside the tree. */
export type NodeKindFlags = Pick<TreeNode, 'isAscendancyStart' | 'ascendancyName' | 'isJewelSocket' | 'isNotable' | 'isMastery' | 'isKeystone' | 'classesStart' | 'isAttribute'>;
export declare function classifyNode(node: NodeKindFlags): NodeKind;
export declare function nodeTargetSize(node: TreeNode): NodeSize;
//# sourceMappingURL=nodeSize.d.ts.map
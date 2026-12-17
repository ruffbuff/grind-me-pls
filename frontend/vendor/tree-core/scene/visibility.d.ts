/** Which nodes a build's scene draws. Shared by {@link buildScene} and node search, so a search never hits a node that is not on screen. */
import type { BuildAllocation, TreeData, TreeNode } from '../types.js';
export interface SceneVisibility {
    /** The allocated ids plus the active ascendancy's start node, which counts as allocated. */
    allocated: Set<number>;
    /** False for nodes without a group (nothing to place them by), class starts, hidden sockets and conditional nodes still locked. */
    isDrawn: (node: TreeNode) => boolean;
}
export declare function sceneVisibility(data: TreeData, allocation: BuildAllocation | undefined): SceneVisibility;
//# sourceMappingURL=visibility.d.ts.map
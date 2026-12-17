/** World-space bounding boxes to frame the view on a build's allocation, a single class's region or a set of nodes. */
import type { Scene, WorldRect } from '../types.js';
/** Allocated main-tree nodes (ascendancy nodes excluded). `null` when nothing is allocated. */
export declare function allocatedBounds(scene: Scene): WorldRect | null;
/** Allocated bounds grown to include the hub, or the class portrait falls off-screen on a fresh import. `null` when nothing main-tree is allocated. */
export declare function allocatedBoundsWithCentre(scene: Scene): WorldRect | null;
/** World bounds of the centre hub, its ring art included. */
export declare function hubBounds(scene: Scene): WorldRect;
/** Tree sector of one class: a main node belongs to the class whose rim direction (`ClassAnchor.startAngle`) is closest to its bearing. `null` for an unknown class or empty sector. */
export declare function classBounds(scene: Scene, classId: number): WorldRect | null;
export interface NodeBoundsOptions {
    /** World units added on every side. Default 0. */
    padding?: number;
    /** Active ascendancy id: its disc's nodes count at their relocated hub position. Other ascendancy nodes never count. */
    ascendancy?: string;
}
/**
 * Box around the given nodes, e.g. to focus the view on a search hit or a selection. Ascendancy nodes count only on
 * the active disc, shifted into the hub as the renderer draws it. `null` when none of the ids is in the scene.
 */
export declare function nodeBounds(scene: Scene, skills: Iterable<number>, options?: NodeBoundsOptions): WorldRect | null;
//# sourceMappingURL=framing.d.ts.map
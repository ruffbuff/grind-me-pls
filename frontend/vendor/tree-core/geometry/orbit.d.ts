/**
 * Node positions are baked by GGG (`x`/`y`), so the engine reads them directly. Convention (as GGG and PoB): angle 0 points
 * up and increases clockwise, `x = group.x + radius * sin(angle)`, `y = group.y - radius * cos(angle)`.
 */
import type { Point, TreeData } from '../types.js';
/** Throws if the node is missing. */
export declare function nodePosition(data: TreeData, skill: number): Point;
//# sourceMappingURL=orbit.d.ts.map
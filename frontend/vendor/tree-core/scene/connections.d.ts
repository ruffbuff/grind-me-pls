/**
 * Connection geometry: a straight line, or an arc following an orbit. With GGG's `arcCentre` the edge is the minor arc
 * around it, otherwise a line. No centre is guessed: the extractor takes every arc from the .psg.
 */
import type { PlacedConnection, Point, TreeData } from '../types.js';
export declare function placeConnection(data: TreeData, fromSkill: number, toSkill: number, arcCentre?: Point | undefined, active?: boolean, arcOrbit?: number): PlacedConnection;
//# sourceMappingURL=connections.d.ts.map
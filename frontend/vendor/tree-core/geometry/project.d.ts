/** World <-> screen projection and hit-testing. */
import type { Point, Scene, ScreenScene, Size, Viewport } from '../types.js';
export declare function projectPoint(viewport: Viewport, p: Point): Point;
export declare function screenToWorld(viewport: Viewport, sx: number, sy: number): Point;
export declare function project(scene: Scene, viewport: Viewport, size: Size): ScreenScene;
/** Closest node whose footprint contains the point (topmost on overlap), or null. */
export declare function nodeAt(scene: Scene, viewport: Viewport, sx: number, sy: number): number | null;
//# sourceMappingURL=project.d.ts.map
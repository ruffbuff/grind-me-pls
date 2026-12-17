/** Where the active ascendancy disc is drawn. Its nodes sit far out in world space and are shown shifted into the hub. */
import type { Point, Scene } from '../types.js';
/** The ascendancy whose nodes the active disc shows, as tagged on scene nodes: the replaced one (Abyssal Lich -> Lich) or itself. */
export declare function ascendancyDiscOwner(scene: Scene, activeAscendancy: string | undefined): string | undefined;
/** World offset that relocates the active disc into the hub, or null. Overlays over its nodes must carry the same shift. */
export declare function ascendancyOffset(scene: Scene, activeAscendancy: string | undefined): Point | null;
//# sourceMappingURL=ascendancyDisc.d.ts.map
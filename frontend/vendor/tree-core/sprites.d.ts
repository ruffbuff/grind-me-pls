/** Builds the renderer's {@link SpriteManifest} from atlas frame maps in the shape tree-extractor writes them. */
import type { SpriteManifest } from './types.js';
/** One atlas's frame map: `frames[key] = { frame: { x, y, w, h } }`, as tree-extractor packs it. Structural, so core needs no extractor import. */
export interface AtlasFrameMap {
    frames: Record<string, {
        frame: {
            x: number;
            y: number;
            w: number;
            h: number;
        };
    }>;
}
/**
 * Flattens frame maps keyed by atlas name into one manifest, each frame tagged with its atlas. Keys are kept as they
 * are. A key found in more than one atlas keeps the last one in the input's order.
 */
export declare function spriteManifest(atlases: Record<string, AtlasFrameMap>): SpriteManifest;
//# sourceMappingURL=sprites.d.ts.map
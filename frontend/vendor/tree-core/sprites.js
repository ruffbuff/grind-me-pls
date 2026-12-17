/** Builds the renderer's {@link SpriteManifest} from atlas frame maps in the shape tree-extractor writes them. */
/**
 * Flattens frame maps keyed by atlas name into one manifest, each frame tagged with its atlas. Keys are kept as they
 * are. A key found in more than one atlas keeps the last one in the input's order.
 */
export function spriteManifest(atlases) {
    const frames = {};
    for (const [atlas, map] of Object.entries(atlases)) {
        for (const [key, { frame }] of Object.entries(map.frames)) {
            frames[key] = { atlas, x: frame.x, y: frame.y, w: frame.w, h: frame.h };
        }
    }
    return { frames };
}
//# sourceMappingURL=sprites.js.map
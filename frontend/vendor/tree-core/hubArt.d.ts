/**
 * Names of the centre art tree-extractor writes (`centre/<name>.png`): a portrait per class and per released
 * ascendancy, and the hub's two ring sprites. The extractor names its files with these, so a consumer and the
 * extractor can't drift apart.
 */
import type { TreeData } from './types.js';
/** The hub's ring sprites: the static ornate frame and the gold ring turned onto the active class. */
export declare const HUB_RING_ART: {
    readonly static: "ring-static";
    readonly active: "ring-active";
};
/** File name of a class's portrait. */
export declare function classPortraitArt(className: string): string;
/** File name of an ascendancy's portrait, from its display name. */
export declare function ascendancyPortraitArt(ascendancyName: string): string;
/** The three images a hub shows, by their names in tree-extractor's `centre/`. */
export interface HubArt {
    portrait: string;
    ringStatic: string;
    ringActive: string;
}
/**
 * The centre art a build shows: its ascendancy's portrait, or its class's when it has no ascendancy (or one the
 * class does not have), and the two rings. Null for a class the data does not have.
 *
 * @param ascendancy - The build's ascendancy key, {@link AscendancyDef.id}.
 */
export declare function hubArt(data: TreeData, classId: number, ascendancy?: string): HubArt | null;
//# sourceMappingURL=hubArt.d.ts.map
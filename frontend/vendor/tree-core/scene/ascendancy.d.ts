/** Ascendancy lookups. One ascendancy can replace another and play on its disc (GGG `replaces`), so every "node belongs to the active ascendancy" check goes through {@link ascendancyNodeOwner}. */
import type { AscendancyDef, TreeData } from '../types.js';
export declare function findAscendancy(data: TreeData, ascendancy: string): AscendancyDef | undefined;
/** The ascendancy whose nodes `ascendancy` plays on (the replaced one, or itself). Compare a node's `ascendancyName` against this. */
export declare function ascendancyNodeOwner(data: TreeData, ascendancy: string): string;
/** The ascendancy wins over the class, and only an ascendancy of the active class counts (a stale `ascendId` from another class lends nothing). */
export declare function activeOverrides(data: TreeData, classId: number | null | undefined, ascendId?: string | null): (skill: number) => number | undefined;
//# sourceMappingURL=ascendancy.d.ts.map
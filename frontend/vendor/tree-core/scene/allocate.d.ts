/**
 * Interactive allocation, modelled on Path of Building's PassiveSpec: a click allocates the shortest path to a node or
 * removes a node with what depended on it, and after every change whatever lost its connection to a start is pruned.
 * Pure graph logic, the page owns the state.
 *
 * The rules, each named after the PoB function it follows:
 * - Connectivity (`FindStartFromNode`, `CanPathThroughAllocMode`): a basic node reaches a start through basic nodes
 *   alone, a weapon-set node through basic nodes and its own set. Unlock constraints don't matter here.
 * - Starts: the class start; for ascendancy nodes their ascendancy's start; for the main tree also an allocated
 *   ascendancy node that links into it (0.5's "Path of the Warrior") or opens another class's start (1.0's picked
 *   Pathfinder path, PoB's `AlternateClassStart`). Free nodes (`isFreeAllocate`) always stay.
 * - Pruning (`BuildAllDependsAndPaths`): every allocated node that is not connected goes, after every change.
 * - Removal (`DeallocNode`): the node, the conditional nodes it helps unlock, then the pruning above.
 * - Allocation (`BuildNodePathsToRootNodes`, `GetEffectiveAllocationPath`): the shortest path from any allocated node
 *   the paint mode may root at, never entering a locked conditional node. A basic path may root at a weapon-set node:
 *   that set's branch back to the basic tree is promoted to basic. Keystones, jewel sockets and ascendancy nodes are
 *   always basic: a set path never steps on an unallocated keystone or socket nor ends on one, so a set click on a
 *   socket allocates nothing (PoB's `isUnallocGlobalNode`, since its #2624).
 * - Multiple choice (`AllocNode`): allocating an option drops its allocated siblings.
 */
import type { AllocMode, BuildAllocation, TreeData, TreeNode, WeaponSet } from '../types.js';
import type { VariantChoices } from './variants.js';
export type TreeGraph = Map<number, Set<number>>;
export interface WeaponSetAllocation {
    allocated: number[];
    weaponSets: Record<number, WeaponSet>;
    /** Picks of the allocated variant nodes, see {@link BuildAllocation.variantChoices}. Kept only for allocated nodes. */
    variantChoices?: Record<number, number>;
}
type WeaponSets = Readonly<Record<number, WeaponSet>>;
/** Switching class must deactivate everything (the old tree and ascendancy are meaningless under a new start). */
export declare function freshAllocation(classId: number): BuildAllocation;
/**
 * Whether a conditional node (GGG `unlockConstraint`) is open: ALL its unlock nodes are allocated, as in PoB's
 * checkUnlockConstraints. One without unlock nodes never opens. Every other node is always open. Some 1.0 nodes unlock
 * on a variant pick rather than a node: pass `allocated` through {@link withVariantPicks} for those.
 */
export declare function isUnlocked(node: TreeNode, allocated: ReadonlySet<number>): boolean;
/**
 * Undirected adjacency of walkable main-tree nodes. Class-start edges are kept (unlike in the drawn scene) so paths can
 * root there. Conditional nodes join once `allocated` unlocks them; without it they stay out. The functions below add
 * what a graph lacks and block what got locked since, so a caller may keep one graph per class.
 */
export declare function buildTreeGraph(data: TreeData, activeStart?: number, allocated?: ReadonlySet<number>): TreeGraph;
/** Self-contained subgraph of one ascendancy (start node as root): ascendancy points are separate from the main tree. */
export declare function buildAscendancyGraph(data: TreeData, ascendancy: string): TreeGraph;
/** The pathing root of an ascendancy panel, or undefined when the data has none. */
export declare function ascendancyStartNode(data: TreeData, ascendancy: string): number | undefined;
/** BFS path from any of `sources` to `target`, excluding the sources, including the target. `[]` if the target is a source, `null` if unreachable. `blocked` nodes are never traversed. */
export declare function pathToNode(graph: TreeGraph, sources: ReadonlySet<number>, target: number, blocked?: ReadonlySet<number>): number[] | null;
/** Nodes of `allowed` connected to `roots` through `allowed` nodes (the roots themselves excluded). */
export declare function reachable(graph: TreeGraph, roots: Iterable<number>, allowed: ReadonlySet<number>): Set<number>;
/** Everything a click changes, for a hover preview: see {@link allocationOutcome} and {@link ascendancyOutcome}. */
export interface AllocationOutcome {
    /** New nodes, in path order. */
    add: number[];
    /** Allocated nodes the click drops: sibling choices, what depended on a removed node, anything unconnected. */
    remove: number[];
    /** Weapon-set nodes a basic path roots on, which turn basic. */
    promote: number[];
}
/**
 * What a click on the unallocated main-tree `target` does in paint `mode`, or `null` when it changes nothing (an
 * allocated target is a removal: see {@link weaponSetRemovalSet}). Exactly what {@link toggleAllocationInMode} does,
 * so a hover preview can show it: a keystone or jewel socket the click would prune at once (on a weapon-set branch)
 * is not in `add`, and a click that adds nothing may still `remove` a stale import's unconnected nodes.
 */
export declare function allocationOutcome(data: TreeData, startNode: number, current: WeaponSetAllocation, target: number, mode: AllocMode, graph?: TreeGraph): AllocationOutcome | null;
/** The nodes a click on the unallocated `target` adds: {@link allocationOutcome}'s `add`, or `null` when there are none. */
export declare function allocationPath(data: TreeData, startNode: number, current: WeaponSetAllocation, target: number, mode: AllocMode, graph?: TreeGraph): number[] | null;
/**
 * What a click on `target` in `ascendancy`'s panel does, an allocation or a removal alike, or `null` when it changes
 * nothing. Exactly what {@link toggleAscendancyAllocation} does, so `remove` lists the main-tree nodes that go with an
 * ascendancy node too (the Oracle's unlocked cluster, what a Pathfinder path connected).
 */
export declare function ascendancyOutcome(data: TreeData, ascendancy: string, current: WeaponSetAllocation, target: number, mainStart: number, graph?: TreeGraph): AllocationOutcome | null;
/**
 * What a click on the allocated main-tree `target` removes under weapon-set rules, given the main-tree `graph` and the
 * class start as `startNode`: the target, the conditional nodes it helps
 * unlock, and every node then left unconnected (PoB prunes those after any change, so a stale import goes too).
 * Exposed so the hover preview shows exactly what a click removes. Pass the build's `variantChoices` when a variant
 * pick roots main-tree nodes (a Pathfinder path); without them an allocated variant node counts as its first pick.
 */
export declare function weaponSetRemovalSet(graph: TreeGraph, startNode: number, allocated: ReadonlySet<number>, weaponSets: WeaponSets, target: number, data: TreeData, variantChoices?: VariantChoices): Set<number>;
/** {@link weaponSetRemovalSet} for an allocation without weapon sets. Pass the build's `variantChoices` as it says. */
export declare function removalSet(graph: TreeGraph, startNode: number, allocated: ReadonlySet<number>, target: number, data: TreeData, variantChoices?: VariantChoices): Set<number>;
/**
 * `current` cut down to what stays connected under PoB's rules (see the module doc), or `current` itself when it all
 * holds: what any click prunes first. For checking an allocation outside the editor, such as a build carried over to a
 * new patch. Unlike reachability over {@link buildTreeGraph}, which leaves other classes' starts out, it roots main-tree
 * paths at the class start a picked Pathfinder path opens. `startNode` and `graph` as for {@link toggleAllocationInMode}.
 */
export declare function pruneAllocation(data: TreeData, startNode: number, current: WeaponSetAllocation, graph?: TreeGraph): WeaponSetAllocation;
/**
 * Toggles a main-tree node in a paint mode (0 basic, 1-3 weapon set I-III): removes an allocated one (see
 * {@link weaponSetRemovalSet}) or allocates the path to it (see {@link allocationOutcome}), tagging the new nodes with
 * the mode. Ascendancy nodes go through {@link toggleAscendancyAllocation}, which knows the active ascendancy. Pass the
 * class start as `startNode`, and a prebuilt `graph` to avoid recomputing it. The caller owns the point budget.
 */
export declare function toggleAllocationInMode(data: TreeData, startNode: number, current: WeaponSetAllocation, target: number, mode: AllocMode, graph?: TreeGraph): WeaponSetAllocation;
/**
 * {@link toggleAllocationInMode} for an allocation without weapon sets. Returns the new ids (start implicit). Pass the
 * build's `variantChoices` when it has picks: without them every allocated variant node counts as its first pick.
 */
export declare function toggleAllocation(data: TreeData, startNode: number, allocated: ReadonlySet<number>, target: number, graph?: TreeGraph, variantChoices?: VariantChoices): number[];
/**
 * Toggles a node of `ascendancy`'s panel; a node of any other ascendancy is left alone. Removing one also drops the
 * main-tree nodes that depended on it: conditional nodes it helps unlock and what Pathfinder's paths connected.
 * `mainStart` is the class start and `graph` the main-tree graph, as for {@link toggleAllocationInMode}.
 */
export declare function toggleAscendancyAllocation(data: TreeData, ascendancy: string, current: WeaponSetAllocation, target: number, mainStart: number, graph?: TreeGraph): WeaponSetAllocation;
/**
 * Drops every allocated node of `ascendancy` and what depended on them, as {@link toggleAscendancyAllocation} does. Called
 * with the OLD ascendancy before activating a new one. Unlike PoB, which keeps a conditional node the old ascendancy
 * unlocked (hidden, yet allocated), this drops it.
 */
export declare function clearAscendancyAllocation(data: TreeData, current: WeaponSetAllocation, ascendancy: string, mainStart: number): WeaponSetAllocation;
/**
 * Picks `effect` (one of its `options`) for the variant node `node`, then prunes what the old pick rooted: a Pathfinder
 * path's main-tree nodes go when another path is picked, as PoB's `SwitchVariantNode` + rebuild does. `node` must be
 * allocated (it starts on its first pick); anything else changes nothing. `mainStart` and `graph` as for
 * {@link toggleAllocationInMode}.
 */
export declare function chooseVariant(data: TreeData, current: WeaponSetAllocation, node: number, effect: number, mainStart: number, graph?: TreeGraph): WeaponSetAllocation;
export {};
//# sourceMappingURL=allocate.d.ts.map
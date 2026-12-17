/**
 * 1.0 variant nodes (Pathfinder's "Path Seeker", Infernal Covenant, ...): one node whose effect the player picks among
 * its {@link TreeNode.options}. As in PoB, an allocated variant node without a pick takes the first one.
 */
import type { BuildAllocation, NodeOption, TreeData, TreeNode } from '../types.js';
/** Node id -> skill id of the picked variant effect. */
export type VariantChoices = Readonly<Record<number, number>>;
/**
 * The variant a variant node shows: the picked one, else the first while the node is allocated (PoB picks it on
 * allocation), else none, so an unallocated node shows itself.
 */
export declare function chosenVariantOption(node: TreeNode, choices: VariantChoices | undefined, allocated: boolean): NodeOption | undefined;
/** An allocated node's stat lines: a variant node's pick (else its first option), any other node its own. */
export declare function effectiveStats(node: TreeNode, choices: VariantChoices | undefined): string[];
/** The effective stat lines of the allocated nodes (each counted once), a multi-line stat split into its lines and trimmed. */
export declare function effectiveStatLines(data: TreeData, allocated: Iterable<number>, choices?: VariantChoices): string[];
/** The skill id an allocated variant node counts as: its pick, else its first option. Undefined for any other node. */
export declare function effectivePick(data: TreeData, id: number, choices: VariantChoices | undefined): number | undefined;
/**
 * `allocated` plus the effective pick of each of its variant nodes: what an unlock constraint checks, since 1.0 gates
 * nodes behind a pick (Lessons in War's conduits unlock on Redblade, Mutewind or Brinerot, not on the node itself).
 */
export declare function withVariantPicks(data: TreeData, allocated: Iterable<number>, choices: VariantChoices | undefined): Set<number>;
/** {@link chosenVariantOption} for a node of `allocation`. */
export declare function allocatedVariantOption(node: TreeNode, allocation: BuildAllocation | undefined): NodeOption | undefined;
/**
 * Class starts the allocated nodes open to pathing ("Can Allocate Passive Skills from the Warrior's starting point"),
 * read off each node's effective stats: a variant node's pick, else its own lines.
 */
export declare function alternateClassStarts(data: TreeData, allocated: Iterable<number>, choices: VariantChoices | undefined): number[];
//# sourceMappingURL=variants.d.ts.map
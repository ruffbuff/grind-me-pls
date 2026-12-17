/**
 * The classes a player can pick and their ascendancies, as a small catalog: what a class or ascendancy picker, a
 * label or a portrait gallery needs, without the rest of the tree. tree-extractor writes it as `classes.json`, so a
 * page or a server in any language gets it without loading the tree; with the tree loaded, `classCatalog` gives the
 * same shape.
 */
import { ascendancyPortraitArt, classPortraitArt } from './hubArt.js';
/**
 * Whether a player can pick the class. GGG still ships PoE1 placeholder classes (Marauder and Templar in 1.0): they
 * share a start node with a real class but have no ascendancies.
 */
export function isPlayableClass(cls) {
    return cls.ascendancies.length > 0;
}
/** The playable classes in the data's order, each with its released ascendancies. */
export function classCatalog(data) {
    return data.classes.filter(isPlayableClass).map((cls) => ({
        id: cls.id,
        name: cls.name,
        portrait: classPortraitArt(cls.name),
        ascendancies: cls.ascendancies.map((asc) => ({
            id: asc.id,
            name: asc.name,
            internalId: asc.internalId,
            ...(asc.replaces !== undefined ? { replaces: asc.replaces } : {}),
            portrait: ascendancyPortraitArt(asc.name),
        })),
    }));
}
//# sourceMappingURL=classCatalog.js.map
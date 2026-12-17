// Камни и поддержки PoE2 по официальному патчу: данные для тултипов камней (как в игре).
// Результат в frontend/gem-assets (игровые данные, в git не попадают).
import { createCdnSource, exportTables } from '@poe2-toolkit/ggpk';
import { currentPatch } from '@poe2-toolkit/patch-version';
import { GGPK_COLUMNS, extractGems } from '@poe2-toolkit/gem-extractor';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const OUT = join(import.meta.dirname, '..', '..', 'frontend', 'gem-assets');
const patch = await currentPatch();
console.log('patch', patch);
const tablesDir = './tables/English';
const cacheDir = './.cache';
await exportTables({ patch, tables: GGPK_COLUMNS, tablesDir, cacheDir });
const source = await createCdnSource({ patch, tablesDir, cacheDir });
const { data } = await extractGems(source);
await mkdir(OUT, { recursive: true });
await writeFile(join(OUT, 'gems.json'), JSON.stringify(data));
await writeFile(join(OUT, 'report.json'), JSON.stringify({ patch, gems: Object.keys(data.gems).length, requirements: Object.keys(data.requirements).length, scaling: Object.keys(data.scaling).length }, null, 2));
console.log('gems', Object.keys(data.gems).length, 'requirements', Object.keys(data.requirements).length, 'scaling', Object.keys(data.scaling).length);

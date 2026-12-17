// Предметы и моды PoE2 по официальному патчу для тултипов в игровом стиле.
// Результат пишется в frontend/item-assets (игровые данные, в git не попадают).
import { createCdnSource as itemSource, exportTables as exportItemTables } from '@poe2-toolkit/ggpk';
import { currentPatch } from '@poe2-toolkit/patch-version';
import { GGPK_COLUMNS as ITEM_COLUMNS, extractItems } from '@poe2-toolkit/item-extractor';
import { GGPK_COLUMNS as MOD_COLUMNS, extractMods } from '@poe2-toolkit/mod-extractor';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const OUT = join(import.meta.dirname, '..', '..', 'frontend', 'item-assets');
const patch = await currentPatch();
console.log('patch', patch);

const tablesDir = './tables/English';
const cacheDir = './.cache';
await exportItemTables({ patch, tables: ITEM_COLUMNS, tablesDir, cacheDir });
await exportItemTables({ patch, tables: MOD_COLUMNS, tablesDir, cacheDir });
const source = await itemSource({ patch, tablesDir, cacheDir });

const items = await extractItems(source);
const mods = await extractMods(source);

await mkdir(OUT, { recursive: true });
await writeFile(join(OUT, 'items.json'), JSON.stringify(items.data));
await writeFile(join(OUT, 'mods.json'), JSON.stringify(mods.data));
await writeFile(join(OUT, 'descriptions.json'), JSON.stringify(mods.descriptions));
await writeFile(join(OUT, 'ladders.json'), JSON.stringify(mods.ladders));
await writeFile(join(OUT, 'report.json'), JSON.stringify({
  patch,
  items: Object.keys(items.data).length,
  mods: Object.keys(mods.data).length,
}, null, 2));
console.log('items', Object.keys(items.data).length, 'mods', Object.keys(mods.data).length);

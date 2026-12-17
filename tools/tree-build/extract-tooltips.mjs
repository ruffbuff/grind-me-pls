// Тултипы PoE2 по официальному патчу: цвета текста, ключевые слова, арт шапок и рамок.
// Результат пишется в frontend/tooltip-assets (игровые ассеты, в git не попадают).
import { createCdnSource, exportTables } from '@poe2-toolkit/ggpk';
import { currentPatch } from '@poe2-toolkit/patch-version';
import { GGPK_COLUMNS, extractTooltips } from '@poe2-toolkit/tooltip-extractor';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const OUT = join(import.meta.dirname, '..', '..', 'frontend', 'tooltip-assets');
const patch = await currentPatch();
console.log('patch', patch);
await exportTables({ patch, tables: GGPK_COLUMNS, tablesDir: './tables/English', cacheDir: './.cache' });
const source = await createCdnSource({ patch, tablesDir: './tables/English', cacheDir: './.cache' });
const { data, icons } = await extractTooltips(source);

await mkdir(join(OUT, 'icons'), { recursive: true });
const index = {};
let i = 0;
for (const [key, buf] of Object.entries(icons.icons)) {
  const file = `icons/${i++}.png`;
  index[key] = file;
  await writeFile(join(OUT, file), buf);
}
await writeFile(join(OUT, 'data.json'), JSON.stringify(data));
await writeFile(join(OUT, 'icons-index.json'), JSON.stringify(index));
await writeFile(join(OUT, 'report.json'), JSON.stringify({ patch, packed: icons.report.packed, missing: icons.report.missing, count: i }, null, 2));
console.log('icons', i, 'report', icons.report);

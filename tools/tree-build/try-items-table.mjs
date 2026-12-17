import { createCdnSource, exportTables } from '@poe2-toolkit/ggpk';
import { currentPatch } from '@poe2-toolkit/patch-version';
import { readFile } from 'node:fs/promises';
const patch = await currentPatch();
try {
  await exportTables({ patch, tables: ['Items'], tablesDir: './tables/English', cacheDir: './.cache' });
  const d = JSON.parse(await readFile('./tables/English/Items.json', 'utf8'));
  const rows = Array.isArray(d) ? d : (d.rows || []);
  console.log('rows', rows.length, 'cols', Object.keys(rows[0] || {}).join(','));
} catch (e) { console.log('ERR', e.message.slice(0, 300)); }

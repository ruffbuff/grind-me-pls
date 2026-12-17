// Шаг 1 из README @poe2-toolkit/tree-extractor: декодируем нужные таблицы игры для текущего патча.
import { createCdnSource, exportTables } from '@poe2-toolkit/ggpk';
import { currentPatch } from '@poe2-toolkit/patch-version';
import { GGPK_COLUMNS } from '@poe2-toolkit/tree-extractor';

const patch = await currentPatch();
console.log('patch', patch);
await exportTables({ patch, tables: GGPK_COLUMNS, tablesDir: './tables/English', cacheDir: './.cache' });
console.log('tables exported');
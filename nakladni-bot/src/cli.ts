// Локальна перевірка без Telegram — робить те саме, що бот:
//   npm run report -- "шлях/до/накладної.mmo" 12345
// Поруч з'являться виправлений .mmo (у підпапці "готові") і .xlsx.

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { ensurePriceList, PRICE_LIST_PATH } from './config.ts';
import { buildReport } from './excel-report.ts';
import { encodeWindows1251, fillMmo, validateOrderNumber } from './mmo-edit.ts';
import { decodeMmo, parseMmo } from './mmo-parser.ts';
import { loadPriceList } from './price-list.ts';

const [input, rawNumber] = process.argv.slice(2);
const orderNumber = validateOrderNumber(rawNumber ?? '');
if (!input || !orderNumber) {
  console.error('Використання: npm run report -- <файл.mmo> <номер замовлення>');
  process.exit(1);
}

await ensurePriceList();
const priceList = await loadPriceList(PRICE_LIST_PATH);
const text = fillMmo(decodeMmo(await readFile(input)), orderNumber, priceList);
const invoice = parseMmo(text);
const report = await buildReport(invoice, priceList, PRICE_LIST_PATH);

// Окрема підпапка, щоб не перезаписати оригінальний .mmo
const outDir = path.join(path.dirname(input), 'готові');
await mkdir(outDir, { recursive: true });
const mmoPath = path.join(outDir, path.basename(input));
const xlsxPath = path.join(outDir, report.fileName);
await writeFile(mmoPath, encodeWindows1251(text));
await writeFile(xlsxPath, report.buffer);

console.log(`Готово:\n  ${mmoPath}\n  ${xlsxPath}`);
console.log(`Товарів: ${invoice.items.length}, сума за накладною: ${invoice.totalWithVat}`);
if (report.missingInPriceList.length > 0) {
  console.log('Немає в прайсі:', report.missingInPriceList.map((i) => i.code).join(', '));
}

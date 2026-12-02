// Правки самого .mmo перед тим, як віддати його назад (і побудувати з нього Excel):
//   • у шапці (рядок 2) колонки O, P, Q, R завжди = 1, 1, 2, 3;
//   • рядок "Заказ 0000000000 от" замінюється на сам номер, який ввела людина (і більше нічого);
//   • у рядках товарів: N — термін придатності з прайсу, T — ціна з прайсу.
// Усе інше лишається байт у байт таким, як видала 1С: таби, переноси рядків, кодування.

import { isItemRow } from './mmo-parser.ts';
import type { PriceList } from './price-list.ts';

// Колонки O..R шапки (з нуля: A=0 … O=14) і значення, які там мають бути.
const HEADER_DEFAULTS: Record<number, string> = { 14: '1', 15: '1', 16: '2', 17: '3' };

// Колонки рядка товару (з нуля) — ті самі, що N і T у "Аркуш1".
const ITEM_COL = { code: 0, expiry: 13, price: 19 } as const;

export function fillMmo(text: string, orderNumber: string, priceList: PriceList): string {
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.split(eol);

  // Рядок 2 — шапка документа
  if (lines[1] !== undefined) {
    const cols = lines[1].split('\t');
    for (const [index, value] of Object.entries(HEADER_DEFAULTS)) {
      const i = Number(index);
      while (cols.length <= i) cols.push(''); // якщо колонок раптом менше — доповнюємо
      cols[i] = value;
    }
    lines[1] = cols.join('\t');
  }

  // "Заказ 0000000000 от " → лише номер, який ввела людина: "12345"
  const orderLine = lines.findIndex((line) => line.startsWith('Заказ '));
  if (orderLine !== -1) {
    lines[orderLine] = orderNumber;
  }

  // Рядки товарів: термін і ціна з прайсу. Якщо товару в прайсі немає (або там
  // не вказано ціну чи термін) — лишаємо те, що було в 1С, щоб не затерти дані порожнечею.
  for (let i = 2; i < lines.length; i++) {
    const cols = lines[i]!.split('\t');
    if (!isItemRow(cols)) continue;

    const entry = priceList.get(cols[ITEM_COL.code]!.trim());
    if (entry?.expiry) cols[ITEM_COL.expiry] = formatDate(entry.expiry);
    if (entry?.price != null) cols[ITEM_COL.price] = formatNumber(entry.price);
    lines[i] = cols.join('\t');
  }

  return lines.join(eol);
}

/** Дата як у 1С: "01.10.2030". Дати з Excel приходять опівночі за UTC, тому беремо UTC-частини. */
function formatDate(date: Date): string {
  const dd = String(date.getUTCDate()).padStart(2, '0');
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${dd}.${mm}.${date.getUTCFullYear()}`;
}

/**
 * Число як у 1С: кома замість крапки, без зайвих нулів у кінці, тисячі через
 * нерозривний пробіл. 169.02 → "169,02", 441.7 → "441,7", 294 → "294", 1060.08 → "1 060,08".
 */
function formatNumber(value: number): string {
  const [int, frac] = String(Math.round(value * 100) / 100).split('.');
  const grouped = int!.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return frac ? `${grouped},${frac}` : grouped;
}

/** Що людина може ввести як номер: без табів/переносів (вони зламали б формат .mmo) і не надто довге. */
export function validateOrderNumber(input: string): string | null {
  const value = input.trim();
  if (value === '' || value.length > 30 || /[\t\r\n]/.test(value)) return null;
  if (!canEncodeWindows1251(value)) return null;
  return value;
}

// ---------- кодування назад у Windows-1251 ----------
// TextEncoder уміє лише UTF-8, тому таблицю "символ → байт" будуємо самі
// з TextDecoder (він уміє Windows-1251 у зворотний бік). Без зайвих бібліотек.

const WIN1251: Map<string, number> = (() => {
  const decoder = new TextDecoder('windows-1251');
  const map = new Map<string, number>();
  for (let byte = 0; byte < 256; byte++) {
    const ch = decoder.decode(new Uint8Array([byte]));
    if (!map.has(ch)) map.set(ch, byte);
  }
  return map;
})();

export function encodeWindows1251(text: string): Uint8Array {
  const bytes: number[] = [];
  for (const ch of text) {
    bytes.push(WIN1251.get(ch) ?? 0x3f); // невідомий символ → "?"
  }
  return new Uint8Array(bytes);
}

function canEncodeWindows1251(text: string): boolean {
  return [...text].every((ch) => WIN1251.has(ch));
}

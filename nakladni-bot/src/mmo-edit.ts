// Правки самого .mmo перед тим, як віддати його назад (і побудувати з нього Excel):
//   • у шапці (рядок 2) колонки O, P, Q, R завжди = 1, 1, 2, 3;
//   • рядок "Заказ 0000000000 от" замінюється на сам номер, який ввела людина (і більше нічого).
// Усе інше лишається байт у байт таким, як видала 1С: таби, переноси рядків, кодування.

// Колонки O..R шапки (з нуля: A=0 … O=14) і значення, які там мають бути.
const HEADER_DEFAULTS: Record<number, string> = { 14: '1', 15: '1', 16: '2', 17: '3' };

export function fillMmo(text: string, orderNumber: string): string {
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

  return lines.join(eol);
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

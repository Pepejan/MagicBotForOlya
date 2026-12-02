import { existsSync, readFileSync } from 'node:fs';
import { copyFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.join(import.meta.dirname, '..');

// Версія з package.json — бот показує її на /start і в логах,
// щоб одразу було видно, яка версія крутиться на сервері.
export const APP_VERSION: string = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;

// Робочий прайс. Його можна оновити, просто надіславши боту новий .xlsx.
// Папка data/ не в git, тож оновлення прайсу на сервері не конфліктують з git pull.
export const PRICE_LIST_PATH = path.join(ROOT, 'data', 'price-list.xlsx');

// Стартовий прайс (лежить у git) — береться, якщо робочого ще немає.
const DEFAULT_PRICE_LIST_PATH = path.join(ROOT, 'defaults', 'price-list.xlsx');

/** Перший запуск на новому місці: робочого прайсу ще немає — кладемо стартовий. Наявний не чіпаємо. */
export async function ensurePriceList(): Promise<void> {
  if (existsSync(PRICE_LIST_PATH)) return;
  await mkdir(path.dirname(PRICE_LIST_PATH), { recursive: true });
  await copyFile(DEFAULT_PRICE_LIST_PATH, PRICE_LIST_PATH);
  console.log('Робочого прайсу не було — скопійовано стартовий з defaults/');
}

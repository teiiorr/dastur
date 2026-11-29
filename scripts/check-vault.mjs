/** Сборка без зашифрованных данных бессмысленна — проверяем, что vault.json на месте. */
import { existsSync } from 'node:fs';
if (!existsSync('public/data/vault.json')) {
  console.error('Нет public/data/vault.json — сначала запустите npm run seal');
  process.exit(1);
}

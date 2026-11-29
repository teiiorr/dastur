/**
 * Шифрует программу и контакты в public/data/vault.json.
 * Открытые данные лежат в data-src/ (в git не попадают).
 * Запуск: npm run seal
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { canonical, codeFor } from '../src/lib/codes.ts';
import { ADMIN_SALT, personSalt, sealJson, STAFF_SALT, wrapMaster } from '../src/lib/vault.ts';
import type { Contacts, Program, Sealed, Vault } from '../src/lib/types.ts';

const ITER = 120_000;
const SRC = 'data-src';

const program = JSON.parse(readFileSync(`${SRC}/program.json`, 'utf8')) as Program;
const contacts = JSON.parse(readFileSync(`${SRC}/contacts.json`, 'utf8')) as Contacts;

const keyFile = `${SRC}/vault-key.txt`;
const staffFile = `${SRC}/staff-secret.txt`;
if (!existsSync(keyFile)) writeFileSync(keyFile, randomBytes(32).toString('base64') + '\n');
if (!existsSync(staffFile)) writeFileSync(staffFile, randomBytes(12).toString('base64url') + '\n');

const raw = new Uint8Array(Buffer.from(readFileSync(keyFile, 'utf8').trim(), 'base64'));
const staffSecret = readFileSync(staffFile, 'utf8').trim();

const keys: Record<string, Sealed> = {};
for (const p of program.people) keys[p.id] = await wrapMaster(canonical(codeFor(p.name)), personSalt(p.id), ITER, raw);

const vault: Vault = {
  v: 1,
  version: program.version,
  iter: ITER,
  people: program.people.map((p) => ({ id: p.id, name: p.name })),
  data: await sealJson(raw, { program, contacts }),
  keys,
  staff: await wrapMaster(staffSecret, STAFF_SALT, ITER, raw),
  ...(existsSync(`${SRC}/admin-password.txt`)
    ? { admin: await wrapMaster(canonical(readFileSync(`${SRC}/admin-password.txt`, 'utf8').trim()), ADMIN_SALT, ITER, raw) }
    : {}),
};

mkdirSync('public/data', { recursive: true });
writeFileSync('public/data/vault.json', JSON.stringify(vault));
console.log(`vault.json: версия ${program.version}, пунктов ${program.events.length}, людей ${program.people.length}`);
console.log(`Ссылка штаба: <адрес сайта>/#/shtab/${staffSecret}`);

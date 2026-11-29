/** Один раз: создаёт пустой зашифрованный overrides.json в Vercel Blob и печатает его адрес. */
import { readFileSync } from 'node:fs';
import { put } from '@vercel/blob';
import { sealJson } from '../src/lib/vault.ts';

const raw = new Uint8Array(Buffer.from(readFileSync('data-src/vault-key.txt', 'utf8').trim(), 'base64'));
const sealed = await sealJson(raw, { rev: 0, at: Date.now(), patch: {}, added: [] });
const blob = await put('overrides.json', JSON.stringify(sealed), {
  access: 'public', addRandomSuffix: false, allowOverwrite: true, cacheControlMaxAge: 60, contentType: 'application/json',
});
console.log(blob.url);

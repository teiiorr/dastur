import type { Sealed } from './types.ts';

/**
 * Шифрование данных программы (AES-GCM 256).
 * Главный ключ K шифрует данные; K «завёрнут» отдельно под код каждого человека
 * (PBKDF2-SHA256) и под секрет штаба. Работает и в браузере, и в Node.
 */

const enc = new TextEncoder();
const dec = new TextDecoder();

export function b64e(u: Uint8Array): string {
  let s = '';
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s);
}

export function b64d(s: string): Uint8Array<ArrayBuffer> {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

const bytes = (u: Uint8Array) => u as Uint8Array<ArrayBuffer>;

async function deriveWrapKey(secret: string, salt: string, iter: number): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', enc.encode(secret), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: iter },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

async function sealBytes(key: CryptoKey, data: Uint8Array): Promise<Sealed> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes(data)));
  return { iv: b64e(iv), ct: b64e(ct) };
}

async function openBytes(key: CryptoKey, s: Sealed): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(s.iv) }, key, b64d(s.ct)));
}

const importMaster = (raw: Uint8Array) =>
  crypto.subtle.importKey('raw', bytes(raw), 'AES-GCM', false, ['encrypt', 'decrypt']);

export async function wrapMaster(secret: string, salt: string, iter: number, raw: Uint8Array): Promise<Sealed> {
  return sealBytes(await deriveWrapKey(secret, salt, iter), raw);
}

/** Неверный код → null. */
export async function unwrapMaster(secret: string, salt: string, iter: number, wrapped: Sealed): Promise<Uint8Array | null> {
  try {
    return await openBytes(await deriveWrapKey(secret, salt, iter), wrapped);
  } catch {
    return null;
  }
}

export async function sealJson(raw: Uint8Array, value: unknown): Promise<Sealed> {
  return sealBytes(await importMaster(raw), enc.encode(JSON.stringify(value)));
}

export async function openJson<T>(raw: Uint8Array, s: Sealed): Promise<T> {
  return JSON.parse(dec.decode(await openBytes(await importMaster(raw), s))) as T;
}

export const personSalt = (id: string) => `tashrif:person:${id}`;
export const STAFF_SALT = 'tashrif:staff';
export const ADMIN_SALT = 'tashrif:admin';

/** Токен записи для сервера: SHA-256 от канонического пароля админа (hex). */
export async function adminToken(canonicalPassword: string): Promise<string> {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(`tashrif-admin:${canonicalPassword}`)));
  return [...d].map((b) => b.toString(16).padStart(2, '0')).join('');
}

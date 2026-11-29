/**
 * Вход запоминается очень надолго: localStorage + IndexedDB + cookie на 400 дней.
 * Восстанавливаем из любого уцелевшего хранилища.
 */

export interface Session { me: string | null; key: string; staff?: boolean; admin?: boolean; token?: string }

const KEY = 'tashrif.session';
const COOKIE = 'tashrif_s';
const MAX_AGE = 400 * 86400;

function readCookie(): string | null {
  const m = document.cookie.match(new RegExp(`(?:^|; )${COOKIE}=([^;]*)`));
  return m ? decodeURIComponent(m[1]) : null;
}

function idb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open('tashrif', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('kv');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbSet(value: string | null) {
  const db = await idb();
  if (!db) return;
  const tx = db.transaction('kv', 'readwrite');
  if (value == null) tx.objectStore('kv').delete(KEY);
  else tx.objectStore('kv').put(value, KEY);
}

async function idbGet(): Promise<string | null> {
  const db = await idb();
  if (!db) return null;
  return new Promise((resolve) => {
    const req = db.transaction('kv', 'readonly').objectStore('kv').get(KEY);
    req.onsuccess = () => resolve((req.result as string) ?? null);
    req.onerror = () => resolve(null);
  });
}

function parse(s: string | null): Session | null {
  if (!s) return null;
  try {
    const v = JSON.parse(s) as Session;
    return v && typeof v.key === 'string' ? v : null;
  } catch {
    return null;
  }
}

export function saveSession(s: Session | null) {
  const raw = s ? JSON.stringify(s) : null;
  try {
    if (raw) localStorage.setItem(KEY, raw);
    else localStorage.removeItem(KEY);
  } catch {
    /* приватный режим */
  }
  document.cookie = raw
    ? `${COOKIE}=${encodeURIComponent(raw)}; max-age=${MAX_AGE}; path=/; SameSite=Strict; Secure`
    : `${COOKIE}=; max-age=0; path=/`;
  void idbSet(raw);
  if (raw) void navigator.storage?.persist?.().catch(() => undefined);
}

export function loadSessionSync(): Session | null {
  try {
    const v = parse(localStorage.getItem(KEY));
    if (v) return v;
  } catch {
    /* ignore */
  }
  return parse(readCookie());
}

export async function loadSessionAsync(): Promise<Session | null> {
  return parse(await idbGet());
}

/** Простые настройки и кэш. */
export const prefs = {
  get<T>(k: string, d: T): T {
    try {
      const v = localStorage.getItem(`tashrif.${k}`);
      return v == null ? d : (JSON.parse(v) as T);
    } catch {
      return d;
    }
  },
  set(k: string, v: unknown) {
    try {
      localStorage.setItem(`tashrif.${k}`, JSON.stringify(v));
    } catch {
      /* ignore */
    }
  },
};

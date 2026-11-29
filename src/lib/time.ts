/** Всё время программы — ташкентское: UTC+5, без летнего времени. */
export const TZ_MS = 5 * 3600_000;
export const SEC = 1000;
export const MIN = 60_000;
export const HOUR = 3_600_000;
export const DAY = 86_400_000;

/** '2026-11-30' + '10:00' → абсолютное время (мс). */
export function abs(date: string, hm: string): number {
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = hm.split(':').map(Number);
  return Date.UTC(y, m - 1, d, hh, mm) - TZ_MS;
}

/** Поля даты и времени по Ташкенту. */
export function parts(ms: number) {
  const d = new Date(ms + TZ_MS);
  return {
    y: d.getUTCFullYear(),
    mo: d.getUTCMonth(),
    d: d.getUTCDate(),
    wd: d.getUTCDay(),
    h: d.getUTCHours(),
    mi: d.getUTCMinutes(),
    s: d.getUTCSeconds(),
  };
}

export const pad2 = (n: number) => String(n).padStart(2, '0');

export function hm(ms: number): string {
  const p = parts(ms);
  return `${pad2(p.h)}:${pad2(p.mi)}`;
}

export function dayKey(ms: number): string {
  const p = parts(ms);
  return `${p.y}-${pad2(p.mo + 1)}-${pad2(p.d)}`;
}

/** '2026-11-30T09:58' (по Ташкенту) → мс. */
export function parseLocal(s: string): number | null {
  const m = s.trim().match(/^(\d{4}-\d{2}-\d{2})[T ](\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (!m) return null;
  return abs(m[1], `${m[2]}:${m[3]}`) + (m[4] ? Number(m[4]) * SEC : 0);
}

/** Разбор длительности, секунды округляются вверх (отсчёт не «проскакивает» ноль). */
export function split(ms: number) {
  const t = Math.max(0, Math.ceil(ms / SEC));
  return {
    d: Math.floor(t / 86400),
    h: Math.floor((t % 86400) / 3600),
    m: Math.floor((t % 3600) / 60),
    s: t % 60,
    total: t,
  };
}

/** Отсчёт для таймера: '1:24:37' или '14:37'. Для суток и больше — null. */
export function clockText(ms: number): string | null {
  const { d, h, m, s } = split(ms);
  if (d > 0) return null;
  return h > 0 ? `${h}:${pad2(m)}:${pad2(s)}` : `${pad2(m)}:${pad2(s)}`;
}

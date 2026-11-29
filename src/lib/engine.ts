import type { Contacts, Ev, Guest, GuestId, Kind, Lane, Overrides, Program, RawEvent } from './types.ts';
import { abs, dayKey, DAY, HOUR, MIN } from './time.ts';

/** Лимит длительности (мин) для пунктов без времени окончания. */
const CAP: Partial<Record<Kind, number>> = { transfer: 45, airport: 30, meal: 120, departure: 90, vip: 10 };
const DEFAULT_CAP = 30;

export const LANE_ORDER: Lane[] = ['rob', 'walter', 'pietro', 'staff'];
export const GUEST_LANES: GuestId[] = ['rob', 'walter', 'pietro'];

const laneRank = (e: RawEvent) => Math.min(...e.lanes.map((l) => LANE_ORDER.indexOf(l)));

export function buildEvents(raw: RawEvent[]): Ev[] {
  const evs: Ev[] = raw.map((r) => {
    const s = abs(r.date, r.start);
    let e = r.end ? abs(r.date, r.end) : Number.NaN;
    if (r.end && e <= s) e += DAY;
    return { ...r, s, e, estEnd: !r.end };
  });
  evs.sort((a, b) => a.s - b.s || laneRank(a) - laneRank(b) || a.id.localeCompare(b.id));
  for (const ev of evs) {
    if (!ev.estEnd) continue;
    let end = ev.s + (CAP[ev.kind] ?? DEFAULT_CAP) * MIN;
    const next = evs.find((o) => o !== ev && !o.cancelled && o.s > ev.s && o.lanes.some((l) => ev.lanes.includes(l)));
    if (next) end = Math.min(end, next.s);
    ev.e = end;
  }
  return evs;
}

export const isLive = (e: Ev, t: number) => e.s <= t && t < e.e;
export const isDone = (e: Ev, t: number) => e.e <= t;
export const progressOf = (e: Ev, t: number) => Math.min(1, Math.max(0, (t - e.s) / Math.max(1, e.e - e.s)));
export const inLane = (e: Ev, lane: Lane) => !e.cancelled && e.lanes.includes(lane);
export const isMine = (e: Ev, pid: string) => e.duties.some((d) => d.personId === pid);
export const mine = (evs: Ev[], pid: string) => evs.filter((e) => !e.cancelled && isMine(e, pid));
export const isJoint = (e: Ev) => e.lanes.includes('rob') && e.lanes.includes('walter');

export interface LaneNow {
  cur: Ev | null;
  parallel: Ev[];
  next: Ev | null;
  last: Ev | null;
}

/** Что идёт у гостя (линии) сейчас, что следующее и где он был последним. */
export function laneNow(evs: Ev[], lane: Lane, t: number): LaneNow {
  const cur = evs.filter((e) => inLane(e, lane) && isLive(e, t));
  cur.sort((a, b) => Number(a.kind === 'rest') - Number(b.kind === 'rest') || a.e - a.s - (b.e - b.s));
  const next = evs.find((e) => inLane(e, lane) && e.s > t) ?? null;
  let last: Ev | null = null;
  for (const e of evs) if (inLane(e, lane) && e.e <= t && (!last || e.e >= last.e)) last = e;
  return { cur: cur[0] ?? null, parallel: cur.slice(1), next, last };
}

export type Phase = 'before' | 'here' | 'departed';

export const departureOf = (evs: Ev[], g: Guest) => evs.find((e) => e.id === g.departure.eventId) ?? null;

export function guestPhase(evs: Ev[], g: Guest, t: number): Phase {
  if (t < abs(g.arrival.date, g.arrival.time)) return 'before';
  const dep = departureOf(evs, g);
  if (dep && t >= dep.e) return 'departed';
  return 'here';
}

/** Моя текущая задача (если идёт) или ближайшая следующая. */
export function myTask(evs: Ev[], pid: string, t: number): { ev: Ev; live: boolean } | null {
  const m = mine(evs, pid);
  const live = m.find((e) => isLive(e, t));
  if (live) return { ev: live, live: true };
  const next = m.find((e) => e.s > t);
  return next ? { ev: next, live: false } : null;
}

/** Цепочка передачи: предыдущий и следующий этап этого гостя в тот же день, где есть другие масъуллар. */
export function handover(evs: Ev[], ev: Ev, pid?: string): { prev: Ev | null; next: Ev | null } {
  const day = dayKey(ev.s);
  const lanes: Lane[] = ev.lanes.filter((l) => l !== 'staff');
  const ok = (o: Ev) =>
    o !== ev &&
    !o.cancelled &&
    dayKey(o.s) === day &&
    o.lanes.some((l) => lanes.includes(l)) &&
    o.duties.some((d) => d.personId !== pid);
  let prev: Ev | null = null;
  for (const o of evs) if (ok(o) && o.s < ev.s) prev = o;
  const next = evs.find((o) => ok(o) && o.s > ev.s) ?? null;
  return { prev, next };
}

export function dayEvents(evs: Ev[], day: string): Ev[] {
  return evs.filter((e) => dayKey(e.s) === day);
}

/** Прогресс дня: сколько пунктов уже прошло и когда день заканчивается. */
export function dayStats(evs: Ev[], t: number) {
  const list = dayEvents(evs, dayKey(t)).filter((e) => !e.cancelled);
  if (list.length === 0) return null;
  const done = list.filter((e) => e.e <= t).length;
  const last = list.reduce((a, b) => (b.e > a.e ? b : a));
  return { total: list.length, done, end: last.e, estEnd: last.estEnd, first: list[0].s };
}

/** Пункты с масъулами: идут сейчас или начнутся в ближайшее окно. */
export function soon(evs: Ev[], t: number, windowMs = 2 * HOUR): Ev[] {
  return evs.filter((e) => !e.cancelled && e.duties.length > 0 && (isLive(e, t) || (e.s > t && e.s <= t + windowMs)));
}

export function nextCritical(evs: Ev[], t: number, windowMs = 6 * HOUR): Ev | null {
  return evs.find((e) => e.critical && !e.cancelled && e.s > t && e.s - t <= windowMs) ?? null;
}

export function onDuty(evs: Ev[], t: number): { personId: string; ev: Ev }[] {
  const out: { personId: string; ev: Ev }[] = [];
  for (const e of evs) if (!e.cancelled && isLive(e, t)) for (const d of e.duties) out.push({ personId: d.personId, ev: e });
  return out;
}

export type Problem =
  | { type: 'conflict'; personId: string; a: Ev; b: Ev; past: boolean }
  | { type: 'gap'; lane: GuestId; a: Ev; b: Ev; past: boolean }
  | { type: 'noDuty'; ev: Ev; past: boolean }
  | { type: 'noPhone'; personIds: string[] }
  | { type: 'noDrivers' }
  | { type: 'noAddress'; venueIds: string[] };

const NO_GAP_AFTER: Kind[] = ['transfer', 'hotel', 'airport', 'departure', 'excursion', 'citytour'];

/** Автопроверки для «Штаб → Муаммолар». */
export function problems(evs: Ev[], program: Program, contacts: Contacts | null, t: number): Problem[] {
  const out: Problem[] = [];

  for (const p of program.people) {
    const m = mine(evs, p.id);
    for (let i = 0; i < m.length; i++) {
      for (let j = i + 1; j < m.length; j++) {
        const a = m[i];
        const b = m[j];
        if (b.s >= a.e) continue;
        if (a.venueId && b.venueId && a.venueId === b.venueId) continue;
        out.push({ type: 'conflict', personId: p.id, a, b, past: Math.max(a.e, b.e) <= t });
      }
    }
  }

  for (const lane of GUEST_LANES) {
    const l = evs.filter((e) => inLane(e, lane));
    for (let i = 0; i + 1 < l.length; i++) {
      const a = l[i];
      const b = l[i + 1];
      const gap = b.s - a.e;
      if (gap < 0 || gap >= 15 * MIN) continue;
      if (!a.venueId || !b.venueId || a.venueId === b.venueId) continue;
      if (a.venueId === 'city' || b.venueId === 'city') continue;
      if (NO_GAP_AFTER.includes(b.kind) || a.kind === 'transfer') continue;
      out.push({ type: 'gap', lane, a, b, past: b.s <= t });
    }
  }

  for (const e of evs) {
    if (e.cancelled || e.duties.length > 0 || e.kind === 'rest' || e.kind === 'breakfast') continue;
    out.push({ type: 'noDuty', ev: e, past: e.e <= t });
  }

  const needPhone = new Set<string>();
  for (const e of evs) {
    if (e.cancelled || e.e <= t || e.s > t + DAY) continue;
    for (const d of e.duties) if (!contacts?.people[d.personId]?.phone) needPhone.add(d.personId);
  }
  if (needPhone.size) out.push({ type: 'noPhone', personIds: [...needPhone] });

  if (!contacts?.drivers.length || contacts.drivers.some((d) => !d.phone)) out.push({ type: 'noDrivers' });

  const used = new Set(evs.filter((e) => !e.cancelled && e.e > t && e.venueId).map((e) => e.venueId as string));
  const noAddr = program.venues.filter((v) => used.has(v.id) && !v.noMap && !v.address && v.lat == null).map((v) => v.id);
  if (noAddr.length) out.push({ type: 'noAddress', venueIds: noAddr });

  return out;
}

/** Накладывает правки админа на программу. */
export function applyOverrides(p: Program, ov: Overrides | null): Program {
  if (!ov) return p;
  const events = p.events.map((e) => (ov.patch[e.id] ? { ...e, ...ov.patch[e.id] } : e));
  for (const a of ov.added) events.push(ov.patch[a.id] ? { ...a, ...ov.patch[a.id] } : a);
  return { ...p, events };
}

/** Нормализация имён для сверки разных написаний в PDF. */
export function normName(n: string): string {
  let s = n.replace(/\(.*?\)/g, '').trim().replace(/[\s.]/g, '').toLowerCase();
  for (const [a, b] of [['ҳ', 'х'], ['ғ', 'г'], ['қ', 'к'], ['ў', 'у'], ['ё', 'е']]) s = s.split(a).join(b);
  return s;
}

/** Снимок программы для поиска изменений между версиями. */
export type Snapshot = Record<string, string>;

const snapOf = (e: RawEvent) =>
  JSON.stringify([e.date, e.start, e.end ?? '', e.venueId ?? '', e.duties.map((d) => d.personId).join(','), !!e.cancelled, e.title]);

export function snapshot(p: Program): Snapshot {
  const out: Snapshot = {};
  for (const e of p.events) out[e.id] = snapOf(e);
  return out;
}

export interface Change {
  id: string;
  kind: 'changed' | 'added' | 'removed';
  wasStart?: string;
  wasEnd?: string;
  wasDate?: string;
  fields: string[];
}

const FIELDS = ['date', 'start', 'end', 'venue', 'duties', 'cancelled', 'title'];

export function diff(old: Snapshot, p: Program): Change[] {
  const out: Change[] = [];
  const seen = new Set<string>();
  for (const e of p.events) {
    seen.add(e.id);
    const was = old[e.id];
    if (!was) {
      out.push({ id: e.id, kind: 'added', fields: [] });
      continue;
    }
    const now = snapOf(e);
    if (was === now) continue;
    const a = JSON.parse(was) as unknown[];
    const b = JSON.parse(now) as unknown[];
    const fields = FIELDS.filter((_, i) => a[i] !== b[i]);
    out.push({ id: e.id, kind: 'changed', wasDate: a[0] as string, wasStart: a[1] as string, wasEnd: (a[2] as string) || undefined, fields });
  }
  for (const id of Object.keys(old)) if (!seen.has(id)) out.push({ id, kind: 'removed', fields: [] });
  return out;
}

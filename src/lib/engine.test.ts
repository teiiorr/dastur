import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Program } from './types.ts';
import { buildEvents, diff, dayStats, handover, laneNow, mine, myTask, nextCritical, normName, problems, snapshot } from './engine.ts';
import { parseLocal, clockText, hm } from './time.ts';
import { canonical, codeFor } from './codes.ts';
import { personSalt, sealJson, openJson, unwrapMaster, wrapMaster } from './vault.ts';

const program = JSON.parse(readFileSync('data-src/program.json', 'utf8')) as Program;
const evs = buildEvents(program.events);
const at = (s: string) => parseLocal(s) as number;
const byId = (id: string) => evs.find((e) => e.id === id)!;
const since30 = at('2026-11-30T00:00');

describe('данные', () => {
  it('78 пунктов, 103 назначения, 23 человека', () => {
    expect(evs.length).toBe(78);
    expect(evs.reduce((n, e) => n + e.duties.length, 0)).toBe(103);
    expect(program.people.length).toBe(23);
    const perDay = ['2026-11-28', '2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03'].map(
      (d) => program.events.filter((e) => e.date === d).length,
    );
    expect(perDay).toEqual([8, 22, 30, 10, 7, 1]);
  });

  it('задачи по людям: всего и с 30.11', () => {
    const count = (id: string) => [mine(evs, id).length, mine(evs, id).filter((e) => e.s >= since30).length];
    expect(count('usmanov')).toEqual([16, 10]);
    expect(count('ahmedov-i')).toEqual([15, 11]);
    expect(count('mirzaliev')).toEqual([13, 8]);
    expect(count('gaybullaev')).toEqual([10, 6]);
    expect(count('aralova')).toEqual([7, 4]);
  });

  it('И. Аҳмедов и Ж. Аҳмедов — разные люди', () => {
    const i = mine(evs, 'ahmedov-i').map((e) => e.id);
    expect(i).toContain('D3-11');
    expect(i).toContain('D3-14');
    expect(i).not.toContain('D3-25');
    expect(mine(evs, 'ahmedov-j').map((e) => e.id)).toEqual(['D3-25', 'D3-29']);
    const keys = program.people.map((p) => normName(p.name));
    expect(new Set(keys).size).toBe(keys.length);
    for (const p of program.people) for (const a of p.aliases ?? []) if (a.includes('.')) expect(normName(a)).toBe(normName(p.name));
  });
});

describe('время', () => {
  it('пункт без конца: D3-30 до ~22:00, D3-04 до 11:00', () => {
    expect(hm(byId('D3-30').e)).toBe('22:00');
    expect(byId('D3-30').estEnd).toBe(true);
    expect(hm(byId('D3-04').e)).toBe('11:00');
    expect(hm(byId('D3-29').e)).toBe('18:50');
  });

  it('сценарий 1: 30.11 09:58, Ф. Усманов — 02:00 до D3-02', () => {
    const t = at('2026-11-30T09:58');
    const task = myTask(evs, 'usmanov', t)!;
    expect(task.ev.id).toBe('D3-02');
    expect(task.live).toBe(false);
    expect(clockText(task.ev.s - t)).toBe('02:00');
  });

  it('сценарий 2: 30.11 10:15 — Роб на D3-02, Уолтер свободен до D3-04', () => {
    const t = at('2026-11-30T10:15');
    const rob = laneNow(evs, 'rob', t);
    expect(rob.cur?.id).toBe('D3-02');
    expect(rob.next?.id).toBe('D3-03');
    const walter = laneNow(evs, 'walter', t);
    expect(walter.cur).toBeNull();
    expect(walter.next?.id).toBe('D3-04');
  });

  it('сценарий 3: 30.11 17:35 — критичный D3-25 через 25 минут', () => {
    const t = at('2026-11-30T17:35');
    expect(nextCritical(evs, t)?.id).toBe('D3-25');
    expect(laneNow(evs, 'staff', t).cur?.id).toBe('D3-24');
    expect(laneNow(evs, 'rob', t).cur?.id).toBe('D3-23');
  });

  it('сценарий 4: 30.11 18:10 — общий пункт D3-26', () => {
    const t = at('2026-11-30T18:10');
    expect(laneNow(evs, 'rob', t).cur?.id).toBe('D3-26');
    expect(laneNow(evs, 'walter', t).cur?.id).toBe('D3-26');
  });

  it('сценарий 5: 02.12 23:30, И. Аҳмедов — D6-01 через 4:00:00', () => {
    const t = at('2026-12-02T23:30');
    const task = myTask(evs, 'ahmedov-i', t)!;
    expect(task.ev.id).toBe('D6-01');
    expect(clockText(task.ev.s - t)).toBe('4:00:00');
  });

  it('цепочка передачи для D3-05', () => {
    const h = handover(evs, byId('D3-05'), 'usmanov');
    expect(h.prev?.id).toBe('D3-03');
    expect(h.next?.id).toBe('D3-07');
  });

  it('прогресс дня', () => {
    const s = dayStats(evs, at('2026-11-30T12:20'))!;
    expect(s.total).toBe(30);
    expect(s.done).toBe(7);
    expect(hm(s.end)).toBe('22:00');
  });
});

describe('проверки штаба', () => {
  it('конфликт Мирзалиева 29.11 и нет времени на дорогу 02.12', () => {
    const list = problems(evs, program, null, at('2026-11-30T01:00'));
    const conflict = list.find((p) => p.type === 'conflict');
    expect(conflict && conflict.type === 'conflict' && [conflict.personId, conflict.a.id, conflict.b.id]).toEqual(['mirzaliev', 'D2-09', 'D2-10']);
    const gaps = list.filter((p) => p.type === 'gap').map((p) => (p.type === 'gap' ? `${p.a.id}>${p.b.id}` : ''));
    expect(gaps).toContain('D5-03>D5-04');
    expect(list.filter((p) => p.type === 'conflict').length).toBe(1);
  });

  it('изменения между версиями', () => {
    const snap = snapshot(program);
    const changed = structuredClone(program);
    changed.events.find((e) => e.id === 'D3-30')!.start = '20:30';
    const d = diff(snap, changed);
    expect(d).toEqual([{ id: 'D3-30', kind: 'changed', wasDate: '2026-11-30', wasStart: '20:00', wasEnd: undefined, fields: ['start'] }]);
  });
});

describe('коды и шифрование', () => {
  it('код — инициалы и звёздочка, кириллица и латиница равны', () => {
    expect(codeFor('Ф. Усманов')).toBe('ФУ*');
    expect(canonical('ФУ*')).toBe(canonical('fu*'));
    expect(canonical('ТГ*')).toBe(canonical(codeFor('Т. Ғайбуллаев')));
    expect(canonical('XS*')).toBe(canonical(codeFor('Х. Салихов')));
    expect(canonical('SY*')).toBe(canonical(codeFor('Ш. Ёдгоров')));
    expect(canonical('ZY*')).toBe(canonical(codeFor('З. Юлдашев')));
    expect(canonical('ФУ')).not.toBe(canonical('ФУ*'));
  });

  it('данные открываются только верным кодом', async () => {
    const raw = crypto.getRandomValues(new Uint8Array(32));
    const sealed = await sealJson(raw, { ok: 1 });
    const wrapped = await wrapMaster(canonical('ФУ*'), personSalt('usmanov'), 1000, raw);
    expect(await unwrapMaster(canonical('ФА*'), personSalt('usmanov'), 1000, wrapped)).toBeNull();
    const got = await unwrapMaster(canonical('fu*'), personSalt('usmanov'), 1000, wrapped);
    expect(got).not.toBeNull();
    expect(await openJson(got!, sealed)).toEqual({ ok: 1 });
  });
});

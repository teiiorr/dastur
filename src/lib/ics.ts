import type { Ev, Program } from './types.ts';

/** Календарь (.ics) в UTC с напоминаниями за 30 и 10 минут. Собирается в браузере. */

const utc = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** Перенос строк по 75 байт UTF-8, не разрывая символы. */
function fold(line: string): string {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const out: string[] = [];
  let cur = '';
  let len = 0;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    if (len + b > (out.length ? 74 : 75)) {
      out.push(cur);
      cur = '';
      len = 0;
    }
    cur += ch;
    len += b;
  }
  out.push(cur);
  return out.join('\r\n ');
}

export function buildIcs(program: Program, evs: Ev[], calName: string): string {
  const people = new Map(program.people.map((p) => [p.id, p.name]));
  const venues = new Map(program.venues.map((v) => [v.id, v]));
  const guests = new Map(program.guests.map((g) => [g.id, g.name]));
  const stamp = utc(Date.now());
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Tashrif//UZ', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', `X-WR-CALNAME:${esc(calName)}`];
  for (const e of evs) {
    const who = e.lanes.includes('rob') && e.lanes.includes('walter')
      ? 'Роб Минкофф, Уолтер Афанасьефф'
      : e.lanes.map((l) => guests.get(l as never) ?? 'Штаб').join(', ');
    const venue = e.venueId ? venues.get(e.venueId) : undefined;
    const duties = e.duties.map((d) => people.get(d.personId) ?? d.personId).join(', ');
    const desc = [e.text, `Масъул: ${duties || '—'}`, e.note ?? ''].filter(Boolean).join('\n');
    lines.push(
      'BEGIN:VEVENT',
      `UID:${e.id}@tashrif`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${utc(e.s)}`,
      `DTEND:${utc(e.e)}`,
      `SUMMARY:${esc(`${e.title} (${who})`)}`,
      ...(venue ? [`LOCATION:${esc(venue.address ? `${venue.name}, ${venue.address}` : venue.name)}`] : []),
      `DESCRIPTION:${esc(desc)}`,
      ...[30, 10].flatMap((m) => ['BEGIN:VALARM', 'ACTION:DISPLAY', `TRIGGER:-PT${m}M`, `DESCRIPTION:${esc(e.title)}`, 'END:VALARM']),
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

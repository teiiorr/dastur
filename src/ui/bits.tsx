import { useState, type CSSProperties, type ReactNode } from 'react';
import { MapPin } from 'lucide-react';
import { useApp } from '../state.tsx';
import type { Ev, Lane } from '../lib/types.ts';
import { initials } from '../lib/codes.ts';
import { clockText, hm } from '../lib/time.ts';
import { daysText, ROLE, shortGuest } from '../lib/i18n.ts';
import { isLive } from '../lib/engine.ts';
import { Ico, laneColor } from './icons.tsx';

const missing = new Set<string>();
const PALETTE = ['#5aa9ff', '#4ade80', '#f472b6', '#ffa94d', '#c084fc', '#2dd4bf', '#ff6b8b', '#a79bff', '#d2ae6d', '#7dd3fc'];
const colorFor = (id: string) => PALETTE[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % PALETTE.length];

/** Круглое фото человека; если фото нет — цветные инициалы. */
export function Avatar({ id, name, size = 44, on, onClick, dir = 'people' }: {
  id: string; name: string; size?: number; on?: boolean; onClick?: () => void; dir?: string;
}) {
  const src = `${dir}/${id}.jpg`;
  const [err, setErr] = useState(missing.has(src));
  const c = colorFor(id);
  const style = { '--s': `${size}px`, '--c': c, '--cb': `${c}2e` } as CSSProperties;
  const body = err ? (
    <span className="av-ini">{initials(name)}</span>
  ) : (
    <img src={src} alt="" loading="lazy" onError={() => { missing.add(src); setErr(true); }} />
  );
  const cls = `av${on ? ' av-on' : ''}`;
  return onClick ? (
    <button type="button" className={cls} style={style} onClick={onClick} aria-label={name}>{body}</button>
  ) : (
    <span className={cls} style={style}>{body}</span>
  );
}

const DIGITS = '0123456789'.split('').map((n) => <span key={n}>{n}</span>);

/** Цифры «прокручиваются» при смене. */
export function Rolling({ text, className }: { text: string; className?: string }) {
  const chars = [...text];
  return (
    <span className={`roll ${className ?? ''}`} aria-label={text}>
      {chars.map((ch, i) =>
        /\d/.test(ch) ? (
          <span key={chars.length - i} className="dg" aria-hidden>
            <span className="dg-strip" style={{ transform: `translateY(${-Number(ch) * 10}%)` }}>{DIGITS}</span>
          </span>
        ) : (
          <span key={chars.length - i} className="roll-sep" aria-hidden>{ch}</span>
        ),
      )}
    </span>
  );
}

export function Countdown({ ms, className }: { ms: number; className?: string }) {
  const { lang } = useApp();
  const t = clockText(ms);
  return t ? <Rolling text={t} className={className} /> : <span className={`${className ?? ''} cd-days`}>{daysText(ms, lang)}</span>;
}

export function Bar({ value, color }: { value: number; color?: string }) {
  return (
    <span className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)}>
      <i style={{ width: `${Math.max(2, value * 100)}%`, ...(color ? { background: color } : {}) }} />
    </span>
  );
}

export function Chip({ kind, children }: { kind: 'now' | 'next' | 'done' | 'changed' | 'cancel' | 'mine' | 'plain'; children: ReactNode }) {
  return <span className={`chip chip-${kind}`}>{children}</span>;
}

export function GuestChip({ lanes }: { lanes: Lane[] }) {
  const { lang } = useApp();
  const c = laneColor(lanes);
  return (
    <span className="chip chip-guest" style={{ '--c': c, '--cb': `${c}26` } as CSSProperties}>
      {shortGuest(lanes, lang)}
    </span>
  );
}

/** Подпись сверху, значение снизу — крупно и понятно. */
export function Kv({ k, children, className }: { k: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={`kv ${className ?? ''}`}>
      <span className="label">{k}</span>
      <div className="kv-v">{children}</div>
    </div>
  );
}

export function timeRange(e: Ev): string {
  return `${e.start}–${e.estEnd ? '~' : ''}${hm(e.e)}`;
}

/** Место: тап открывает карточку места с кнопками карт. */
export function VenueLine({ e }: { e: Ev }) {
  const { venue, open, T } = useApp();
  const v = venue(e.venueId);
  if (!v) return null;
  return (
    <button type="button" className="venue-line" onClick={(ev) => { ev.stopPropagation(); open({ type: 'venue', id: v.id }); }}>
      <Ico as={MapPin} size={15} />
      <span>
        {e.kind === 'transfer' ? '→ ' : ''}
        {v.short}
        {e.venueGuessed && <span className="faint">, {T.approx}</span>}
      </span>
    </button>
  );
}

/** Ответственные: фото и имена; тап — карточка человека с кнопкой «Позвонить». */
export function People({ ids, size = 36, roles, exclude }: { ids: string[]; size?: number; roles?: Record<string, string | undefined>; exclude?: string | null }) {
  const { person, open, now, evs, lang } = useApp();
  const list = ids.filter((id) => id !== exclude);
  if (!list.length) return null;
  return (
    <span className="people">
      {list.map((id) => {
        const p = person(id);
        if (!p) return null;
        const busy = evs.some((e) => isLive(e, now) && e.duties.some((d) => d.personId === id));
        const role = roles?.[id];
        return (
          <button type="button" key={id} className="person-chip" onClick={(ev) => { ev.stopPropagation(); open({ type: 'person', id }); }}>
            <Avatar id={id} name={p.name} size={size} on={busy} />
            <span>
              {p.name}
              {role && role !== 'masul' && <span className="faint">, {ROLE[lang][role as keyof (typeof ROLE)['uz']]}</span>}
            </span>
          </button>
        );
      })}
    </span>
  );
}

export function rolesOf(e: Ev): Record<string, string | undefined> {
  return Object.fromEntries(e.duties.map((d) => [d.personId, d.role]));
}

/** Блок, который ведёт себя как кнопка, но может содержать другие кнопки. */
export function clickable(onClick: () => void) {
  return {
    role: 'button' as const,
    tabIndex: 0,
    onClick,
    onKeyDown: (ev: { key: string; preventDefault(): void; target: EventTarget; currentTarget: EventTarget }) => {
      if (ev.target !== ev.currentTarget) return;
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        onClick();
      }
    },
  };
}

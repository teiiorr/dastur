import type { ReactNode } from 'react';
import { useApp } from '../state.tsx';
import type { Ev } from '../lib/types.ts';
import { clockText, hm } from '../lib/time.ts';
import { daysText, ROLE } from '../lib/i18n.ts';
import { isLive } from '../lib/engine.ts';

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
  return t ? <Rolling text={t} className={className} /> : <span className={className}>{daysText(ms, lang)}</span>;
}

export function Bar({ value, live }: { value: number; live?: boolean }) {
  return (
    <span className={`bar${live ? ' is-live' : ''}`} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)}>
      <i style={{ width: `${Math.max(2, value * 100)}%` }} />
    </span>
  );
}

/** Подпись сверху, значение снизу. */
export function Kv({ k, children }: { k: ReactNode; children: ReactNode }) {
  return (
    <div className="kv">
      <span className="kv-label">{k}</span>
      <div className="kv-value">{children}</div>
    </div>
  );
}

export const timeRange = (e: Ev) => `${e.start}–${e.estEnd ? '~' : ''}${hm(e.e)}`;

/** Место текстом; нажатие открывает карточку места с картой. */
export function VenueLine({ e }: { e: Ev }) {
  const { venue, open, T } = useApp();
  const v = venue(e.venueId);
  if (!v) return null;
  return (
    <button type="button" className="venue-line" onClick={(ev) => { ev.stopPropagation(); open({ type: 'venue', id: v.id }); }}>
      {e.kind === 'transfer' ? '→ ' : ''}
      {v.short}
      {e.venueGuessed ? `, ${T.approx}` : ''}
    </button>
  );
}

/** Ответственные: имена; нажатие открывает карточку человека со звонком. */
export function People({ ids, roles, exclude }: { ids: string[]; roles?: Record<string, string | undefined>; exclude?: string | null }) {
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
          <button type="button" key={id} className={`person-row${busy ? ' is-busy' : ''}`} onClick={(ev) => { ev.stopPropagation(); open({ type: 'person', id }); }}>
            {p.name}
            {role && role !== 'masul' && <span className="faint">, {ROLE[lang][role as keyof (typeof ROLE)['uz']]}</span>}
          </button>
        );
      })}
    </span>
  );
}

export const rolesOf = (e: Ev): Record<string, string | undefined> => Object.fromEntries(e.duties.map((d) => [d.personId, d.role]));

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

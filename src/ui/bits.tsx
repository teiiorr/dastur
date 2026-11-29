import type { CSSProperties, ReactNode } from 'react';
import { useApp } from '../state.tsx';
import type { Ev } from '../lib/types.ts';
import { clockText, hm } from '../lib/time.ts';
import { daysText, ROLE } from '../lib/i18n.ts';
import { isDone, isLive, progressOf } from '../lib/engine.ts';
import { initials } from '../lib/codes.ts';
import { telHref } from '../lib/links.ts';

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

export const timeRange = (e: Ev) => `${e.start}–${hm(e.e)}`;

/**
 * Время пункта как в билете: начало слева красным, конец справа зелёным, одного размера.
 * Между ними линия: впереди — серая (с «МЕНИКИ», если моё), сейчас — полоса хода,
 * прошло — зелёная с ✓.
 */
export function TimeSpan({ e, mid, size }: { e: Ev; mid?: ReactNode; size?: 'l' | 'xl' }) {
  const { now, T } = useApp();
  const live = !e.cancelled && isLive(e, now);
  const done = !e.cancelled && isDone(e, now);
  const state = e.cancelled ? 'cancelled' : live ? 'now' : done ? 'done' : 'next';
  return (
    <span className="tspan" data-state={state} data-size={size}>
      <span className="tspan-start num" aria-label={`${T.startLabel} ${e.start}`}>{e.start}</span>
      <span className="tspan-track" aria-hidden>
        {live ? <Bar value={progressOf(e, now)} live /> : done ? <b className="tspan-mid">✓</b> : mid ? <b className="tspan-mid">{mid}</b> : null}
      </span>
      <span className="tspan-end num" aria-label={`${T.endLabel} ${hm(e.e)}`}>{hm(e.e)}</span>
    </span>
  );
}

/** Подпись автора внизу экрана. */
export function Credit() {
  return (
    <p className="credit">
      Designed and developed by{' '}
      <a href="https://teiior.uz" target="_blank" rel="noreferrer">teiior</a>
    </p>
  );
}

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

/** Круглое фото человека; пока фото нет — инициалы. */
export function Avatar({ id, size = 44 }: { id: string; size?: number }) {
  const { photo, person } = useApp();
  const url = photo(id);
  const name = person(id)?.name ?? '';
  return (
    <span className="av" style={{ '--s': `${size}px` } as CSSProperties} aria-hidden>
      {url ? <img src={url} alt="" decoding="async" /> : initials(name)}
    </span>
  );
}

/** Фото ответственных у пункта: до 4 кружков, дальше «+N». */
export function Faces({ ids, size = 40 }: { ids: string[]; size?: number }) {
  if (!ids.length) return null;
  const shown = ids.slice(0, 4);
  return (
    <span className="faces">
      {shown.map((id) => <Avatar key={id} id={id} size={size} />)}
      {ids.length > shown.length && <span className="faces-more">+{ids.length - shown.length}</span>}
    </span>
  );
}

/**
 * Фото ответственных «как сторис»: большие круги с кольцом и именем снизу, ряд листается вбок.
 * Кольцо: впереди — цветное, сейчас — крутится, прошло — зелёное.
 */
export function Stories({ ids, size = 64, state = 'next' }: { ids: string[]; size?: number; state?: 'next' | 'now' | 'done' }) {
  const { person, open } = useApp();
  if (!ids.length) return null;
  return (
    <span className="stories" style={{ '--s': `${size}px` } as CSSProperties}>
      {ids.map((id, k) => {
        const p = person(id);
        if (!p) return null;
        return (
          <button type="button" key={id} className="story" data-state={state} style={{ '--k': k } as CSSProperties} onClick={(ev) => { ev.stopPropagation(); open({ type: 'person', id }); }}>
            <span className="story-ring"><Avatar id={id} size={size} /></span>
            <span className="story-name">{p.name}</span>
          </button>
        );
      })}
    </span>
  );
}

/** Ответственные: фото, имя и кнопка звонка. */
export function People({ ids, roles, exclude }: { ids: string[]; roles?: Record<string, string | undefined>; exclude?: string | null }) {
  const { person, open, now, evs, lang, contact, T } = useApp();
  const list = ids.filter((id) => id !== exclude);
  if (!list.length) return null;
  return (
    <span className="people">
      {list.map((id) => {
        const p = person(id);
        if (!p) return null;
        const busy = evs.some((e) => isLive(e, now) && e.duties.some((d) => d.personId === id));
        const role = roles?.[id];
        const phone = contact(id).phone;
        return (
          <span key={id} className="person-line">
            <button type="button" className={`person-row${busy ? ' is-busy' : ''}`} onClick={(ev) => { ev.stopPropagation(); open({ type: 'person', id }); }}>
              <Avatar id={id} size={52} />
              <span>
                {p.name}
                {role && role !== 'masul' && <span className="faint">, {ROLE[lang][role as keyof (typeof ROLE)['uz']]}</span>}
              </span>
            </button>
            {phone && <a className="ig-button" data-variant="primary" href={telHref(phone)} onClick={(ev) => ev.stopPropagation()}>{T.call}</a>}
          </span>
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

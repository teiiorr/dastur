import { useState, type CSSProperties, type ReactNode } from 'react';
import { MapPin, Phone } from 'lucide-react';
import { useApp } from '../state.tsx';
import type { Ev } from '../lib/types.ts';
import { initials } from '../lib/codes.ts';
import { clockText, hm } from '../lib/time.ts';
import { daysText, relIn, relLeft, ROLE } from '../lib/i18n.ts';
import { isDone, isLive, progressOf } from '../lib/engine.ts';
import { telHref } from '../lib/links.ts';
import { DoneMark, Ico, KindIcon, Star } from './icons.tsx';

const missing = new Set<string>();

/** Круглое фото человека; если фото нет — инициалы. */
export function Avatar({ id, name, size = 48, on, onClick, dir = 'people' }: {
  id: string; name: string; size?: number; on?: boolean; onClick?: () => void; dir?: string;
}) {
  const src = `${dir}/${id}.jpg`;
  const [err, setErr] = useState(missing.has(src));
  const style = { '--s': `${size}px` } as CSSProperties;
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

export function Progress({ value }: { value: number }) {
  return (
    <span className="prog" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)}>
      <i style={{ width: `${value * 100}%` }} />
    </span>
  );
}

export function Kv({ k, children, className }: { k: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={`kv ${className ?? ''}`}>
      <span className="k caps">{k}</span>
      <div className="v">{children}</div>
    </div>
  );
}

export function timeRange(e: Ev): string {
  return `${e.start}–${e.estEnd ? '~' : ''}${hm(e.e)}`;
}

/** Строка места: тап открывает карточку места с картами. */
export function VenueLine({ e }: { e: Ev }) {
  const { venue, open, T } = useApp();
  const v = venue(e.venueId);
  if (!v) return null;
  const label = `${e.kind === 'transfer' ? '→ ' : ''}${v.short}`;
  return (
    <button type="button" className="venue-line" onClick={(ev) => { ev.stopPropagation(); open({ type: 'venue', id: v.id }); }}>
      <Ico as={MapPin} size={16} />
      <span>
        {label}
        {e.venueGuessed && <span className="faint">, {T.approx}</span>}
      </span>
    </button>
  );
}

/** Ответственные: фото и имена; тап — карточка человека со звонком. */
export function People({ ids, size = 40, roles, exclude }: { ids: string[]; size?: number; roles?: Record<string, string | undefined>; exclude?: string | null }) {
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
            <span className="person-chip-name">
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

/** Пункт в карточке гостя или таймера: иконка, название, время, прогресс и время конца. */
export function EventLine({ e, showPeople = true, exclude }: { e: Ev; showPeople?: boolean; exclude?: string | null }) {
  const { now, lang, T, open } = useApp();
  const live = isLive(e, now);
  const done = isDone(e, now);
  return (
    <div className={`ev-line${live ? ' is-live' : ''}`} {...clickable(() => open({ type: 'event', id: e.id }))}>
      <span className="ev-line-title">
        <KindIcon kind={e.kind} size={20} className={e.critical || live ? 'gold' : ''} />
        {e.critical && <Star size={16} strokeWidth={1.5} className="gold" aria-hidden />}
        <span>{e.title}</span>
      </span>
      <span className="ev-line-meta">
        <span className="tnum">{timeRange(e)}</span>
        {done && <span className="ok">{T.done}</span>}
        {!live && !done && <span className="muted">{relIn(e.s - now, lang)}</span>}
      </span>
      {live && (
        <span className="ev-line-prog">
          <Progress value={progressOf(e, now)} />
          <span className="ev-line-prog-text">
            <span>{relLeft(e.e - now, lang)}</span>
            <span className="muted">{T.endsAt} {e.estEnd ? '~' : ''}{hm(e.e)}</span>
          </span>
        </span>
      )}
      <VenueLine e={e} />
      {showPeople && e.duties.length > 0 && <People ids={e.duties.map((d) => d.personId)} roles={rolesOf(e)} exclude={exclude} />}
    </div>
  );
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

export function PhoneButton({ phone, label }: { phone?: string; label: string }) {
  if (!phone) return null;
  return (
    <a className="btn btn-icon" href={telHref(phone)} aria-label={label}>
      <Ico as={Phone} size={18} />
    </a>
  );
}

export function Done({ e }: { e: Ev }) {
  const { now } = useApp();
  return isDone(e, now) ? <DoneMark /> : null;
}

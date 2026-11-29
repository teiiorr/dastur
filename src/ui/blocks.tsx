import { IconChevronRight, IconNavigation, IconUserCheck } from '@tabler/icons-react';
import { useApp } from '../state.tsx';
import type { Ev } from '../lib/types.ts';
import { dayKey, hm, MIN } from '../lib/time.ts';
import { fmtDate, guestLabel, relIn, relLeft, ROLE } from '../lib/i18n.ts';
import { handover, isDone, isLive, isMine, myTask, progressOf } from '../lib/engine.ts';
import { googleHref, yandexHref } from '../lib/links.ts';
import { Bar, clickable, Countdown, Kv, People, rolesOf, timeRange, VenueLine } from './bits.tsx';
import { DoneMark, Ico, IconStar, KindIcon } from './icons.tsx';

/** Строка программы: время, иконка по смыслу, что, кто, где. Прошло — галочка, сейчас — синим. */
export function EventRow({ e }: { e: Ev }) {
  const app = useApp();
  const { now, open, lang, changed, T, me, person } = app;
  const live = isLive(e, now);
  const done = isDone(e, now);
  const ch = changed.get(e.id);
  const mineRow = !!me && isMine(e, me);
  const cls = ['ev', live && 'is-now', done && 'is-done', e.cancelled && 'is-cancelled'].filter(Boolean).join(' ');
  const who = e.duties.map((d) => person(d.personId)?.name).filter(Boolean).join(', ');
  return (
    <li className={cls} id={live ? undefined : undefined} {...clickable(() => open({ type: 'event', id: e.id }))}>
      <span className="ev-time">
        <span className="ev-start">{e.start}</span>
        <span className="ev-end">{e.estEnd ? '~' : ''}{hm(e.e)}</span>
      </span>
      <span className="ev-icon">{done ? <DoneMark /> : <KindIcon kind={e.kind} />}</span>
      <span className="ev-body">
        {live && <span className="ev-state">{T.now}</span>}
        <span className="ev-title">
          {e.critical && <IconStar size={16} stroke={1.75} className="ev-star" aria-hidden />}
          {e.title}
        </span>
        <span className="ev-meta">{guestLabel(e.lanes, lang, app.guestNames)}</span>
        <VenueLine e={e} />
        {who && <span className="ev-sub">{who}</span>}
        {live && (
          <span className="ev-live">
            <Bar value={progressOf(e, now)} />
            <span className="ev-sub">{relLeft(e.e - now, lang)}, {T.untilT(hm(e.e))}</span>
          </span>
        )}
        {ch && !e.cancelled && (
          <span className="ev-note warning">
            {T.changed}{ch.wasStart && ch.wasStart !== e.start ? `: ${ch.wasStart} → ${e.start}` : ''}
          </span>
        )}
        {e.cancelled && <span className="ev-note danger">{T.cancelled}</span>}
      </span>
      {mineRow && <Ico as={IconUserCheck} size={20} className="ev-mine" />}
      <Ico as={IconChevronRight} size={18} className="ev-chev" />
    </li>
  );
}

/** Карточка «Ваша задача»: отсчёт, что, где, с кем, от кого принять и кому передать. */
export function MyTask() {
  const app = useApp();
  const { evs, now, me, T, lang, open, venue } = app;
  if (!me) return null;
  const task = myTask(evs, me, now);
  if (!task) {
    return (
      <section className="ig-glass ig-card mytask">
        <h2 className="ig-section-title">{T.yourTask}</h2>
        <p className="muted">{T.allDone}</p>
      </section>
    );
  }
  const { ev, live } = task;
  const left = live ? ev.e - now : ev.s - now;
  const state = live ? 'live' : left <= 5 * MIN ? 'urgent' : left <= 30 * MIN ? 'prep' : 'normal';
  const today = dayKey(ev.s) === dayKey(now);
  const role = ev.duties.find((d) => d.personId === me)?.role;
  const { prev, next } = handover(evs, ev, me);
  const colleagues = ev.duties.map((d) => d.personId).filter((id) => id !== me);
  const v = venue(ev.venueId);
  return (
    <section className="ig-glass ig-card mytask" data-state={state}>
      <div className="ig-section-head">
        <h2 className="ig-section-title">{T.yourTask}</h2>
        <span className="ig-section-meta">{live ? T.endsIn : T.startsIn}</span>
      </div>
      <div className="mytask-count">
        <span className="mytask-when">{live ? T.yourTaskNow : relIn(ev.s - now, lang)}</span>
        <Countdown ms={left} className="mytask-digits" />
      </div>
      {live && <Bar value={progressOf(ev, now)} />}
      <div className="mytask-ev" {...clickable(() => open({ type: 'event', id: ev.id }))}>
        <span className="mytask-icon"><KindIcon kind={ev.kind} size={26} /></span>
        <span className="mytask-ev-body">
          <span className="mytask-title">
            {ev.critical && <IconStar size={18} stroke={1.75} className="ev-star" aria-hidden />}
            {ev.title}
          </span>
          <span className="mytask-time">
            {timeRange(ev)}
            {!today && `, ${fmtDate(ev.s, lang)}`}
          </span>
          <span className="ev-meta">
            {guestLabel(ev.lanes, lang, app.guestNames)}
            {role && role !== 'masul' ? `, ${ROLE[lang][role]}` : ''}
          </span>
          <VenueLine e={ev} />
        </span>
      </div>
      {v && !v.noMap && (
        <div className="actions">
          <a className="ig-button" data-variant="primary" href={yandexHref(v)} target="_blank" rel="noreferrer">
            <Ico as={IconNavigation} /> {T.yandex}
          </a>
          <a className="ig-button" data-variant="outline" href={googleHref(v)} target="_blank" rel="noreferrer">{T.google}</a>
        </div>
      )}
      {colleagues.length > 0 && <Kv k={T.together}><People ids={colleagues} roles={rolesOf(ev)} /></Kv>}
      {prev && (
        <Kv k={T.from}>
          <button type="button" className="link-line" onClick={() => open({ type: 'event', id: prev.id })}>{prev.start} {prev.title}</button>
          <People ids={prev.duties.map((d) => d.personId)} exclude={me} size={32} />
        </Kv>
      )}
      {next && (
        <Kv k={T.to}>
          <button type="button" className="link-line" onClick={() => open({ type: 'event', id: next.id })}>{next.start} {next.title}</button>
          <People ids={next.duties.map((d) => d.personId)} exclude={me} size={32} />
        </Kv>
      )}
    </section>
  );
}

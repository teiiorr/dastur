import { useApp } from '../state.tsx';
import type { Ev } from '../lib/types.ts';
import { dayKey, hm, MIN } from '../lib/time.ts';
import { fmtDate, guestLabel, relLeft, ROLE, shortGuest } from '../lib/i18n.ts';
import { handover, isDone, isLive, myTask, progressOf } from '../lib/engine.ts';
import { clickable, Countdown, Kv, People, Progress, rolesOf, timeRange, VenueLine } from './bits.tsx';
import { DoneMark, KindIcon, Star } from './icons.tsx';

/** Строка пункта в списках: время, гость, иконка, название, место, масъуллар. До текущего момента — галочка. */
export function EventRow({ e, people = true, exclude }: { e: Ev; people?: boolean; exclude?: string | null }) {
  const { now, open, lang, changed, T } = useApp();
  const live = isLive(e, now);
  const done = isDone(e, now);
  const ch = changed.get(e.id);
  const cls = ['row', live && 'is-live', done && 'is-done', e.cancelled && 'is-cancelled'].filter(Boolean).join(' ');
  return (
    <div className={cls} id={`ev-${e.id}`} {...clickable(() => open({ type: 'event', id: e.id }))}>
      <span className="row-time">
        <span className="tnum row-start">{e.start}</span>
        <span className="tnum faint">{e.estEnd ? '~' : ''}{hm(e.e)}</span>
        <span className="caps row-guest">{shortGuest(e.lanes, lang)}</span>
      </span>
      <span className="row-icon">
        {done ? <DoneMark size={20} /> : <KindIcon kind={e.kind} size={22} className={live || e.critical ? 'gold' : ''} />}
      </span>
      <span className="row-main">
        <span className="row-title">
          {e.critical && <Star size={16} strokeWidth={1.5} className="gold" aria-hidden />}
          <span>{e.title}</span>
        </span>
        {e.cancelled && <span className="err small">{T.cancelled}</span>}
        {ch && !e.cancelled && (
          <span className="warn small">
            {T.changed}
            {ch.wasStart && ch.wasStart !== e.start && <> <s>{ch.wasStart}</s></>}
          </span>
        )}
        {live && (
          <span className="row-prog">
            <Progress value={progressOf(e, now)} />
            <span className="ev-line-prog-text small">
              <span>{relLeft(e.e - now, lang)}</span>
              <span className="muted">{T.endsAt} {e.estEnd ? '~' : ''}{hm(e.e)}</span>
            </span>
          </span>
        )}
        <VenueLine e={e} />
        {people && e.duties.length > 0 && <People ids={e.duties.map((d) => d.personId)} roles={rolesOf(e)} size={36} exclude={exclude} />}
      </span>
    </div>
  );
}

function Stage({ e }: { e: Ev }) {
  const { open, me } = useApp();
  return (
    <>
      <button type="button" className="link-line" onClick={() => open({ type: 'event', id: e.id })}>
        <span className="tnum">{e.start}</span> {e.title}
      </button>
      <People ids={e.duties.map((d) => d.personId)} exclude={me} size={40} />
    </>
  );
}

/** Таймер до моей следующей задачи (или до конца текущей). */
export function MyTimer() {
  const app = useApp();
  const { evs, now, me, T, lang, open } = app;
  if (!me) return null;
  const task = myTask(evs, me, now);
  if (!task) {
    return (
      <section className="block timer">
        <Kv k={T.task}>{T.allDone}</Kv>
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
  return (
    <section className={`block timer timer-${state}`} aria-live="off">
      {!live && !today && <Kv k={T.today}>{T.noMoreToday}</Kv>}
      <Kv k={live ? T.untilEnd : T.until} className="kv-timer">
        <Countdown ms={left} className="display timer-num" />
        {live && <div className="ok">{T.yourTaskNow}</div>}
      </Kv>
      <Kv k={T.task}>
        <button type="button" className="link-line task-title" onClick={() => open({ type: 'event', id: ev.id })}>
          <KindIcon kind={ev.kind} size={22} className="gold" />
          {ev.critical && <Star size={18} strokeWidth={1.5} className="gold" aria-hidden />}
          <span>{ev.title}</span>
        </button>
      </Kv>
      <Kv k={T.time}>
        <span className="tnum">{timeRange(ev)}</span>
        {!today && <span className="muted"> {fmtDate(ev.s, lang)}</span>}
        {live && (
          <span className="row-prog">
            <Progress value={progressOf(ev, now)} />
            <span className="ev-line-prog-text small">
              <span>{relLeft(ev.e - now, lang)}</span>
              <span className="muted">{T.endsAt} {ev.estEnd ? '~' : ''}{hm(ev.e)}</span>
            </span>
          </span>
        )}
      </Kv>
      <Kv k={T.guest}>{guestLabel(ev.lanes, lang, app.guestNames)}</Kv>
      {ev.venueId && <Kv k={T.place}><VenueLine e={ev} /></Kv>}
      {role && role !== 'masul' && <Kv k={T.role}>{ROLE[lang][role]}</Kv>}
      {colleagues.length > 0 && <Kv k={T.together}><People ids={colleagues} size={48} /></Kv>}
      {prev && <Kv k={T.from}><Stage e={prev} /></Kv>}
      {next && <Kv k={T.to}><Stage e={next} /></Kv>}
    </section>
  );
}

export function isDoneOrLive(e: Ev, t: number) {
  return isDone(e, t) || isLive(e, t);
}

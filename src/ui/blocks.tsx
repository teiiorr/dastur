import type { CSSProperties } from 'react';
import { BellRing, Navigation } from 'lucide-react';
import { useApp } from '../state.tsx';
import type { Ev } from '../lib/types.ts';
import { dayKey, hm, MIN } from '../lib/time.ts';
import { fmtDate, guestLabel, relIn, relLeft, ROLE } from '../lib/i18n.ts';
import { handover, isDone, isLive, isMine, myTask, progressOf } from '../lib/engine.ts';
import { googleHref, yandexHref } from '../lib/links.ts';
import { Bar, Chip, clickable, Countdown, GuestChip, People, rolesOf, timeRange, VenueLine } from './bits.tsx';
import { DoneMark, Ico, KindTile, laneColor, Star } from './icons.tsx';

/** Строка программы: время, цветная иконка, название, гость, место, ответственные, состояние. */
export function EventRow({ e, i = 0, showPeople = true }: { e: Ev; i?: number; showPeople?: boolean }) {
  const { now, open, lang, changed, T, me, person } = useApp();
  const live = isLive(e, now);
  const done = isDone(e, now);
  const ch = changed.get(e.id);
  const mineRow = !!me && isMine(e, me);
  const cls = ['erow', 'appear', live && 'is-now', done && 'is-done', mineRow && 'is-mine', e.cancelled && 'is-cancelled'].filter(Boolean).join(' ');
  return (
    <div className={cls} style={{ '--i': Math.min(i, 12), '--g': laneColor(e.lanes) } as CSSProperties} {...clickable(() => open({ type: 'event', id: e.id }))}>
      <div className="erow-time tnum">
        <span className="erow-start">{e.start}</span>
        <span className="erow-end">{e.estEnd ? '~' : ''}{hm(e.e)}</span>
      </div>
      <KindTile kind={e.kind} size={42} />
      <div className="erow-body">
        <div className="erow-title">
          {e.critical && <Star size={16} strokeWidth={2} className="gold" aria-hidden />}
          <span>{e.title}</span>
        </div>
        <div className="erow-meta">
          <GuestChip lanes={e.lanes} />
          {done && <Chip kind="done"><DoneMark size={13} /> {T.done}</Chip>}
          {live && <Chip kind="now">{T.now}</Chip>}
          {mineRow && !done && <Chip kind="mine">{T.mine}</Chip>}
          {ch && !e.cancelled && <Chip kind="changed">{T.changed}{ch.wasStart && ch.wasStart !== e.start ? ` ${ch.wasStart}→${e.start}` : ''}</Chip>}
          {e.cancelled && <Chip kind="cancel">{T.cancelled}</Chip>}
        </div>
        {live && (
          <div className="erow-live">
            <Bar value={progressOf(e, now)} />
            <span className="small">{relLeft(e.e - now, lang)}, {T.untilT(hm(e.e))}</span>
          </div>
        )}
        <VenueLine e={e} />
        {showPeople && e.duties.length > 0 && (
          <div className="erow-people small muted">{e.duties.map((d) => person(d.personId)?.name).filter(Boolean).join(', ')}</div>
        )}
      </div>
    </div>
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
      <section className="card card-mine appear">
        <div className="card-label"><Ico as={BellRing} size={18} /> {T.yourTask}</div>
        <p className="big">{T.allDone}</p>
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
    <section className={`card card-mine mytask-${state} appear`}>
      <div className="card-label"><Ico as={BellRing} size={18} /> {T.yourTask}</div>
      <div className="mytask-count">
        <span className="mytask-when">{live ? T.yourTaskNow : relIn(ev.s - now, lang)}</span>
        <Countdown ms={left} className="mytask-digits" />
        <span className="small muted">{live ? T.endsIn : T.startsIn}</span>
      </div>
      {live && <Bar value={progressOf(ev, now)} />}
      <div className="mytask-ev" {...clickable(() => open({ type: 'event', id: ev.id }))}>
        <KindTile kind={ev.kind} size={52} />
        <div className="mytask-ev-body">
          <div className="mytask-title">
            {ev.critical && <Star size={18} strokeWidth={2} className="gold" aria-hidden />} {ev.title}
          </div>
          <div className="mytask-time tnum">
            {timeRange(ev)}
            {!today && <span className="muted"> {fmtDate(ev.s, lang)}</span>}
          </div>
          <div className="erow-meta">
            <GuestChip lanes={ev.lanes} />
            <span className="small muted">{guestLabel(ev.lanes, lang, app.guestNames)}</span>
            {role && role !== 'masul' && <Chip kind="plain">{ROLE[lang][role]}</Chip>}
          </div>
          <VenueLine e={ev} />
        </div>
      </div>
      {v && !v.noMap && (
        <div className="actions">
          <a className="btn btn-primary" href={yandexHref(v)} target="_blank" rel="noreferrer"><Ico as={Navigation} size={18} /> {T.yandex}</a>
          <a className="btn" href={googleHref(v)} target="_blank" rel="noreferrer">{T.google}</a>
        </div>
      )}
      {colleagues.length > 0 && (
        <div className="mytask-row">
          <span className="label">{T.together}</span>
          <People ids={colleagues} size={40} roles={rolesOf(ev)} />
        </div>
      )}
      {prev && <Stage label={T.from} e={prev} />}
      {next && <Stage label={T.to} e={next} />}
    </section>
  );
}

function Stage({ label, e }: { label: string; e: Ev }) {
  const { open, me } = useApp();
  return (
    <div className="mytask-row">
      <span className="label">{label}</span>
      <button type="button" className="link-line" onClick={() => open({ type: 'event', id: e.id })}>
        <span className="tnum">{e.start}</span> {e.title}
      </button>
      <People ids={e.duties.map((d) => d.personId)} exclude={me} size={36} />
    </div>
  );
}

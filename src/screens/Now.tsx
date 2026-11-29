import { useState, type CSSProperties } from 'react';
import { useApp } from '../state.tsx';
import type { Ev, Guest } from '../lib/types.ts';
import { dayKey, hm } from '../lib/time.ts';
import { BOTH, fmtDate, fmtDay, relIn, relLeft } from '../lib/i18n.ts';
import { dayEvents, departureOf, guestPhase, inLane, isDone, laneNow, myTask } from '../lib/engine.ts';
import { clickable, Rolling, Stories, TimeSpan } from '../ui/bits.tsx';
import { EventRow } from '../ui/blocks.tsx';

/**
 * Самый верх: часы и СЛЕДУЮЩЕЕ ЗАДАНИЕ человека с фото тех, кто с ним.
 * Нажатие на карточку открывает «Менинг вазифаларим» (у админа — всю программу).
 */
function Hero() {
  const { now, lang, evs, T, me, go } = useApp();
  const task = me ? myTask(evs, me, now) : null;
  const next = !me ? evs.find((e) => !e.cancelled && e.e > now) ?? null : null;
  const ev = task?.ev ?? next;
  const live = task ? task.live : !!next && next.s <= now;
  const team = ev ? ev.duties.map((d) => d.personId).filter((id) => id !== me) : [];
  return (
    <section className={`ig-glass ig-card hero appear${live ? ' is-live' : ''}`} {...clickable(() => go(me ? 'mine' : 'program'))}>
      <Rolling text={hm(now)} className="hero-clock" />
      <span className="hero-date">{fmtDay(now, lang)}</span>
      {ev ? (
        <span className="hero-next">
          <span className="hero-next-label">
            {live && <span className="pulse" aria-hidden />}
            {me ? (live ? T.yourTaskNow : T.yourTask) : T.nextEvent}
          </span>
          {dayKey(ev.s) !== dayKey(now) && <span className="hero-next-day">{fmtDate(ev.s, lang)}</span>}
          <TimeSpan e={ev} size="l" />
          <span className="hero-next-title">{ev.title}</span>
          <span className="hero-next-when">{live ? relLeft(ev.e - now, lang) : relIn(ev.s - now, lang)}</span>
          <Stories ids={team} size={64} state={live ? 'now' : 'next'} />
        </span>
      ) : (
        me && <span className="hero-next-title success">✓ {T.allDone}</span>
      )}
      <span className="hero-go">{me ? T.tabMine : T.tabProgram} →</span>
    </section>
  );
}

/** Гость: что сейчас, до скольки, что дальше. */
function GuestCard({ g, title, i }: { g: Guest; title?: string; i: number }) {
  const { evs, now, T, lang, open } = useApp();
  const phase = guestPhase(evs, g, now);
  const ln = laneNow(evs, g.id, now);
  const dep = departureOf(evs, g);
  const goTo = (e: Ev) => clickable(() => open({ type: 'event', id: e.id }));
  return (
    <section className="ig-glass ig-card guest appear" style={{ '--i': i } as CSSProperties}>
      <h3 className="guest-title">{title ?? g.name}</h3>
      {phase === 'departed' ? (
        <p className="g-free">✓ {T.departed}{dep ? `, ${fmtDate(dep.s, lang)}` : ''}</p>
      ) : phase === 'before' ? (
        <p className="g-free">{T.notArrived}</p>
      ) : (
        <>
          {ln.cur ? (
            <div className="g-now" {...goTo(ln.cur)}>
              <span className="g-label"><span className="pulse" aria-hidden />{T.nowLive}</span>
              <TimeSpan e={ln.cur} />
              <span className="g-title">{ln.cur.title}</span>
              <Stories ids={ln.cur.duties.map((d) => d.personId)} size={52} state="now" />
            </div>
          ) : (
            <p className="g-free">{T.free}</p>
          )}
          {ln.next && (
            <div className="g-next" {...goTo(ln.next)}>
              <span className="g-label">{T.next}</span>
              <TimeSpan e={ln.next} />
              <span className="g-next-title">{ln.next.title}</span>
              <Stories ids={ln.next.duties.map((d) => d.personId)} size={48} />
            </div>
          )}
        </>
      )}
    </section>
  );
}

function Guests() {
  const { evs, now, data, lang, T } = useApp();
  const guests = data!.program.guests;
  const rob = guests.find((g) => g.id === 'rob')!;
  const walter = guests.find((g) => g.id === 'walter')!;
  const pietro = guests.find((g) => g.id === 'pietro');
  const r = laneNow(evs, 'rob', now);
  const w = laneNow(evs, 'walter', now);
  const together = guestPhase(evs, rob, now) === 'here' && guestPhase(evs, walter, now) === 'here' && r.cur && w.cur && r.cur.id === w.cur.id;
  const showPietro = pietro && guestPhase(evs, pietro, now) === 'here' && evs.some((e) => inLane(e, 'pietro') && dayKey(e.s) === dayKey(now));
  return (
    <section className="block-section">
      <h2 className="section-title appear" style={{ '--i': 1 } as CSSProperties}>{T.guests}</h2>
      <div className="guests">
        {together ? (
          <GuestCard g={rob} title={BOTH[lang]} i={2} />
        ) : (
          <>
            <GuestCard g={rob} i={2} />
            <GuestCard g={walter} i={3} />
          </>
        )}
        {showPietro && pietro && <GuestCard g={pietro} i={4} />}
      </div>
    </section>
  );
}

function Today() {
  const { evs, now, T } = useApp();
  const [showPast, setShowPast] = useState(false);
  const list = dayEvents(evs, dayKey(now));
  const past = list.filter((e) => isDone(e, now));
  const rest = list.filter((e) => !isDone(e, now));
  const nextAny = list.length === 0 ? evs.find((e) => e.s > now) : null;
  return (
    <section className="block-section">
      <h2 className="section-title appear" style={{ '--i': 4 } as CSSProperties}>{T.today}</h2>
      <div className="ig-card list-card appear" data-variant="solid" style={{ '--i': 5 } as CSSProperties}>
        <ul className="ig-rows ev-list">
          {past.length > 0 && (
            <li className="past-row" {...clickable(() => setShowPast(!showPast))}>
              <span className="ev-done">✓</span>
              <span className="grow">{T.pastN(past.length)}</span>
              <span className="faint">{showPast ? T.hide : T.show}</span>
            </li>
          )}
          {showPast && past.map((e, i) => <EventRow key={e.id} e={e} i={i} />)}
          {rest.map((e, i) => <EventRow key={e.id} e={e} i={i} />)}
          {list.length === 0 && <li className="muted">{T.nothingToday}</li>}
          {nextAny && <EventRow e={nextAny} />}
        </ul>
      </div>
    </section>
  );
}

export function Now() {
  const { T, offline, unseen, open, admin } = useApp();
  return (
    <div className="content screen">
      <Hero />
      {offline && <p className="notice appear">{T.offline}</p>}
      {unseen > 0 && <p className="notice warning appear" {...clickable(() => open({ type: 'changes' }))}>{T.programUpdated}</p>}
      {admin && (
        <button type="button" className="ig-button wide appear" data-variant="primary" data-size="l" onClick={() => open({ type: 'edit', id: null })}>
          + {T.addEvent}
        </button>
      )}
      <Guests />
      <Today />
    </div>
  );
}

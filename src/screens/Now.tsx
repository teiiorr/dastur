import { useState, type CSSProperties } from 'react';
import { useApp } from '../state.tsx';
import type { Ev, Guest } from '../lib/types.ts';
import { dayKey, hm } from '../lib/time.ts';
import { BOTH, fmtDate, fmtDay } from '../lib/i18n.ts';
import { dayEvents, dayStats, departureOf, guestPhase, inLane, isDone, laneNow, progressOf } from '../lib/engine.ts';
import { Bar, clickable, Rolling } from '../ui/bits.tsx';
import { CountUp, EventRow, MyTask } from '../ui/blocks.tsx';

/** Часы, дата и сколько пунктов сегодня уже прошло. */
function Hero() {
  const { now, lang, evs, T } = useApp();
  const s = dayStats(evs, now);
  return (
    <section className="ig-glass ig-card hero appear">
      <Rolling text={hm(now)} className="hero-clock" />
      <span className="hero-date">{fmtDay(now, lang)}</span>
      {s && (
        <span className="hero-prog">
          <Bar value={s.done / s.total} />
          <span className="hero-count num"><CountUp value={s.done} /> / {s.total} {T.dayDone}</span>
        </span>
      )}
    </section>
  );
}

/** Гость: что сейчас, до скольки, что дальше. */
function GuestCard({ g, title, i }: { g: Guest; title?: string; i: number }) {
  const { evs, now, T, lang, open } = useApp();
  const phase = guestPhase(evs, g, now);
  const ln = laneNow(evs, g.id, now);
  const dep = departureOf(evs, g);
  const go = (e: Ev) => clickable(() => open({ type: 'event', id: e.id }));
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
            <div className="g-now" {...go(ln.cur)}>
              <span className="g-label tint"><span className="pulse" aria-hidden />{T.nowLive}</span>
              <span className="g-title">{ln.cur.title}</span>
              <Bar value={progressOf(ln.cur, now)} live />
              <span className="g-until tint num">{T.untilT(`${ln.cur.estEnd ? '~' : ''}${hm(ln.cur.e)}`)}</span>
            </div>
          ) : (
            <p className="g-free">{T.free}</p>
          )}
          {ln.next && (
            <div className="g-next" {...go(ln.next)}>
              <span className="g-label num">{T.next} {ln.next.start}</span>
              <span className="g-next-title">{ln.next.title}</span>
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
      <h2 className="section-title appear" style={{ '--i': 2 } as CSSProperties}>{T.guests}</h2>
      <div className="guests">
        {together ? (
          <GuestCard g={rob} title={BOTH[lang]} i={3} />
        ) : (
          <>
            <GuestCard g={rob} i={3} />
            <GuestCard g={walter} i={4} />
          </>
        )}
        {showPietro && pietro && <GuestCard g={pietro} i={5} />}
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
      <h2 className="section-title appear" style={{ '--i': 5 } as CSSProperties}>{T.today}</h2>
      <div className="ig-card list-card appear" data-variant="solid" style={{ '--i': 6 } as CSSProperties}>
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
      <MyTask />
      <Guests />
      <Today />
    </div>
  );
}

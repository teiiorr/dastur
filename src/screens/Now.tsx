import { useState, type CSSProperties } from 'react';
import { History, Plus, Star as StarIcon, WifiOff } from 'lucide-react';
import { useApp } from '../state.tsx';
import type { Ev, Guest } from '../lib/types.ts';
import { abs, dayKey, hm } from '../lib/time.ts';
import { BOTH, fmtDate, fmtDay, relIn, relLeft } from '../lib/i18n.ts';
import { dayEvents, dayStats, departureOf, guestPhase, inLane, isDone, laneNow, nextCritical, progressOf } from '../lib/engine.ts';
import { TopBar } from '../ui/chrome.tsx';
import { Bar, Chip, clickable, Countdown, Rolling, VenueLine } from '../ui/bits.tsx';
import { EventRow, MyTask } from '../ui/blocks.tsx';
import { GUEST_COLOR, Ico, KindTile } from '../ui/icons.tsx';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function HeroCard() {
  const { now, lang, T, data, evs } = useApp();
  const day = data!.program.days.find((d) => d.date === dayKey(now));
  const s = dayStats(evs, now);
  return (
    <section className="card hero-card appear">
      <Rolling text={hm(now)} className="clock-big" />
      <div className="hero-date">
        <span>{cap(fmtDay(now, lang))}</span>
        {day && <Chip kind="plain">{T.dayOf(day.n, data!.program.days.length)}</Chip>}
      </div>
      {s && (
        <div className="hero-prog">
          <Bar value={s.done / s.total} color="var(--green)" />
          <div className="hero-prog-text">
            <span><b className="tnum">{s.done}</b> / {s.total} {T.dayDone}</span>
            <span>{T.dayEnd} <b className="tnum">{s.estEnd ? '~' : ''}{hm(s.end)}</b></span>
          </div>
        </div>
      )}
    </section>
  );
}

function Alerts() {
  const { evs, now, T, open, unseen, offline, lang } = useApp();
  const crit = nextCritical(evs, now);
  return (
    <>
      {offline && <div className="alert appear"><Ico as={WifiOff} size={20} /><span>{T.offline}</span></div>}
      {unseen > 0 && (
        <div className="alert alert-warn appear" {...clickable(() => open({ type: 'changes' }))}>
          <Ico as={History} size={20} />
          <span className="alert-text"><b>{T.programUpdated}</b><span className="small">{T.changesN(unseen)}</span></span>
        </div>
      )}
      {crit && (
        <div className="alert alert-gold appear" {...clickable(() => open({ type: 'event', id: crit.id }))}>
          <Ico as={StarIcon} size={22} />
          <span className="alert-text"><b>{crit.title}</b><span className="small">{crit.start}, {relIn(crit.s - now, lang)}</span></span>
          <Countdown ms={crit.s - now} className="alert-count" />
        </div>
      )}
    </>
  );
}

function NowItem({ e, upcoming }: { e: Ev; upcoming?: boolean }) {
  const { now, lang, T, open, person } = useApp();
  return (
    <div className={`now-item${upcoming ? ' is-next' : ''}`} {...clickable(() => open({ type: 'event', id: e.id }))}>
      <KindTile kind={e.kind} size={46} />
      <div className="now-item-body">
        <div className="now-item-top">
          {upcoming ? <Chip kind="next">{T.next} {e.start}</Chip> : <Chip kind="now">{T.now}</Chip>}
          {upcoming ? <span className="small muted">{relIn(e.s - now, lang)}</span> : <span className="small">{T.untilT(`${e.estEnd ? '~' : ''}${hm(e.e)}`)}</span>}
        </div>
        <div className="now-item-title">{e.title}</div>
        {!upcoming && (
          <div className="erow-live">
            <Bar value={progressOf(e, now)} />
            <span className="small muted">{relLeft(e.e - now, lang)}</span>
          </div>
        )}
        <VenueLine e={e} />
        {e.duties.length > 0 && <div className="small muted">{e.duties.map((d) => person(d.personId)?.name).filter(Boolean).join(', ')}</div>}
      </div>
    </div>
  );
}

function GuestCard({ g }: { g: Guest }) {
  const { evs, now, T, lang, venue } = useApp();
  const phase = guestPhase(evs, g, now);
  const color = GUEST_COLOR[g.id];
  if (phase === 'departed') {
    const dep = departureOf(evs, g);
    return (
      <div className="guest-gone" style={{ '--g': color } as CSSProperties}>
        <span className="guest-name">{g.name}</span>
        <Chip kind="done">{T.departed}{dep ? ` ${fmtDate(dep.s, lang)} ${dep.start}` : ''}</Chip>
      </div>
    );
  }
  const ln = laneNow(evs, g.id, now);
  const where = ln.last?.venueId ? venue(ln.last.venueId) : undefined;
  return (
    <section className="card guest-card appear" style={{ '--g': color } as CSSProperties}>
      <div className="guest-head">
        <span className="guest-name">{g.name}</span>
        {g.companion && <span className="small muted">+ {g.companion}</span>}
      </div>
      {phase === 'before' ? (
        <p className="muted">{T.notArrived}: {fmtDate(abs(g.arrival.date, g.arrival.time), lang)} {g.arrival.time}</p>
      ) : (
        <>
          {ln.cur ? (
            <NowItem e={ln.cur} />
          ) : (
            <div className="guest-free">
              <Chip kind="plain">{T.free}</Chip>
              {where && <span className="small muted">{where.short}{ln.last?.venueGuessed ? `, ${T.approx}` : ''}</span>}
            </div>
          )}
          {ln.next && <NowItem e={ln.next} upcoming />}
        </>
      )}
    </section>
  );
}

function GuestsNow() {
  const { evs, now, data, lang } = useApp();
  const guests = data!.program.guests;
  const rob = guests.find((g) => g.id === 'rob')!;
  const walter = guests.find((g) => g.id === 'walter')!;
  const pietro = guests.find((g) => g.id === 'pietro');
  const r = laneNow(evs, 'rob', now);
  const w = laneNow(evs, 'walter', now);
  const together = guestPhase(evs, rob, now) === 'here' && guestPhase(evs, walter, now) === 'here' && r.cur && w.cur && r.cur.id === w.cur.id;
  const pPhase = pietro ? guestPhase(evs, pietro, now) : 'departed';
  const showPietro = pietro && pPhase === 'here' && evs.some((e) => inLane(e, 'pietro') && dayKey(e.s) === dayKey(now));
  return (
    <div className="guests">
      {together ? (
        <section className="card guest-card appear" style={{ '--g': GUEST_COLOR.both } as CSSProperties}>
          <div className="guest-head"><span className="guest-name">{BOTH[lang]}</span></div>
          <NowItem e={r.cur!} />
          {r.next && <NowItem e={r.next} upcoming />}
          {w.next && r.next?.id !== w.next.id && <NowItem e={w.next} upcoming />}
        </section>
      ) : (
        <>
          <GuestCard g={rob} />
          <GuestCard g={walter} />
        </>
      )}
      {showPietro && pietro && <GuestCard g={pietro} />}
    </div>
  );
}

function Today() {
  const { evs, now, T, admin, open } = useApp();
  const [showPast, setShowPast] = useState(false);
  const list = dayEvents(evs, dayKey(now));
  const past = list.filter((e) => isDone(e, now));
  const rest = list.filter((e) => !isDone(e, now));
  const nextDay = list.length === 0 ? evs.find((e) => e.s > now) : null;
  return (
    <section className="section">
      <div className="section-head">
        <h2 className="h2">{T.todayProgram}</h2>
        {admin && <button type="button" className="btn btn-small" onClick={() => open({ type: 'edit', id: null })}><Ico as={Plus} size={16} /> {T.addEvent}</button>}
      </div>
      {past.length > 0 && (
        <button type="button" className="past-toggle" onClick={() => setShowPast(!showPast)}>
          <span className="done-mark">✓</span> {T.pastN(past.length)} <span className="muted">{showPast ? T.hide : T.show}</span>
        </button>
      )}
      {showPast && past.map((e, i) => <EventRow key={e.id} e={e} i={i} />)}
      {rest.map((e, i) => <EventRow key={e.id} e={e} i={i} />)}
      {list.length === 0 && <p className="muted">{T.nothingToday}</p>}
      {nextDay && (
        <>
          <p className="label">{T.nextEvent}</p>
          <EventRow e={nextDay} />
        </>
      )}
    </section>
  );
}

export function Now() {
  const { T, evs, now } = useApp();
  const ended = evs.length > 0 && now > Math.max(...evs.map((e) => e.e));
  return (
    <>
      <TopBar title={T.tabNow} />
      <div className="wrap stack">
        <HeroCard />
        {ended && <p className="card">{T.visitEnded}</p>}
        <Alerts />
        <MyTask />
        <h2 className="h2">{T.guestsNow}</h2>
        <GuestsNow />
        <Today />
      </div>
    </>
  );
}

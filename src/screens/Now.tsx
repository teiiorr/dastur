import { History, WifiOff } from 'lucide-react';
import { useApp } from '../state.tsx';
import type { Guest, GuestId } from '../lib/types.ts';
import { abs, dayKey, hm } from '../lib/time.ts';
import { BOTH, fmtDate, fmtDay } from '../lib/i18n.ts';
import { dayStats, guestPhase, inLane, laneNow, nextCritical, soon, departureOf, type LaneNow } from '../lib/engine.ts';
import { Header } from '../ui/chrome.tsx';
import { Countdown, EventLine, Kv, Progress, Rolling, clickable } from '../ui/bits.tsx';
import { EventRow, MyTimer } from '../ui/blocks.tsx';
import { Ico, Star } from '../ui/icons.tsx';

function DayProgress() {
  const { evs, now, T } = useApp();
  const s = dayStats(evs, now);
  if (!s) return null;
  return (
    <div className="dayprog">
      <div className="dayprog-row">
        <span className="caps">{T.today}</span>
        <span className="tnum">{T.doneOf(s.done, s.total)} {T.dayDone}</span>
      </div>
      <Progress value={s.done / s.total} />
      <div className="dayprog-row">
        <span className="caps">{T.dayEnd}</span>
        <span className="tnum">{s.estEnd ? '~' : ''}{hm(s.end)}</span>
      </div>
    </div>
  );
}

function Alerts() {
  const { evs, now, T, open, unseen, offline } = useApp();
  const crit = nextCritical(evs, now);
  return (
    <>
      {offline && (
        <div className="alert"><Ico as={WifiOff} size={18} /><span className="muted">{T.offline}</span></div>
      )}
      {crit && (
        <div className="alert alert-crit" {...clickable(() => open({ type: 'event', id: crit.id }))}>
          <Star size={20} strokeWidth={1.5} className="gold" aria-hidden />
          <span className="alert-text">
            <span>{crit.title}</span>
            <span className="muted small tnum">{crit.start}</span>
          </span>
          <Countdown ms={crit.s - now} className="alert-count gold" />
        </div>
      )}
      {unseen > 0 && (
        <div className="alert" {...clickable(() => open({ type: 'changes' }))}>
          <Ico as={History} size={18} className="warn" />
          <span className="alert-text"><span>{T.programUpdated}</span></span>
          <span className="warn small">{T.changesN(unseen)}</span>
        </div>
      )}
    </>
  );
}

function LaneBlock({ ln, guestId }: { ln: LaneNow; guestId?: GuestId }) {
  const { T, venue, now, lang } = useApp();
  const where = ln.last?.venueId ? venue(ln.last.venueId) : undefined;
  return (
    <>
      <Kv k={T.now}>
        {ln.cur ? (
          <>
            <EventLine e={ln.cur} />
            {ln.parallel.map((p) => (
              <div key={p.id} className="faint small">{T.parallel}: {p.title}</div>
            ))}
          </>
        ) : (
          <div className="free">
            <span>{T.free}</span>
            {where && <span className="muted small">{where.short}{ln.last?.venueGuessed ? `, ${T.approx}` : ''}</span>}
          </div>
        )}
      </Kv>
      <Kv k={T.next}>
        {ln.next ? (
          <>
            <EventLine e={ln.next} />
            {dayKey(ln.next.s) !== dayKey(now) && <div className="faint small">{fmtDay(ln.next.s, lang)}</div>}
          </>
        ) : (
          <span className="faint">—</span>
        )}
      </Kv>
      {guestId && null}
    </>
  );
}

function GuestBlock({ g }: { g: Guest }) {
  const { evs, now, T, lang } = useApp();
  const phase = guestPhase(evs, g, now);
  if (phase === 'departed') {
    const dep = departureOf(evs, g);
    return (
      <div className="guest-gone">
        <span>{g.name}</span>
        <span className="faint small">{T.departed}{dep ? ` ${fmtDate(dep.s, lang)} ${dep.start}` : ''}</span>
      </div>
    );
  }
  return (
    <section className="block guest">
      <h3 className="guest-name">
        {g.name}
        {g.companion && <span className="muted"> + {g.companion}</span>}
      </h3>
      {phase === 'before' ? (
        <Kv k={T.status}>
          {T.notArrived}
          <div className="muted small">{fmtDate(abs(g.arrival.date, g.arrival.time), lang)} {g.arrival.time}, {g.arrival.flight}</div>
        </Kv>
      ) : (
        <LaneBlock ln={laneNow(evs, g.id, now)} guestId={g.id} />
      )}
    </section>
  );
}

function GuestsNow() {
  const { evs, now, data, lang, T } = useApp();
  const guests = data!.program.guests;
  const rob = guests.find((g) => g.id === 'rob')!;
  const walter = guests.find((g) => g.id === 'walter')!;
  const pietro = guests.find((g) => g.id === 'pietro');
  const r = laneNow(evs, 'rob', now);
  const w = laneNow(evs, 'walter', now);
  const together =
    guestPhase(evs, rob, now) === 'here' && guestPhase(evs, walter, now) === 'here' && r.cur && w.cur && r.cur.id === w.cur.id;
  const showPietro =
    pietro &&
    (guestPhase(evs, pietro, now) === 'here'
      ? evs.some((e) => inLane(e, 'pietro') && dayKey(e.s) === dayKey(now))
      : guestPhase(evs, pietro, now) === 'departed');
  return (
    <div className="guests">
      {together ? (
        <section className="block guest guest-both">
          <h3 className="guest-name">{BOTH[lang]}</h3>
          <Kv k={T.now}><EventLine e={r.cur!} /></Kv>
          <Kv k={T.next}>
            {r.next && w.next && r.next.id === w.next.id ? (
              <EventLine e={r.next} />
            ) : (
              <>
                {r.next && (<><div className="caps sub-label">{rob.name}</div><EventLine e={r.next} /></>)}
                {w.next && (<><div className="caps sub-label">{walter.name}</div><EventLine e={w.next} /></>)}
              </>
            )}
          </Kv>
        </section>
      ) : (
        <>
          <GuestBlock g={rob} />
          <GuestBlock g={walter} />
        </>
      )}
      {showPietro && pietro && <GuestBlock g={pietro} />}
    </div>
  );
}

function Soon() {
  const { evs, now, T } = useApp();
  const list = soon(evs, now);
  return (
    <section className="section">
      <h2 className="section-title">{T.next2h}</h2>
      {list.length === 0 ? <p className="faint">{T.nothing2h}</p> : list.map((e) => <EventRow key={e.id} e={e} />)}
    </section>
  );
}

export function Now() {
  const { now, lang, T, data, evs } = useApp();
  const day = data?.program.days.find((d) => d.date === dayKey(now));
  const ended = evs.length > 0 && now > Math.max(...evs.map((e) => e.e));
  return (
    <>
      <Header variant="main">
        <div className="hero-clock">
          <Rolling text={hm(now)} className="display" />
        </div>
        <div className="hero-date">
          <span className="caps">{fmtDay(now, lang)}</span>
          {day && <span className="caps">{T.dayN(day.n)}</span>}
        </div>
        <DayProgress />
      </Header>
      <div className="wrap stack">
        {ended && <p className="block">{T.visitEnded}</p>}
        <Alerts />
        <MyTimer />
        <GuestsNow />
        <Soon />
      </div>
    </>
  );
}

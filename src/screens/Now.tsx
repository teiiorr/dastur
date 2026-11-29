import { useState } from 'react';
import { IconChevronDown, IconHistory, IconPlus, IconStar, IconWifiOff } from '@tabler/icons-react';
import { useApp } from '../state.tsx';
import type { Ev, Guest } from '../lib/types.ts';
import { abs, dayKey, hm } from '../lib/time.ts';
import { BOTH, fmtDate, fmtDay, relIn, relLeft } from '../lib/i18n.ts';
import { dayEvents, dayStats, departureOf, guestPhase, inLane, isDone, laneNow, nextCritical, progressOf } from '../lib/engine.ts';
import { Bar, clickable, Countdown, PageHeader, Rolling, SectionHead, VenueLine } from '../ui/bits.tsx';
import { EventRow, MyTask } from '../ui/blocks.tsx';
import { DoneMark, Ico, KindIcon } from '../ui/icons.tsx';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Сводка: часы, день, сколько пунктов прошло и когда конец дня. */
function Summary() {
  const { now, lang, T, data, evs } = useApp();
  const days = data!.program.days;
  const day = days.find((d) => d.date === dayKey(now));
  const s = dayStats(evs, now);
  return (
    <section className="ig-glass ig-card summary">
      <div className="summary-top">
        <Rolling text={hm(now)} className="clock-big" />
        <span className="summary-date">
          <b>{cap(fmtDay(now, lang))}</b>
          {day && <span className="muted">{T.dayOf(day.n, days.length)}</span>}
        </span>
      </div>
      {s && (
        <>
          <Bar value={s.done / s.total} />
          <div className="summary-meta">
            <span><b className="num">{s.done} / {s.total}</b> {T.dayDone}</span>
            <span>{T.dayEnd} <b className="num">{s.estEnd ? '~' : ''}{hm(s.end)}</b></span>
          </div>
        </>
      )}
    </section>
  );
}

function Alerts() {
  const { evs, now, T, open, unseen, offline, lang } = useApp();
  const crit = nextCritical(evs, now);
  return (
    <>
      {offline && (
        <div className="ig-card notice" data-variant="solid">
          <Ico as={IconWifiOff} className="faint" /> <span>{T.offline}</span>
        </div>
      )}
      {unseen > 0 && (
        <div className="ig-card notice" data-variant="solid" {...clickable(() => open({ type: 'changes' }))}>
          <Ico as={IconHistory} className="warning" />
          <span className="grow"><b>{T.programUpdated}</b><br /><span className="muted small">{T.changesN(unseen)}</span></span>
        </div>
      )}
      {crit && (
        <div className="ig-card notice" data-variant="solid" {...clickable(() => open({ type: 'event', id: crit.id }))}>
          <Ico as={IconStar} className="ev-star" />
          <span className="grow"><b>{crit.title}</b><br /><span className="muted small">{crit.start}, {relIn(crit.s - now, lang)}</span></span>
          <Countdown ms={crit.s - now} className="notice-count" />
        </div>
      )}
    </>
  );
}

/** Одна строка в карточке гостя: «Сейчас» или «Далее». */
function Slot({ e, next }: { e: Ev; next?: boolean }) {
  const { now, lang, T, open, person } = useApp();
  const who = e.duties.map((d) => person(d.personId)?.name).filter(Boolean).join(', ');
  return (
    <li {...clickable(() => open({ type: 'event', id: e.id }))}>
      <span className="slot-icon"><KindIcon kind={e.kind} /></span>
      <span className="grow slot-body">
        <span className={`slot-label${next ? '' : ' tint'}`}>{next ? `${T.next} ${e.start}` : `${T.now}, ${T.untilT(`${e.estEnd ? '~' : ''}${hm(e.e)}`)}`}</span>
        <span className="slot-title">{e.title}</span>
        {!next && (
          <span className="ev-live">
            <Bar value={progressOf(e, now)} />
            <span className="ev-sub">{relLeft(e.e - now, lang)}</span>
          </span>
        )}
        {next && <span className="ev-sub">{relIn(e.s - now, lang)}</span>}
        <VenueLine e={e} />
        {who && <span className="ev-sub">{who}</span>}
      </span>
    </li>
  );
}

function GuestCard({ g }: { g: Guest }) {
  const { evs, now, T, lang, venue } = useApp();
  const phase = guestPhase(evs, g, now);
  const ln = laneNow(evs, g.id, now);
  const where = ln.last?.venueId ? venue(ln.last.venueId) : undefined;
  const dep = departureOf(evs, g);
  return (
    <section className="ig-glass ig-card guest">
      <div className="guest-head">
        <h3 className="guest-title">{g.name}</h3>
        {g.companion && <span className="faint small">{g.companion}</span>}
      </div>
      {phase === 'departed' ? (
        <p className="muted row-inline"><DoneMark size={18} /> {T.departed}{dep ? `, ${fmtDate(dep.s, lang)} ${dep.start}` : ''}</p>
      ) : phase === 'before' ? (
        <p className="muted">{T.notArrived}: {fmtDate(abs(g.arrival.date, g.arrival.time), lang)} {g.arrival.time}</p>
      ) : (
        <ul className="ig-rows slots">
          {ln.cur ? (
            <Slot e={ln.cur} />
          ) : (
            <li>
              <span className="slot-icon faint">—</span>
              <span className="grow slot-body">
                <span className="slot-label">{T.now}</span>
                <span className="slot-title">{T.free}</span>
                {where && <span className="ev-sub">{where.short}{ln.last?.venueGuessed ? `, ${T.approx}` : ''}</span>}
              </span>
            </li>
          )}
          {ln.next && <Slot e={ln.next} next />}
        </ul>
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
  const showPietro = pietro && guestPhase(evs, pietro, now) === 'here' && evs.some((e) => inLane(e, 'pietro') && dayKey(e.s) === dayKey(now));
  return (
    <div className="guests">
      {together ? (
        <section className="ig-glass ig-card guest">
          <div className="guest-head"><h3 className="guest-title">{BOTH[lang]}</h3><span className="faint small">{rob.name}, {walter.name}</span></div>
          <ul className="ig-rows slots">
            <Slot e={r.cur!} />
            {r.next && <Slot e={r.next} next />}
            {w.next && r.next?.id !== w.next.id && <Slot e={w.next} next />}
          </ul>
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
  const { evs, now, T } = useApp();
  const [showPast, setShowPast] = useState(false);
  const list = dayEvents(evs, dayKey(now));
  const past = list.filter((e) => isDone(e, now));
  const rest = list.filter((e) => !isDone(e, now));
  const nextAny = list.length === 0 ? evs.find((e) => e.s > now) : null;
  return (
    <section>
      <SectionHead title={T.todayProgram} meta={list.length ? `${past.length} / ${list.length}` : undefined} />
      <div className="ig-card list-card" data-variant="solid" data-bare>
        <ul className="ig-rows ev-list">
          {past.length > 0 && (
            <li className="past-row" {...clickable(() => setShowPast(!showPast))}>
              <DoneMark />
              <span className="grow">{T.pastN(past.length)}</span>
              <span className="muted small">{showPast ? T.hide : T.show}</span>
              <Ico as={IconChevronDown} size={18} className={`faint chev${showPast ? ' up' : ''}`} />
            </li>
          )}
          {showPast && past.map((e) => <EventRow key={e.id} e={e} />)}
          {rest.map((e) => <EventRow key={e.id} e={e} />)}
          {list.length === 0 && <li className="muted">{T.nothingToday}</li>}
          {nextAny && <EventRow e={nextAny} />}
        </ul>
      </div>
    </section>
  );
}

export function Now() {
  const { T, evs, now, admin, open } = useApp();
  const ended = evs.length > 0 && now > Math.max(...evs.map((e) => e.e));
  return (
    <div className="content">
      <PageHeader
        title={T.tabNow}
        actions={admin ? <button type="button" className="ig-button" data-variant="primary" onClick={() => open({ type: 'edit', id: null })}><Ico as={IconPlus} /> {T.addEvent}</button> : undefined}
      />
      <div className="ig-sections">
        <div className="stack">
          <Summary />
          {ended && <p className="ig-card" data-variant="solid">{T.visitEnded}</p>}
          <Alerts />
          <MyTask />
        </div>
        <section>
          <SectionHead title={T.guestsNow} />
          <GuestsNow />
        </section>
        <Today />
      </div>
    </div>
  );
}

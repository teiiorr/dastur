import { useState, type CSSProperties } from 'react';
import { useApp } from '../state.tsx';
import type { Ev } from '../lib/types.ts';
import { DAY, dayKey } from '../lib/time.ts';
import { fmtDay } from '../lib/i18n.ts';
import { isDone, mine } from '../lib/engine.ts';
import { Avatar, clickable } from '../ui/bits.tsx';
import { EventRow, MyTask, Notices } from '../ui/blocks.tsx';
import { useIcs } from '../ui/sheets.tsx';

/** Менинг вазифаларим: ближайшая задача, все задачи по дням, календарь с напоминаниями. */
export function Mine() {
  const { evs, now, me, T, lang, person } = useApp();
  const ics = useIcs();
  const [showPast, setShowPast] = useState(false);
  const p = me ? person(me) : null;
  if (!me || !p) {
    return (
      <div className="content screen">
        <h1 className="page-title appear">{T.tabMine}</h1>
        <p className="big-text muted appear">{T.noTasks}</p>
      </div>
    );
  }
  const all = mine(evs, me);
  const past = all.filter((e) => isDone(e, now));
  const future = all.filter((e) => !isDone(e, now));
  const today = dayKey(now);
  const tomorrow = dayKey(now + DAY);
  const groups = new Map<string, Ev[]>();
  for (const e of future) groups.set(dayKey(e.s), [...(groups.get(dayKey(e.s)) ?? []), e]);
  const label = (d: string, sample: Ev) => (d === today ? T.today : d === tomorrow ? T.tomorrow : fmtDay(sample.s, lang));

  return (
    <div className="content screen">
      <Notices />
      <div className="me-head appear">
        <Avatar id={p.id} size={72} />
        <span>
          <span className="me-name">{p.name}</span>
          <span className="me-sub">{T.tabMine}: {all.length}</span>
        </span>
      </div>
      <MyTask />
      {future.length > 0 && (
        <div className="stack appear" style={{ '--i': 2 } as CSSProperties}>
          <button type="button" className="ig-button wide" data-variant="outline" data-size="l" onClick={() => ics(future, `Ташриф: ${p.name}`, `tashrif-${p.id}.ics`)}>
            {T.addCalendar}
          </button>
          <p className="faint center small">{T.calendarHint}</p>
        </div>
      )}
      {[...groups.entries()].map(([d, list], gi) => (
        <section key={d} className="block-section">
          <h2 className={`section-title appear${d === today ? ' is-today' : ''}`} style={{ '--i': 3 + gi } as CSSProperties}>{label(d, list[0])}</h2>
          <div className="ig-card list-card appear" data-variant="solid" style={{ '--i': 4 + gi } as CSSProperties}>
            <ul className="ig-rows ev-list">
              {list.map((e, i) => <EventRow key={e.id} e={e} i={i} showMine={false} />)}
            </ul>
          </div>
        </section>
      ))}
      {past.length > 0 && (
        <section className="block-section">
          <div className="ig-card list-card appear" data-variant="solid" style={{ '--i': 8 } as CSSProperties}>
            <ul className="ig-rows ev-list">
              <li className="past-row" {...clickable(() => setShowPast(!showPast))}>
                <span className="ev-done">✓</span>
                <span className="grow">{T.doneN(past.length)}</span>
                <span className="faint">{showPast ? T.hide : T.show}</span>
              </li>
              {showPast && past.map((e, i) => <EventRow key={e.id} e={e} i={i} showMine={false} />)}
            </ul>
          </div>
        </section>
      )}
      {all.length === 0 && <p className="big-text muted">{T.noTasks}</p>}
    </div>
  );
}

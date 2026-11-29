import { Fragment, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { useApp } from '../state.tsx';
import type { Ev } from '../lib/types.ts';
import { abs, dayKey, hm } from '../lib/time.ts';
import { fmtDay, wdShort } from '../lib/i18n.ts';
import { dayEvents, isDone, isMine } from '../lib/engine.ts';
import { EventRow, Notices } from '../ui/blocks.tsx';

type Filter = 'all' | 'mine' | 'rob' | 'walter';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Вся программа по дням: прошло — галочка, сейчас — синим, линия «сейчас». */
export function Program() {
  const { evs, now, data, T, lang, me, admin, open } = useApp();
  const days = data!.program.days;
  const today = dayKey(now);
  const [filter, setFilter] = useState<Filter>('all');
  const match = useMemo(
    () => (e: Ev) => (filter === 'all' ? true : filter === 'mine' ? !!me && isMine(e, me) : e.lanes.includes(filter)),
    [filter, me],
  );

  useEffect(() => {
    const id = window.setTimeout(() => {
      const el = document.querySelector('.ev-list .now-line') ?? document.querySelector('.ev-list .ev.is-now');
      el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }, 350);
    return () => clearTimeout(id);
  }, [filter]);

  const filters: [Filter, string][] = [
    ['all', T.all],
    ...(me ? ([['mine', T.mine]] as [Filter, string][]) : []),
    ['rob', 'Роб'],
    ['walter', 'Уолтер'],
  ];

  const jump = (d: string) => document.getElementById(`day-${d}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' });

  return (
    <div className="content screen">
      <Notices />
      <div className="tools appear">
        <nav className="ig-segmented filters" aria-label={T.all}>
          {filters.map(([f, label]) => (
            <button type="button" key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>{label}</button>
          ))}
        </nav>
        <nav className="ig-segmented days" aria-label={T.allDays}>
          {days.map((d) => (
            <button type="button" key={d.date} aria-pressed={d.date === today} onClick={() => jump(d.date)} className={d.date < today ? 'is-past' : ''}>
              <b className="num">{Number(d.date.slice(8))}</b>
              <span>{wdShort(abs(d.date, '12:00'), lang)}</span>
            </button>
          ))}
        </nav>
        {admin && (
          <button type="button" className="ig-button wide" data-variant="primary" data-size="l" onClick={() => open({ type: 'edit', id: null })}>
            + {T.addEvent}
          </button>
        )}
      </div>
      {days.map((d, di) => {
        const rows = dayEvents(evs, d.date).filter(match);
        if (!rows.length) return null;
        const done = rows.filter((e) => isDone(e, now)).length;
        const nowIdx = d.date === today ? rows.findIndex((e) => e.s > now) : -2;
        const nowLine = <li className="now-line" key="now"><span className="pulse" aria-hidden /> {T.nowLive} {hm(now)}</li>;
        return (
          <section key={d.date} className="block-section">
            <h2 id={`day-${d.date}`} className={`section-title day-title appear${d.date === today ? ' is-today' : ''}`} style={{ '--i': di } as CSSProperties}>
              <span>{cap(fmtDay(abs(d.date, '12:00'), lang))}</span>
              <span className="day-count num">{done} / {rows.length}</span>
            </h2>
            <div className="ig-card list-card appear" data-variant="solid" style={{ '--i': di + 1 } as CSSProperties}>
              <ul className="ig-rows ev-list">
                {rows.map((e, i) => (
                  <Fragment key={e.id}>
                    {i === nowIdx && nowLine}
                    <EventRow e={e} i={i} />
                  </Fragment>
                ))}
                {nowIdx === -1 && nowLine}
              </ul>
            </div>
          </section>
        );
      })}
    </div>
  );
}

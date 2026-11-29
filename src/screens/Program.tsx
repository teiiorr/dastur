import { Fragment, useEffect, useMemo, useState } from 'react';
import { Plus, Share2 } from 'lucide-react';
import { useApp } from '../state.tsx';
import type { Ev } from '../lib/types.ts';
import { abs, dayKey, hm } from '../lib/time.ts';
import { fmtDay, wdShort } from '../lib/i18n.ts';
import { dayEvents, isDone, isMine } from '../lib/engine.ts';
import { shareText } from '../lib/links.ts';
import { TopBar } from '../ui/chrome.tsx';
import { EventRow } from '../ui/blocks.tsx';
import { Ico } from '../ui/icons.tsx';
import { eventShareText } from '../ui/sheets.tsx';

type Filter = 'all' | 'rob' | 'walter' | 'pietro' | 'mine';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Вся программа одной лентой по дням: прошедшее — с галочкой, текущее — подсвечено. */
export function Program() {
  const app = useApp();
  const { evs, now, data, T, lang, me, admin, open } = app;
  const days = data!.program.days;
  const today = dayKey(now);
  const [filter, setFilter] = useState<Filter>(me ? 'all' : 'all');
  const match = useMemo(
    () => (e: Ev) => (filter === 'all' ? true : filter === 'mine' ? !!me && isMine(e, me) : e.lanes.includes(filter)),
    [filter, me],
  );

  useEffect(() => {
    const id = window.setTimeout(() => {
      const el = document.querySelector('.prog-list .erow.is-now') ?? document.querySelector('.prog-list .erow:not(.is-done)');
      el?.scrollIntoView({ block: 'center' });
    }, 80);
    return () => clearTimeout(id);
  }, [filter]);

  const filters: [Filter, string][] = [
    ['all', T.all],
    ...(me ? ([['mine', T.mine]] as [Filter, string][]) : []),
    ['rob', 'Роб'],
    ['walter', 'Уолтер'],
    ['pietro', 'Пьетро'],
  ];

  const jump = (d: string) => document.getElementById(`day-${d}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' });

  return (
    <>
      <TopBar title={T.tabProgram} />
      <div className="sticky-tools">
        <div className="wrap">
          <div className="chips-row">
            {filters.map(([f, label]) => (
              <button type="button" key={f} className={`fchip${filter === f ? ' is-on' : ''}`} onClick={() => setFilter(f)}>{label}</button>
            ))}
          </div>
          <div className="chips-row days-row">
            {days.map((d) => (
              <button type="button" key={d.date} className={`daychip${d.date === today ? ' is-today' : ''}${d.date < today ? ' is-past' : ''}`} onClick={() => jump(d.date)}>
                <b className="tnum">{Number(d.date.slice(8))}</b>
                <span>{wdShort(abs(d.date, '12:00'), lang)}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="wrap stack prog-list">
        {admin && (
          <button type="button" className="btn btn-primary" onClick={() => open({ type: 'edit', id: null })}>
            <Ico as={Plus} size={18} /> {T.addEvent}
          </button>
        )}
        {days.map((d) => {
          const rows = dayEvents(evs, d.date).filter(match);
          const done = rows.filter((e) => isDone(e, now)).length;
          const nowIdx = d.date === today ? rows.findIndex((e) => e.s > now) : -2;
          return (
            <section key={d.date} id={`day-${d.date}`} className="day-section">
              <div className={`day-head${d.date === today ? ' is-today' : ''}`}>
                <span className="day-head-title">{T.dayN(d.n)}</span>
                <span className="muted">{cap(fmtDay(abs(d.date, '12:00'), lang))}</span>
                <span className="day-head-count tnum">{done === rows.length && rows.length > 0 ? '✓ ' : ''}{done} / {rows.length}</span>
              </div>
              {rows.length === 0 && <p className="muted small">{T.noEvents}</p>}
              {rows.map((e, i) => (
                <Fragment key={e.id}>
                  {i === nowIdx && <div className="now-line"><span>{T.now} {hm(now)}</span></div>}
                  <EventRow e={e} i={i} />
                </Fragment>
              ))}
              {nowIdx === -1 && rows.length > 0 && <div className="now-line"><span>{T.now} {hm(now)}</span></div>}
              {rows.length > 0 && d.date === today && (
                <button
                  type="button"
                  className="btn btn-small share-day"
                  onClick={async () => {
                    const text = [cap(fmtDay(abs(d.date, '12:00'), lang)), ...rows.map((e) => eventShareText(e, app).split('\n').slice(1).join('\n'))].join('\n\n');
                    if ((await shareText(text)) === 'copied') app.say(T.copied);
                  }}
                >
                  <Ico as={Share2} size={16} /> {T.shareDay}
                </button>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}

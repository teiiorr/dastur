import { useEffect, useMemo, useState, Fragment } from 'react';
import { IconPlus, IconShare } from '@tabler/icons-react';
import { useApp } from '../state.tsx';
import type { Ev } from '../lib/types.ts';
import { abs, dayKey, hm } from '../lib/time.ts';
import { fmtDay, wdShort } from '../lib/i18n.ts';
import { dayEvents, isDone, isMine } from '../lib/engine.ts';
import { shareText } from '../lib/links.ts';
import { PageHeader, SectionHead } from '../ui/bits.tsx';
import { EventRow } from '../ui/blocks.tsx';
import { Ico } from '../ui/icons.tsx';
import { eventShareText } from '../ui/sheets.tsx';

type Filter = 'all' | 'mine' | 'rob' | 'walter' | 'pietro';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Вся программа по дням: прошло — галочка, сейчас — синим, ниже линия «сейчас». */
export function Program() {
  const app = useApp();
  const { evs, now, data, T, lang, me, admin, open } = app;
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
    <div className="content">
      <PageHeader
        title={T.tabProgram}
        actions={admin ? <button type="button" className="ig-button" data-variant="primary" onClick={() => open({ type: 'edit', id: null })}><Ico as={IconPlus} /> {T.addEvent}</button> : undefined}
      >
        <nav className="ig-segmented" aria-label={T.all}>
          {filters.map(([f, label]) => (
            <button type="button" key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>{label}</button>
          ))}
        </nav>
        <nav className="ig-segmented days" aria-label={T.allDays}>
          {days.map((d) => (
            <button type="button" key={d.date} aria-pressed={d.date === today} onClick={() => jump(d.date)} className={d.date < today ? 'is-past' : ''}>
              <b className="num">{Number(d.date.slice(8))}</b> <span className="ig-count">{wdShort(abs(d.date, '12:00'), lang)}</span>
            </button>
          ))}
        </nav>
      </PageHeader>
      <div className="ig-sections">
        {days.map((d) => {
          const rows = dayEvents(evs, d.date).filter(match);
          const done = rows.filter((e) => isDone(e, now)).length;
          const nowIdx = d.date === today ? rows.findIndex((e) => e.s > now) : -2;
          const nowLine = (
            <li className="now-line" key="now"><span>{T.now} {hm(now)}</span></li>
          );
          return (
            <section key={d.date} className="day-section">
              <SectionHead id={`day-${d.date}`} title={`${T.dayN(d.n)}, ${cap(fmtDay(abs(d.date, '12:00'), lang))}`} meta={rows.length ? `${done} / ${rows.length}` : undefined} />
              <div className="ig-card list-card" data-variant="solid" data-bare>
                <ul className="ig-rows ev-list">
                  {rows.length === 0 && <li className="muted">{T.noEvents}</li>}
                  {rows.map((e, i) => (
                    <Fragment key={e.id}>
                      {i === nowIdx && nowLine}
                      <EventRow e={e} />
                    </Fragment>
                  ))}
                  {nowIdx === -1 && rows.length > 0 && nowLine}
                </ul>
              </div>
              {rows.length > 0 && d.date === today && (
                <button
                  type="button"
                  className="ig-button share-day"
                  data-variant="ghost"
                  onClick={async () => {
                    const text = [cap(fmtDay(abs(d.date, '12:00'), lang)), ...rows.map((e) => eventShareText(e, app).split('\n').slice(1).join('\n'))].join('\n\n');
                    if ((await shareText(text)) === 'copied') app.say(T.copied);
                  }}
                >
                  <Ico as={IconShare} /> {T.shareDay}
                </button>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

import { Fragment, useEffect, useMemo, useState } from 'react';
import { Share2 } from 'lucide-react';
import { useApp } from '../state.tsx';
import type { Ev } from '../lib/types.ts';
import { abs, dayKey, hm } from '../lib/time.ts';
import { fmtDay, guestLabel, shortGuest, wdShort } from '../lib/i18n.ts';
import { dayEvents, isDone, isLive, isMine, progressOf } from '../lib/engine.ts';
import { prefs } from '../lib/persist.ts';
import { shareText } from '../lib/links.ts';
import { Header } from '../ui/chrome.tsx';
import { clickable, Progress, VenueLine } from '../ui/bits.tsx';
import { EventRow } from '../ui/blocks.tsx';
import { DoneMark, Ico, KindIcon, Star } from '../ui/icons.tsx';
import { eventShareText } from '../ui/sheets.tsx';

type Filter = 'all' | 'rob' | 'walter' | 'pietro' | 'mine';
type View = 'list' | 'table';

function NowLine() {
  const { now, T } = useApp();
  return (
    <div className="now-line" id="now-line">
      <span className="caps gold">{T.now} {hm(now)}</span>
    </div>
  );
}

function useWide(min = 900) {
  const q = `(min-width: ${min}px)`;
  const [wide, setWide] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const on = () => setWide(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, [q]);
  return wide;
}

function TableView({ match }: { match: (e: Ev) => boolean }) {
  const app = useApp();
  const { evs, now, data, T, lang, open, person, changed } = app;
  const days = data!.program.days;
  const wide = useWide();
  const cols = wide ? 6 : 4;
  return (
    <div className="tbl-wrap">
      <table className={`tbl${wide ? ' tbl-wide' : ''}`}>
        <thead>
          <tr>
            <th className="c-st"><span className="sr">✓</span></th>
            <th className="c-time caps">{T.time}</th>
            {wide && <th className="c-part caps">{T.participant}</th>}
            <th className="c-ev caps">{T.event}</th>
            {wide && <th className="c-place caps">{T.place}</th>}
            <th className="c-resp caps">{T.masul}</th>
          </tr>
        </thead>
        <tbody>
          {days.map((d) => {
            const rows = dayEvents(evs, d.date).filter(match);
            if (!rows.length) return null;
            const doneN = rows.filter((e) => isDone(e, now)).length;
            return (
              <Fragment key={d.date}>
                <tr className="tbl-day">
                  <td colSpan={cols}>
                    <span className="tbl-day-in">
                      <span>{T.dayN(d.n)}</span>
                      <span className="muted">{fmtDay(abs(d.date, '12:00'), lang)}</span>
                      <span className="faint tnum">{T.doneOf(doneN, rows.length)}</span>
                    </span>
                  </td>
                </tr>
                {rows.map((e) => {
                  const live = isLive(e, now);
                  const done = isDone(e, now);
                  const ch = changed.get(e.id);
                  return (
                    <tr
                      key={e.id}
                      className={['tbl-row', live && 'is-live', done && 'is-done', e.cancelled && 'is-cancelled'].filter(Boolean).join(' ')}
                      {...clickable(() => open({ type: 'event', id: e.id }))}
                    >
                      <td className="c-st">{done ? <DoneMark /> : <KindIcon kind={e.kind} size={18} className={live ? 'gold' : 'faint'} />}</td>
                      <td className="c-time tnum">
                        {e.start}
                        <span className="faint">{e.estEnd ? '~' : ''}{hm(e.e)}</span>
                        {!wide && <span className="caps c-part-m">{shortGuest(e.lanes, lang)}</span>}
                      </td>
                      {wide && <td className="c-part">{guestLabel(e.lanes, lang, app.guestNames)}</td>}
                      <td className="c-ev">
                        <span className="row-title">
                          {e.critical && <Star size={14} strokeWidth={1.5} className="gold" aria-hidden />}
                          <span>{e.title}</span>
                        </span>
                        {ch && <span className="warn small">{T.changed}{ch.wasStart && ch.wasStart !== e.start ? ` ${ch.wasStart}` : ''}</span>}
                        {live && <Progress value={progressOf(e, now)} />}
                        {!wide && <VenueLine e={e} />}
                      </td>
                      {wide && <td className="c-place"><VenueLine e={e} /></td>}
                      <td className="c-resp">{e.duties.map((x) => person(x.personId)?.name).filter(Boolean).join(', ') || <span className="faint">—</span>}</td>
                    </tr>
                  );
                })}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function Program() {
  const app = useApp();
  const { evs, now, data, T, lang, me } = app;
  const days = data!.program.days;
  const today = dayKey(now);
  const [view, setViewState] = useState<View>(() => prefs.get<View>('view', 'list'));
  const [filter, setFilter] = useState<Filter>('all');
  const [day, setDay] = useState(() => {
    if (days.some((d) => d.date === today)) return today;
    return today < days[0].date ? days[0].date : days[days.length - 1].date;
  });
  const setView = (v: View) => {
    prefs.set('view', v);
    setViewState(v);
  };
  const match = useMemo(
    () => (e: Ev) => (filter === 'all' ? true : filter === 'mine' ? !!me && isMine(e, me) : e.lanes.includes(filter)),
    [filter, me],
  );
  const rows = dayEvents(evs, day).filter(match);
  const nowIndex = day === today ? rows.findIndex((e) => e.s > now) : -1;

  useEffect(() => {
    const id = window.setTimeout(() => {
      const el =
        view === 'table'
          ? document.querySelector('.tbl-row.is-live') ?? document.querySelector('.tbl-row:not(.is-done)')
          : document.getElementById('now-line') ?? document.querySelector('.row.is-live');
      el?.scrollIntoView({ block: 'center' });
    }, 60);
    return () => clearTimeout(id);
  }, [view, day, filter]);

  const filters: [Filter, string][] = [
    ['all', T.all],
    ['rob', 'Роб'],
    ['walter', 'Уолтер'],
    ['pietro', 'Пьетро'],
    ...(me ? ([['mine', T.onlyMine]] as [Filter, string][]) : []),
  ];

  return (
    <>
      <Header title={T.tabProgram} />
      <div className="wrap stack">
        <div className="tabs-line" role="tablist">
          {(['list', 'table'] as View[]).map((v) => (
            <button type="button" key={v} role="tab" aria-selected={view === v} className={`tabtext${view === v ? ' is-on' : ''}`} onClick={() => setView(v)}>
              {v === 'list' ? T.list : T.table}
            </button>
          ))}
        </div>
        <div className="tabs-line tabs-scroll">
          {filters.map(([f, label]) => (
            <button type="button" key={f} className={`tabtext${filter === f ? ' is-on' : ''}`} onClick={() => setFilter(f)}>{label}</button>
          ))}
        </div>
        {view === 'list' ? (
          <>
            <div className="tabs-line tabs-days">
              {days.map((d) => {
                const ms = abs(d.date, '12:00');
                return (
                  <button type="button" key={d.date} className={`daytab${day === d.date ? ' is-on' : ''}${d.date === today ? ' is-today' : ''}`} onClick={() => setDay(d.date)}>
                    <span className="daytab-n tnum">{Number(d.date.slice(8))}</span>
                    <span className="caps">{wdShort(ms, lang)}</span>
                  </button>
                );
              })}
            </div>
            <h2 className="section-title">{fmtDay(abs(day, '12:00'), lang)}</h2>
            {rows.length === 0 && <p className="faint">{T.noEvents}</p>}
            {rows.map((e, i) => (
              <Fragment key={e.id}>
                {i === nowIndex && <NowLine />}
                <EventRow e={e} />
              </Fragment>
            ))}
            {day === today && nowIndex === -1 && rows.length > 0 && <NowLine />}
            {rows.length > 0 && (
              <div className="actions">
                <button
                  type="button"
                  className="btn"
                  onClick={async () => {
                    const text = [fmtDay(abs(day, '12:00'), lang), ...rows.map((e) => eventShareText(e, app).split('\n').slice(1).join('\n'))].join('\n\n');
                    if ((await shareText(text)) === 'copied') app.say(T.copied);
                  }}
                >
                  <Ico as={Share2} size={18} /> {T.shareDay}
                </button>
              </div>
            )}
          </>
        ) : (
          <TableView match={match} />
        )}
      </div>
    </>
  );
}

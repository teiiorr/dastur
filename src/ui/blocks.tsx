import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useApp } from '../state.tsx';
import type { Ev } from '../lib/types.ts';
import { dayKey, hm, MIN } from '../lib/time.ts';
import { fmtDate } from '../lib/i18n.ts';
import { isDone, isLive, myTask, progressOf } from '../lib/engine.ts';
import { yandexHref } from '../lib/links.ts';
import { Bar, clickable, Countdown, VenueLine } from './bits.tsx';

/** Строка программы: время и название. Прошло — ✓, сейчас — синим с полосой. */
export function EventRow({ e, i = 0 }: { e: Ev; i?: number }) {
  const { now, open, changed, T } = useApp();
  const live = isLive(e, now);
  const done = isDone(e, now);
  const ch = changed.get(e.id);
  const cls = ['ev', live && 'is-now', done && 'is-done', e.cancelled && 'is-cancelled'].filter(Boolean).join(' ');
  return (
    <li className={cls} style={{ '--i': Math.min(i, 14) } as CSSProperties} {...clickable(() => open({ type: 'event', id: e.id }))}>
      <span className="ev-time num">{e.start}</span>
      <span className="ev-body">
        {live && <span className="ev-state"><span className="pulse" aria-hidden />{T.nowLive}</span>}
        <span className="ev-title">{e.title}</span>
        {live && (
          <span className="ev-live">
            <Bar value={progressOf(e, now)} live />
            <span className="ev-until num">{T.untilT(`${e.estEnd ? '~' : ''}${hm(e.e)}`)}</span>
          </span>
        )}
        {ch && !e.cancelled && <span className="ev-note warning">{T.changed}</span>}
        {e.cancelled && <span className="ev-note danger">{T.cancelled}</span>}
      </span>
      {done && <span className="ev-done" aria-label={T.done}>✓</span>}
    </li>
  );
}

/** Число, которое плавно «досчитывает» до нужного значения. */
export function CountUp({ value }: { value: number }) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setShown(value);
      return;
    }
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / 800);
      setShown(Math.round(a + (value - a) * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(step);
      else from.current = value;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{shown}</>;
}

/** «Ваша задача»: через сколько, что, во сколько, куда ехать. */
export function MyTask() {
  const { evs, now, me, T, lang, open, venue } = useApp();
  if (!me) return null;
  const task = myTask(evs, me, now);
  if (!task) {
    return (
      <section className="ig-glass ig-card mytask appear">
        <span className="mytask-label">{T.yourTask}</span>
        <p className="mytask-done">{T.allDone}</p>
      </section>
    );
  }
  const { ev, live } = task;
  const left = live ? ev.e - now : ev.s - now;
  const state = live ? 'live' : left <= 5 * MIN ? 'urgent' : left <= 30 * MIN ? 'prep' : 'normal';
  const today = dayKey(ev.s) === dayKey(now);
  const v = venue(ev.venueId);
  return (
    <section className="ig-glass ig-card mytask appear" data-state={state} style={{ '--i': 1 } as CSSProperties}>
      <h2 className="mytask-head">{T.yourTask}</h2>
      <span className="mytask-label">
        {live && <span className="pulse" aria-hidden />}
        {live ? T.endsIn : T.startsIn}
      </span>
      <Countdown ms={left} className="mytask-digits" />
      {live && <Bar value={progressOf(ev, now)} live />}
      <div className="mytask-ev" {...clickable(() => open({ type: 'event', id: ev.id }))}>
        <span className="mytask-title">{ev.title}</span>
        <span className="mytask-time num">
          {ev.start}–{ev.estEnd ? '~' : ''}{hm(ev.e)}
          {!today && `, ${fmtDate(ev.s, lang)}`}
        </span>
        <VenueLine e={ev} />
      </div>
      {v && !v.noMap && (
        <a className="ig-button wide" data-variant="primary" data-size="l" href={yandexHref(v)} target="_blank" rel="noreferrer">
          {T.openMap}
        </a>
      )}
    </section>
  );
}

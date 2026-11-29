import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useApp } from '../state.tsx';
import type { Ev } from '../lib/types.ts';
import { dayKey, MIN } from '../lib/time.ts';
import { fmtDate, fmtDay, relLeft } from '../lib/i18n.ts';
import { isDone, isLive, isMine, myTask } from '../lib/engine.ts';
import { yandexHref } from '../lib/links.ts';
import { clickable, Countdown, Stories, TimeSpan, VenueLine } from './bits.tsx';

/**
 * Строка программы как билет: красное начало слева, зелёный конец справа, одного размера,
 * под ними название и фото ответственных. Сейчас — сочно-зелёная, прошло — бледная с ✓.
 */
export function EventRow({ e, i = 0, showMine = true, showDate = false, exclude }: {
  e: Ev;
  i?: number;
  showMine?: boolean;
  /** Дата над временем — для списков из разных дней. */
  showDate?: boolean;
  /** Чьё фото не показывать (в карточке самого человека). */
  exclude?: string;
}) {
  const { now, open, changed, T, me, lang } = useApp();
  const live = isLive(e, now);
  const done = isDone(e, now);
  const ch = changed.get(e.id);
  const mineRow = showMine && !!me && isMine(e, me);
  const cls = ['ev', live && 'is-now', done && 'is-done', e.cancelled && 'is-cancelled'].filter(Boolean).join(' ');
  return (
    <li className={cls} style={{ '--i': Math.min(i, 14) } as CSSProperties} {...clickable(() => open({ type: 'event', id: e.id }))}>
      {showDate && <span className="ev-date">{fmtDay(e.s, lang)}</span>}
      <TimeSpan e={e} mid={mineRow ? T.mine : null} />
      {live && (
        <span className="ev-state">
          <span className="pulse" aria-hidden />
          {T.nowLive}{mineRow ? ` · ${T.mine}` : ''}
        </span>
      )}
      <span className="ev-title">{e.title}</span>
      {ch && !e.cancelled && <span className="ev-note warning">{T.changed}</span>}
      {e.cancelled && <span className="ev-note danger">{T.cancelled}</span>}
      <Stories ids={e.duties.map((d) => d.personId).filter((id) => id !== exclude)} size={58} state={live ? 'now' : done ? 'done' : 'next'} />
    </li>
  );
}

/** Сверху экрана: нет сети / программа обновилась (нажатие — список изменений). */
export function Notices() {
  const { T, offline, unseen, open } = useApp();
  return (
    <>
      {offline && <p className="notice appear">{T.offline}</p>}
      {unseen > 0 && <p className="notice warning appear" {...clickable(() => open({ type: 'changes' }))}>{T.programUpdated}</p>}
    </>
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

/** «Ваша задача»: через сколько, что, во сколько, с кем, куда ехать. */
export function MyTask() {
  const { evs, now, me, T, lang, open, venue } = useApp();
  if (!me) return null;
  const task = myTask(evs, me, now);
  if (!task) {
    return (
      <section className="ig-glass ig-card mytask appear">
        <h2 className="mytask-head">{T.yourTask}</h2>
        <p className="mytask-done">✓ {T.allDone}</p>
      </section>
    );
  }
  const { ev, live } = task;
  const left = live ? ev.e - now : ev.s - now;
  const state = live ? 'live' : left <= 5 * MIN ? 'urgent' : left <= 30 * MIN ? 'prep' : 'normal';
  const today = dayKey(ev.s) === dayKey(now);
  const v = venue(ev.venueId);
  const team = ev.duties.map((d) => d.personId).filter((id) => id !== me);
  return (
    <section className="ig-glass ig-card mytask appear" data-state={state} style={{ '--i': 1 } as CSSProperties}>
      <h2 className="mytask-head">{live ? T.yourTaskNow : T.yourTask}</h2>
      <span className="mytask-label">
        {live && <span className="pulse" aria-hidden />}
        {live ? T.endsIn : T.startsIn}
      </span>
      <Countdown ms={left} className="mytask-digits" />
      {live && <span className="mytask-left">{relLeft(ev.e - now, lang)}</span>}
      <div className="mytask-ev" {...clickable(() => open({ type: 'event', id: ev.id }))}>
        {!today && <span className="mytask-day">{fmtDate(ev.s, lang)}</span>}
        <TimeSpan e={ev} size="l" />
        <span className="mytask-title">{ev.title}</span>
        <VenueLine e={ev} />
        <Stories ids={team} size={72} state={live ? 'now' : 'next'} />
      </div>
      {v && !v.noMap && (
        <a className="ig-button wide" data-variant="primary" data-size="l" href={yandexHref(v)} target="_blank" rel="noreferrer">
          {T.openMap}
        </a>
      )}
    </section>
  );
}

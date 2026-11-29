import { CalendarPlus, Share2 } from 'lucide-react';
import { useApp } from '../state.tsx';
import { dayKey } from '../lib/time.ts';
import { fmtDay } from '../lib/i18n.ts';
import { isDone, mine } from '../lib/engine.ts';
import { shareText } from '../lib/links.ts';
import { Header } from '../ui/chrome.tsx';
import { EventRow, MyTimer } from '../ui/blocks.tsx';
import { Ico } from '../ui/icons.tsx';
import { eventShareText, useIcs } from '../ui/sheets.tsx';

export function Me() {
  const app = useApp();
  const { evs, now, me, T, lang, person, logout } = app;
  const ics = useIcs();
  const p = me ? person(me) : null;
  if (!p) {
    return (
      <>
        <Header title={T.tabMe} />
        <div className="wrap stack">
          <button type="button" className="btn btn-primary" onClick={logout}>{T.changePerson}</button>
        </div>
      </>
    );
  }
  const all = mine(evs, p.id);
  const today = dayKey(now);
  const todays = all.filter((e) => dayKey(e.s) === today && !isDone(e, now));
  const later = all.filter((e) => dayKey(e.s) > today);
  const past = all.filter((e) => isDone(e, now));
  const future = all.filter((e) => !isDone(e, now));
  const byDay = new Map<string, typeof later>();
  for (const e of later) byDay.set(dayKey(e.s), [...(byDay.get(dayKey(e.s)) ?? []), e]);

  return (
    <>
      <Header title={p.name} />
      <div className="wrap stack">
        <MyTimer />
        <div className="actions">
          <button type="button" className="btn btn-primary" disabled={!future.length} onClick={() => ics(future, `Ташриф: ${p.name}`, `tashrif-${p.id}.ics`)}>
            <Ico as={CalendarPlus} size={18} /> {T.addCalendar}
          </button>
          <button
            type="button"
            className="btn"
            disabled={!todays.length}
            onClick={async () => {
              const text = [p.name, fmtDay(now, lang), '', ...todays.map((e) => eventShareText(e, app).split('\n').slice(1).join('\n'))].join('\n\n');
              if ((await shareText(text)) === 'copied') app.say(T.copied);
            }}
          >
            <Ico as={Share2} size={18} /> {T.share}
          </button>
        </div>
        <section className="section">
          <h2 className="section-title">{T.today}</h2>
          {todays.length ? todays.map((e) => <EventRow key={e.id} e={e} exclude={p.id} />) : <p className="faint">{T.noMoreToday}</p>}
        </section>
        {[...byDay.entries()].map(([d, list]) => (
          <section className="section" key={d}>
            <h2 className="section-title">{fmtDay(list[0].s, lang)}</h2>
            {list.map((e) => <EventRow key={e.id} e={e} exclude={p.id} />)}
          </section>
        ))}
        {past.length > 0 && (
          <details className="section past">
            <summary className="section-title">{T.past} <span className="faint">{past.length}</span></summary>
            {past.map((e) => <EventRow key={e.id} e={e} exclude={p.id} />)}
          </details>
        )}
      </div>
    </>
  );
}

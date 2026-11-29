import type { CSSProperties } from 'react';
import { useApp } from '../state.tsx';
import { abs } from '../lib/time.ts';
import { fmtDate } from '../lib/i18n.ts';
import { departureOf } from '../lib/engine.ts';
import { clickable, Credit } from '../ui/bits.tsx';
import bkrmWhite from '../assets/img/logo-bkrm-h-white.png';
import bkrmBlue from '../assets/img/logo-bkrm-h-blue.png';
import uzbekfilm from '../assets/img/logo-uzbekfilm.png';

export function Info() {
  const { data, evs, now, T, lang, open, theme } = useApp();
  const program = data!.program;
  const used = program.venues.filter((v) => evs.some((e) => e.venueId === v.id) && !v.noMap);
  return (
    <div className="content screen">
      <h1 className="page-title appear">{T.tabInfo}</h1>

      <section className="block-section">
        <h2 className="section-title appear" style={{ '--i': 1 } as CSSProperties}>{T.flights}</h2>
        <div className="ig-card list-card appear" data-variant="solid" style={{ '--i': 2 } as CSSProperties}>
          <ul className="ig-rows">
            {program.guests.map((g) => {
              const arr = abs(g.arrival.date, g.arrival.time);
              const dep = departureOf(evs, g);
              return (
                <li key={g.id} className="row-li center" {...(dep ? clickable(() => open({ type: 'event', id: dep.id })) : {})}>
                  <span className="grow">
                    <span className="row-name">{g.name}</span>
                    <span className="row-sub num">{arr <= now ? '✓ ' : ''}{T.arrival}: {fmtDate(arr, lang)} {g.arrival.time}</span>
                    {dep && <span className={`row-sub num${dep.e > now ? ' tint' : ''}`}>{dep.e <= now ? '✓ ' : ''}{T.departure}: {fmtDate(dep.s, lang)} {dep.start}</span>}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="block-section">
        <h2 className="section-title appear" style={{ '--i': 3 } as CSSProperties}>{T.places}</h2>
        <div className="ig-card list-card appear" data-variant="solid" style={{ '--i': 4 } as CSSProperties}>
          <ul className="ig-rows">
            {used.map((v, i) => (
              <li key={v.id} className="row-li" style={{ '--i': Math.min(i, 14) } as CSSProperties} {...clickable(() => open({ type: 'venue', id: v.id }))}>
                <span className="grow row-name">{v.short}</span>
                <span className="row-go tint">{T.map}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="block-section">
        <h2 className="section-title appear" style={{ '--i': 5 } as CSSProperties}>{T.organizers}</h2>
        <div className="ig-card appear orgs" data-variant="solid" style={{ '--i': 6 } as CSSProperties}>
          <img src={uzbekfilm} alt="«Ўзбекфильм»" className="org-logo" />
          <img src={theme === 'dark' ? bkrmWhite : bkrmBlue} alt="Болалар контентини ривожлантириш маркази" className="org-logo" />
        </div>
      </section>
      <Credit />
    </div>
  );
}

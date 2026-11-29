import { IconChevronRight, IconMapPin, IconPlaneArrival, IconPlaneDeparture } from '@tabler/icons-react';
import { useApp } from '../state.tsx';
import { abs, hm } from '../lib/time.ts';
import { fmtDate, relIn } from '../lib/i18n.ts';
import { departureOf } from '../lib/engine.ts';
import { clickable, Kv, PageHeader, SectionHead } from '../ui/bits.tsx';
import { DoneMark, Ico } from '../ui/icons.tsx';
import bkrmWhite from '../assets/img/logo-bkrm-h-white.png';
import bkrmBlue from '../assets/img/logo-bkrm-h-blue.png';
import uzbekfilm from '../assets/img/logo-uzbekfilm.png';

export function Info() {
  const { data, evs, now, T, lang, open, venue, theme } = useApp();
  const program = data!.program;
  const used = program.venues.filter((v) => evs.some((e) => e.venueId === v.id));
  return (
    <div className="content">
      <PageHeader title={T.tabInfo} />
      <div className="ig-sections">
        <section>
          <SectionHead title={T.guests} meta={program.guests.length} />
          <div className="card-grid">
            {program.guests.map((g) => {
              const dep = departureOf(evs, g);
              return (
                <article key={g.id} className="ig-glass ig-card guest-info">
                  <h3 className="guest-title">{g.name}</h3>
                  <p className="muted">{g.about}</p>
                  {g.companion && <Kv k={T.companion}>{g.companion}{g.companionAbout ? `, ${g.companionAbout}` : ''}</Kv>}
                  {g.hotel && <Kv k={T.hotel}>{venue(g.hotel)?.name}</Kv>}
                  {g.cars && <Kv k={T.transport}>{g.cars}</Kv>}
                </article>
              );
            })}
          </div>
        </section>

        <section>
          <SectionHead title={T.flights} />
          <div className="ig-card list-card" data-variant="solid" data-bare>
            <ul className="ig-rows">
              {program.guests.flatMap((g) => {
                const arr = abs(g.arrival.date, g.arrival.time);
                const dep = departureOf(evs, g);
                const rows = [
                  <li key={`${g.id}-a`}>
                    <Ico as={IconPlaneArrival} className="faint" />
                    <span className="grow">
                      <b>{g.name}</b>, {T.arrival.toLowerCase()}
                      <br />
                      <span className="ig-meta num">{fmtDate(arr, lang)} {g.arrival.time}, {g.arrival.flight}{g.arrival.from ? `, ${g.arrival.from}` : ''}</span>
                    </span>
                    {arr <= now && <DoneMark />}
                  </li>,
                ];
                if (dep) {
                  rows.push(
                    <li key={`${g.id}-d`} {...clickable(() => open({ type: 'event', id: dep.id }))}>
                      <Ico as={IconPlaneDeparture} className={dep.s > now ? 'tint' : 'faint'} />
                      <span className="grow">
                        <b>{g.name}</b>, {T.departure.toLowerCase()}
                        <br />
                        <span className="ig-meta num">{fmtDate(dep.s, lang)} {dep.start}, {g.departure.to}, {T.flight}: {g.departure.flight || T.tbd}</span>
                      </span>
                      {dep.e <= now ? <DoneMark /> : <span className="small tint">{relIn(dep.s - now, lang)}</span>}
                    </li>,
                  );
                }
                return rows;
              })}
            </ul>
          </div>
        </section>

        <section>
          <SectionHead title={T.places} meta={used.length} />
          <div className="ig-card list-card" data-variant="solid" data-bare>
            <ul className="ig-rows">
              {used.map((v) => {
                const next = evs.find((e) => e.venueId === v.id && e.e > now);
                return (
                  <li key={v.id} {...clickable(() => open({ type: 'venue', id: v.id }))}>
                    <Ico as={IconMapPin} className="faint" />
                    <span className="grow">
                      <b>{v.name}</b>
                      <br />
                      <span className="ig-meta">{next ? `${fmtDate(next.s, lang)} ${hm(next.s)}, ${next.title}` : v.address || T.tbd}</span>
                    </span>
                    <Ico as={IconChevronRight} size={18} className="faint" />
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        <section>
          <SectionHead title={T.organizers} />
          <div className="ig-card" data-variant="solid">
            <div className="orgs">
              <img src={uzbekfilm} alt="«Ўзбекфильм»" className="org-logo" />
              <img src={theme === 'dark' ? bkrmWhite : bkrmBlue} alt="Болалар контентини ривожлантириш маркази" className="org-logo" />
            </div>
            <ul className="ig-rows">
              {program.organizers.map((o) => <li key={o.id}>{o.name}</li>)}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}

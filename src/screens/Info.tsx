import { useApp } from '../state.tsx';
import { abs, hm } from '../lib/time.ts';
import { fmtDate, relIn } from '../lib/i18n.ts';
import { departureOf } from '../lib/engine.ts';
import { TopBar } from '../ui/chrome.tsx';
import { Avatar, clickable, Kv } from '../ui/bits.tsx';
import { DoneMark, KindIcon } from '../ui/icons.tsx';
import bkrmWhite from '../assets/img/logo-bkrm-h-white.png';
import bkrmBlue from '../assets/img/logo-bkrm-h-blue.png';
import uzbekfilm from '../assets/img/logo-uzbekfilm.png';

export function Info() {
  const { data, evs, now, T, lang, open, venue, theme } = useApp();
  const program = data!.program;
  const usedVenues = program.venues.filter((v) => evs.some((e) => e.venueId === v.id));
  return (
    <>
      <TopBar title={T.tabInfo} />
      <div className="wrap stack">
        <section className="section">
          <h2 className="section-title">{T.guests}</h2>
          {program.guests.map((g) => {
            const dep = departureOf(evs, g);
            return (
              <div key={g.id} className="block guest-info">
                <div className="person-head">
                  <Avatar id={g.id} name={g.name} size={72} dir="people/guests" />
                  <h3>{g.name}</h3>
                </div>
                <p className="muted">{g.about}</p>
                {g.companion && <Kv k={T.companion}>{g.companion}{g.companionAbout ? `, ${g.companionAbout}` : ''}</Kv>}
                {g.hotel && <Kv k={T.hotel}>{venue(g.hotel)?.name}</Kv>}
                {g.cars && <Kv k={T.transport}>{g.cars}</Kv>}
                <Kv k={T.arrival}>
                  <span className="tnum">{fmtDate(abs(g.arrival.date, g.arrival.time), lang)} {g.arrival.time}</span>, {g.arrival.flight}
                  {g.arrival.from ? `, ${g.arrival.from}` : ''}
                </Kv>
                {dep && (
                  <Kv k={T.departure}>
                    <span className="tnum">{fmtDate(dep.s, lang)} {dep.start}</span>, {g.departure.to}
                  </Kv>
                )}
              </div>
            );
          })}
        </section>

        <section className="section">
          <h2 className="section-title">{T.flights}</h2>
          {program.guests.map((g) => {
            const arr = abs(g.arrival.date, g.arrival.time);
            const dep = departureOf(evs, g);
            return (
              <div key={g.id} className="flight-block">
                <div className="caps sub-label">{g.name}</div>
                <div className="flight">
                  <KindIcon kind="airport" size={20} />
                  <span className="flight-main">
                    <span className="tnum">{fmtDate(arr, lang)} {g.arrival.time}</span>
                    <span className="muted small">{T.arrival}, {g.arrival.flight}{g.arrival.from ? `, ${g.arrival.from}` : ''}</span>
                  </span>
                  {arr <= now && <DoneMark />}
                </div>
                {dep && (
                  <div className="flight" {...clickable(() => open({ type: 'event', id: dep.id }))}>
                    <KindIcon kind="departure" size={20} className={dep.s > now ? 'gold' : ''} />
                    <span className="flight-main">
                      <span className="tnum">{fmtDate(dep.s, lang)} {dep.start}</span>
                      <span className="muted small">{T.departure}, {g.departure.to}, {T.flight}: {g.departure.flight || T.tbd}</span>
                      <span className="faint small">{T.pickup}: {g.departure.pickup || T.tbd}</span>
                    </span>
                    {dep.e <= now ? <DoneMark /> : <span className="small gold">{relIn(dep.s - now, lang)}</span>}
                  </div>
                )}
              </div>
            );
          })}
        </section>

        <section className="section">
          <h2 className="section-title">{T.places}</h2>
          {usedVenues.map((v) => {
            const next = evs.find((e) => e.venueId === v.id && e.e > now);
            return (
              <div key={v.id} className="contact" {...clickable(() => open({ type: 'venue', id: v.id }))}>
                <span className="contact-main">
                  <span>{v.name}</span>
                  <span className="faint small">{v.address || T.tbd}</span>
                  {next && <span className="muted small"><span className="tnum">{fmtDate(next.s, lang)} {hm(next.s)}</span> {next.title}</span>}
                </span>
              </div>
            );
          })}
        </section>

        <section className="section">
          <h2 className="section-title">{T.organizers}</h2>
          <div className="orgs">
            <img src={uzbekfilm} alt="«Ўзбекфильм»" className="org-logo" />
            <img src={theme === 'dark' ? bkrmWhite : bkrmBlue} alt="Болалар контентини ривожлантириш маркази" className="org-logo" />
          </div>
          {program.organizers.map((o) => <p key={o.id} className="muted">{o.name}</p>)}
        </section>
      </div>
    </>
  );
}

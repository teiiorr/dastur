import { useMemo, type CSSProperties } from 'react';
import { renderSVG } from 'uqr';
import { useApp } from '../state.tsx';
import { hm } from '../lib/time.ts';
import { fmtDate } from '../lib/i18n.ts';
import { onDuty, problems } from '../lib/engine.ts';
import { codeFor } from '../lib/codes.ts';
import { copyText, tgShareHref } from '../lib/links.ts';
import { Avatar, clickable, Faces } from '../ui/bits.tsx';
import { PhotoUpload } from '../ui/PhotoUpload.tsx';

export function Shtab() {
  const { evs, now, data, T, lang, person, open, say, venue, guestNames, admin } = useApp();
  const program = data!.program;
  const base = `${location.origin}${location.pathname}`;
  const duty = onDuty(evs, now);
  const list = problems(evs, program, data!.contacts, now).filter((p) => !('past' in p) || !p.past);
  const qr = useMemo(() => renderSVG(base, { border: 1 }), [base]);
  const names = (ids: string[]) => ids.map((id) => person(id)?.name ?? id).join(', ');

  return (
    <div className="content screen">
      <h1 className="page-title appear">{T.tabShtab}</h1>

      {admin && (
        <section className="block-section">
          <h2 className="section-title appear">{T.photos}</h2>
          <p className="faint small appear">{T.photoHint}</p>
          <div className="ig-card list-card appear" data-variant="solid">
            <ul className="ig-rows">
              {program.people.map((p) => (
                <li key={p.id} className="row-li">
                  <Avatar id={p.id} size={56} />
                  <span className="grow row-name">{p.name}</span>
                  <PhotoUpload id={p.id} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="block-section">
        <h2 className="section-title appear" style={{ '--i': 1 } as CSSProperties}>{T.onDutyNow}</h2>
        <div className="ig-card list-card appear" data-variant="solid" style={{ '--i': 2 } as CSSProperties}>
          <ul className="ig-rows">
            {duty.length === 0 && <li className="muted">{T.nobodyOnDuty}</li>}
            {duty.map(({ personId, ev }) => (
              <li key={`${personId}-${ev.id}`} className="row-li" {...clickable(() => open({ type: 'person', id: personId }))}>
                <Avatar id={personId} size={56} />
                <span className="grow">
                  <span className="row-name">{person(personId)?.name}</span>
                  <span className="row-sub tint num">{ev.start}–{hm(ev.e)} {ev.title}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="block-section">
        <h2 className="section-title appear" style={{ '--i': 3 } as CSSProperties}>{T.problems}</h2>
        <div className="ig-card list-card appear" data-variant="solid" style={{ '--i': 4 } as CSSProperties}>
          <ul className="ig-rows">
            {list.map((p, i) => {
              let title = '';
              let body = '';
              let target: string | null = null;
              const faces = p.type === 'conflict' ? [p.personId] : p.type === 'noPhone' ? p.personIds : [];
              if (p.type === 'conflict') {
                title = `${T.conflict}: ${person(p.personId)?.name}`;
                body = `${fmtDate(p.a.s, lang)}, ${p.a.start}`;
                target = p.a.id;
              } else if (p.type === 'gap') {
                title = `${T.gap}: ${guestNames[p.lane]}`;
                body = `${fmtDate(p.b.s, lang)}, ${hm(p.a.e)} ${venue(p.a.venueId)?.short} → ${p.b.start} ${venue(p.b.venueId)?.short}`;
                target = p.b.id;
              } else if (p.type === 'noDuty') {
                title = T.noDuty;
                body = `${p.ev.start} ${p.ev.title}`;
                target = p.ev.id;
              } else if (p.type === 'noPhone') {
                title = `${T.noPhone}: ${p.personIds.length}`;
                body = names(p.personIds);
              } else if (p.type === 'noDrivers') {
                title = T.noDrivers;
              } else if (p.type === 'noAddress') {
                title = `${T.noAddress}: ${p.venueIds.length}`;
              }
              return (
                <li key={i} className="row-li" {...(target ? clickable(() => open({ type: 'event', id: target! })) : {})}>
                  <span className="grow">
                    <span className="row-name warning">{title}</span>
                    {body && <span className="row-sub">{body}</span>}
                    <Faces ids={faces} size={40} />
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="block-section">
        <h2 className="section-title appear" style={{ '--i': 5 } as CSSProperties}>{T.links}</h2>
        <div className="ig-card list-card appear" data-variant="solid" style={{ '--i': 6 } as CSSProperties}>
          <ul className="ig-rows">
            {program.people.map((p) => {
              const url = `${base}#/u/${p.id}`;
              return (
                <li key={p.id} className="row-li">
                  <span className="grow">
                    <span className="row-name">{p.name}</span>
                    <span className="row-sub">{T.codeLabel}: <b className="tint">{codeFor(p.name)}</b></span>
                  </span>
                  <button type="button" className="ig-button" data-variant="outline" onClick={async () => (await copyText(url)) && say(T.copied)}>{T.copy}</button>
                  <a className="ig-button" data-variant="outline" href={tgShareHref(url, p.name)} target="_blank" rel="noreferrer">TG</a>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="block-section">
        <h2 className="section-title appear" style={{ '--i': 7 } as CSSProperties}>{T.commonLink}</h2>
        <div className="ig-card appear" data-variant="solid" style={{ '--i': 8 } as CSSProperties}>
          <div className="qr" dangerouslySetInnerHTML={{ __html: qr }} />
        </div>
      </section>
    </div>
  );
}

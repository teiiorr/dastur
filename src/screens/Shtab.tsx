import { useMemo } from 'react';
import { Copy, Send, TriangleAlert } from 'lucide-react';
import { renderSVG } from 'uqr';
import { useApp } from '../state.tsx';
import { hm } from '../lib/time.ts';
import { fmtDate } from '../lib/i18n.ts';
import { onDuty, problems, soon } from '../lib/engine.ts';
import { codeFor } from '../lib/codes.ts';
import { copyText, tgShareHref } from '../lib/links.ts';
import { TopBar } from '../ui/chrome.tsx';
import { Avatar, clickable, Kv } from '../ui/bits.tsx';
import { Ico } from '../ui/icons.tsx';

export function Shtab() {
  const app = useApp();
  const { evs, now, data, T, lang, person, open, say, venue, guestNames } = app;
  const program = data!.program;
  const base = `${location.origin}${location.pathname}`;
  const duty = onDuty(evs, now);
  const next = soon(evs, now).filter((e) => e.s > now);
  const list = problems(evs, program, data!.contacts, now);
  const qr = useMemo(() => renderSVG(base, { border: 1, whiteColor: '#F5EFE4', blackColor: '#0D0A0A' }), [base]);

  const names = (ids: string[]) => ids.map((id) => person(id)?.name ?? id).join(', ');

  return (
    <>
      <TopBar title={T.tabShtab} />
      <div className="wrap stack">
        <section className="section">
          <h2 className="section-title">{T.onDutyNow}</h2>
          {duty.length === 0 && <p className="faint">{T.nobodyOnDuty}</p>}
          {duty.map(({ personId, ev }) => {
            const p = person(personId);
            if (!p) return null;
            return (
              <div key={`${personId}-${ev.id}`} className="contact" {...clickable(() => open({ type: 'person', id: personId }))}>
                <Avatar id={p.id} name={p.name} size={48} on />
                <span className="contact-main">
                  <span>{p.name}</span>
                  <span className="muted small"><span className="tnum">{ev.start}–{hm(ev.e)}</span> {ev.title}</span>
                </span>
              </div>
            );
          })}
        </section>

        <section className="section">
          <h2 className="section-title">{T.next2h}</h2>
          {next.length === 0 && <p className="faint">{T.nothing2h}</p>}
          {next.map((e) => (
            <Kv key={e.id} k={e.start}>
              <button type="button" className="link-line" onClick={() => open({ type: 'event', id: e.id })}>{e.title}</button>
              <div className="muted small">{names(e.duties.map((d) => d.personId))}</div>
            </Kv>
          ))}
        </section>

        <section className="section">
          <h2 className="section-title">{T.problems}</h2>
          {list.map((p, i) => {
            let title = '';
            let body = '';
            let past = false;
            let target: string | null = null;
            if (p.type === 'conflict') {
              title = `${T.conflict}: ${person(p.personId)?.name}`;
              body = `${fmtDate(p.a.s, lang)} ${p.a.start} ${p.a.title} / ${p.b.start} ${p.b.title}`;
              past = p.past;
              target = p.a.id;
            } else if (p.type === 'gap') {
              title = `${T.gap}: ${guestNames[p.lane]}`;
              body = `${fmtDate(p.b.s, lang)} ${hm(p.a.e)} ${venue(p.a.venueId)?.short} → ${p.b.start} ${venue(p.b.venueId)?.short}`;
              past = p.past;
              target = p.b.id;
            } else if (p.type === 'noDuty') {
              title = T.noDuty;
              body = `${p.ev.start} ${p.ev.title}`;
              past = p.past;
              target = p.ev.id;
            } else if (p.type === 'noPhone') {
              title = `${T.noPhone} (${p.personIds.length})`;
              body = names(p.personIds);
            } else if (p.type === 'noDrivers') {
              title = T.noDrivers;
            } else if (p.type === 'noAddress') {
              title = `${T.noAddress} (${p.venueIds.length})`;
              body = p.venueIds.map((id) => venue(id)?.short).join(', ');
            }
            return (
              <div key={i} className={`problem${past ? ' is-past' : ''}`} {...(target ? clickable(() => open({ type: 'event', id: target! })) : {})}>
                <Ico as={TriangleAlert} size={18} className={past ? 'faint' : 'warn'} />
                <span className="contact-main">
                  <span>{title}{past && <span className="faint small">, {T.pastProblem}</span>}</span>
                  {body && <span className="muted small">{body}</span>}
                </span>
              </div>
            );
          })}
        </section>

        <section className="section">
          <h2 className="section-title">{T.questions}</h2>
          {program.questions.map((q, i) => <p key={i} className="muted question">{q}</p>)}
        </section>

        <section className="section">
          <h2 className="section-title">{T.links}</h2>
          {program.people.map((p) => {
            const url = `${base}#/u/${p.id}`;
            return (
              <div key={p.id} className="contact">
                <Avatar id={p.id} name={p.name} size={48} />
                <span className="contact-main">
                  <span>{p.name}</span>
                  <span className="muted small">{T.codeLabel}: <span className="gold tnum">{codeFor(p.name)}</span></span>
                </span>
                <span className="contact-btns">
                  <button type="button" className="btn btn-icon" aria-label={T.copy} onClick={async () => (await copyText(url)) && say(T.copied)}>
                    <Ico as={Copy} size={18} />
                  </button>
                  <a className="btn btn-icon" aria-label={T.sendTg} href={tgShareHref(url, `${p.name}`)} target="_blank" rel="noreferrer">
                    <Ico as={Send} size={18} />
                  </a>
                </span>
              </div>
            );
          })}
        </section>

        <section className="section">
          <h2 className="section-title">{T.commonLink}</h2>
          <div className="qr" dangerouslySetInnerHTML={{ __html: qr }} />
          <p className="muted small">{base}</p>
        </section>
      </div>
    </>
  );
}

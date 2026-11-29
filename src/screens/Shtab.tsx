import { useMemo } from 'react';
import { IconAlertTriangle, IconBrandTelegram, IconCopy } from '@tabler/icons-react';
import { renderSVG } from 'uqr';
import { useApp } from '../state.tsx';
import { hm } from '../lib/time.ts';
import { fmtDate } from '../lib/i18n.ts';
import { onDuty, problems, soon } from '../lib/engine.ts';
import { codeFor } from '../lib/codes.ts';
import { copyText, tgShareHref } from '../lib/links.ts';
import { Avatar, clickable, PageHeader, SectionHead } from '../ui/bits.tsx';
import { Ico } from '../ui/icons.tsx';

export function Shtab() {
  const { evs, now, data, T, lang, person, open, say, venue, guestNames } = useApp();
  const program = data!.program;
  const base = `${location.origin}${location.pathname}`;
  const duty = onDuty(evs, now);
  const next = soon(evs, now).filter((e) => e.s > now);
  const list = problems(evs, program, data!.contacts, now);
  const qr = useMemo(() => renderSVG(base, { border: 1 }), [base]);
  const names = (ids: string[]) => ids.map((id) => person(id)?.name ?? id).join(', ');

  return (
    <div className="content">
      <PageHeader title={T.tabShtab} />
      <div className="ig-sections">
        <section>
          <SectionHead title={T.onDutyNow} meta={duty.length} />
          <div className="ig-card list-card" data-variant="solid" data-bare>
            <ul className="ig-rows">
              {duty.length === 0 && <li className="muted">{T.nobodyOnDuty}</li>}
              {duty.map(({ personId, ev }) => {
                const p = person(personId);
                return p ? (
                  <li key={`${personId}-${ev.id}`} {...clickable(() => open({ type: 'person', id: personId }))}>
                    <Avatar id={p.id} name={p.name} size={40} busy />
                    <span className="grow"><b>{p.name}</b><br /><span className="ig-meta num">{ev.start}–{hm(ev.e)}, {ev.title}</span></span>
                  </li>
                ) : null;
              })}
            </ul>
          </div>
        </section>

        <section>
          <SectionHead title={T.next2h} meta={next.length} />
          <div className="ig-card list-card" data-variant="solid" data-bare>
            <ul className="ig-rows">
              {next.length === 0 && <li className="muted">{T.nothing2h}</li>}
              {next.map((e) => (
                <li key={e.id} {...clickable(() => open({ type: 'event', id: e.id }))}>
                  <b className="num slot-time">{e.start}</b>
                  <span className="grow">{e.title}<br /><span className="ig-meta">{names(e.duties.map((d) => d.personId))}</span></span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section>
          <SectionHead title={T.problems} meta={list.length} />
          <div className="ig-card list-card" data-variant="solid" data-bare>
            <ul className="ig-rows">
              {list.map((p, i) => {
                let title = '';
                let body = '';
                let past = false;
                let target: string | null = null;
                if (p.type === 'conflict') {
                  title = `${T.conflict}: ${person(p.personId)?.name}`;
                  body = `${fmtDate(p.a.s, lang)}, ${p.a.start} ${p.a.title}; ${p.b.start} ${p.b.title}`;
                  past = p.past;
                  target = p.a.id;
                } else if (p.type === 'gap') {
                  title = `${T.gap}: ${guestNames[p.lane]}`;
                  body = `${fmtDate(p.b.s, lang)}, ${hm(p.a.e)} ${venue(p.a.venueId)?.short} → ${p.b.start} ${venue(p.b.venueId)?.short}`;
                  past = p.past;
                  target = p.b.id;
                } else if (p.type === 'noDuty') {
                  title = T.noDuty;
                  body = `${p.ev.start} ${p.ev.title}`;
                  past = p.past;
                  target = p.ev.id;
                } else if (p.type === 'noPhone') {
                  title = `${T.noPhone}: ${p.personIds.length}`;
                  body = names(p.personIds);
                } else if (p.type === 'noDrivers') {
                  title = T.noDrivers;
                } else if (p.type === 'noAddress') {
                  title = `${T.noAddress}: ${p.venueIds.length}`;
                  body = p.venueIds.map((id) => venue(id)?.short).join(', ');
                }
                return (
                  <li key={i} className={past ? 'is-past' : ''} {...(target ? clickable(() => open({ type: 'event', id: target! })) : {})}>
                    <Ico as={IconAlertTriangle} className={past ? 'faint' : 'warning'} />
                    <span className="grow"><b>{title}</b>{past && <span className="ig-meta">, {T.pastProblem}</span>}{body && <><br /><span className="ig-meta">{body}</span></>}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        <section>
          <SectionHead title={T.questions} meta={program.questions.length} />
          <div className="ig-card list-card" data-variant="solid" data-bare>
            <ul className="ig-rows">{program.questions.map((q, i) => <li key={i} className="muted">{q}</li>)}</ul>
          </div>
        </section>

        <section>
          <SectionHead title={T.links} meta={program.people.length} />
          <div className="ig-card list-card" data-variant="solid" data-bare>
            <ul className="ig-rows">
              {program.people.map((p) => {
                const url = `${base}#/u/${p.id}`;
                return (
                  <li key={p.id}>
                    <Avatar id={p.id} name={p.name} size={40} />
                    <span className="grow"><b>{p.name}</b><br /><span className="ig-meta">{T.codeLabel}: <b className="tint num">{codeFor(p.name)}</b></span></span>
                    <button type="button" className="ig-button" data-variant="outline" data-icon="only" data-size="s" aria-label={T.copy} onClick={async () => (await copyText(url)) && say(T.copied)}>
                      <Ico as={IconCopy} />
                    </button>
                    <a className="ig-button" data-variant="outline" data-icon="only" data-size="s" aria-label={T.sendTg} href={tgShareHref(url, p.name)} target="_blank" rel="noreferrer">
                      <Ico as={IconBrandTelegram} />
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        <section>
          <SectionHead title={T.commonLink} />
          <div className="ig-card" data-variant="solid">
            <div className="qr" dangerouslySetInnerHTML={{ __html: qr }} />
            <p className="ig-meta">{base}</p>
          </div>
        </section>
      </div>
    </div>
  );
}

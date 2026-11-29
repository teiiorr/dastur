import { Copy, Phone, Send } from 'lucide-react';
import { useApp } from '../state.tsx';
import { hm } from '../lib/time.ts';
import { fmtDate } from '../lib/i18n.ts';
import { myTask } from '../lib/engine.ts';
import { copyText, telHref, tgHref } from '../lib/links.ts';
import type { ContactEntry } from '../lib/types.ts';
import { Header } from '../ui/chrome.tsx';
import { Avatar, clickable } from '../ui/bits.tsx';
import { Ico } from '../ui/icons.tsx';
import { normName } from '../lib/engine.ts';

function ContactButtons({ c }: { c: ContactEntry }) {
  const { T, say } = useApp();
  const tg = tgHref(c);
  if (!c.phone && !tg) return <span className="faint small">{T.phoneTbd}</span>;
  return (
    <span className="contact-btns">
      {c.phone && <a className="btn btn-icon" href={telHref(c.phone)} aria-label={T.call} onClick={(e) => e.stopPropagation()}><Ico as={Phone} size={18} /></a>}
      {tg && <a className="btn btn-icon" href={tg} target="_blank" rel="noreferrer" aria-label={T.telegram} onClick={(e) => e.stopPropagation()}><Ico as={Send} size={18} /></a>}
      {c.phone && (
        <button type="button" className="btn btn-icon" aria-label={T.copy} onClick={async (e) => { e.stopPropagation(); if (await copyText(c.phone!)) say(T.copied); }}>
          <Ico as={Copy} size={18} />
        </button>
      )}
    </span>
  );
}

export function Contacts() {
  const { data, evs, now, T, lang, contact, open, guestNames } = useApp();
  const program = data!.program;
  const contacts = data!.contacts;
  const people = [...program.people].sort((a, b) => {
    const ta = myTask(evs, a.id, now)?.ev.s ?? Infinity;
    const tb = myTask(evs, b.id, now)?.ev.s ?? Infinity;
    return ta - tb || normName(a.name).localeCompare(normName(b.name), 'ru');
  });
  return (
    <>
      <Header title={T.tabContacts} />
      <div className="wrap stack">
        {contacts.shtab && (
          <section className="section">
            <h2 className="section-title">{T.shtabContact}</h2>
            <div className="contact">
              <span className="contact-main"><span>{contacts.shtab.name}</span></span>
              <ContactButtons c={contacts.shtab} />
            </div>
          </section>
        )}
        <section className="section">
          <h2 className="section-title">{T.people}</h2>
          {people.map((p) => {
            const task = myTask(evs, p.id, now);
            return (
              <div key={p.id} className="contact" {...clickable(() => open({ type: 'person', id: p.id }))}>
                <Avatar id={p.id} name={p.name} size={72} on={!!task?.live} />
                <span className="contact-main">
                  <span>{p.name}</span>
                  {task ? (
                    <span className={`small ${task.live ? 'ok' : 'muted'}`}>
                      <span className="tnum">{task.live ? T.live : `${fmtDate(task.ev.s, lang)} ${hm(task.ev.s)}`}</span> {task.ev.title}
                    </span>
                  ) : (
                    <span className="faint small">{T.allDone}</span>
                  )}
                </span>
                <ContactButtons c={contact(p.id)} />
              </div>
            );
          })}
        </section>
        <section className="section">
          <h2 className="section-title">{T.drivers}</h2>
          {contacts.drivers.map((d) => (
            <div key={d.car} className="contact">
              <span className="contact-main">
                <span>{T.car} {d.car} {d.model ?? ''}</span>
                <span className="muted small">{guestNames[d.guest]}</span>
                <span className="faint small">{d.name || T.tbd}{d.plate ? `, ${d.plate}` : ''}</span>
              </span>
              <ContactButtons c={d} />
            </div>
          ))}
        </section>
        {contacts.hotel && (
          <section className="section">
            <h2 className="section-title">{T.hotel}</h2>
            <div className="contact">
              <span className="contact-main"><span>{contacts.hotel.name}</span></span>
              <ContactButtons c={contacts.hotel} />
            </div>
          </section>
        )}
      </div>
    </>
  );
}

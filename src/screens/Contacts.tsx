import type { CSSProperties } from 'react';
import { useApp } from '../state.tsx';
import type { ContactEntry } from '../lib/types.ts';
import { hm } from '../lib/time.ts';
import { myTask, normName } from '../lib/engine.ts';
import { telHref } from '../lib/links.ts';
import { Avatar, clickable } from '../ui/bits.tsx';

function Call({ c }: { c: ContactEntry }) {
  const { T } = useApp();
  if (!c.phone) return null;
  return (
    <a className="ig-button" data-variant="primary" href={telHref(c.phone)} onClick={(e) => e.stopPropagation()}>{T.call}</a>
  );
}

export function Contacts() {
  const { data, evs, now, T, contact, open, guestNames } = useApp();
  const { program, contacts } = data!;
  const people = [...program.people].sort((a, b) => {
    const ta = myTask(evs, a.id, now)?.ev.s ?? Infinity;
    const tb = myTask(evs, b.id, now)?.ev.s ?? Infinity;
    return ta - tb || normName(a.name).localeCompare(normName(b.name), 'ru');
  });
  return (
    <div className="content screen">
      <h1 className="page-title appear">{T.tabContacts}</h1>
      <section className="block-section">
        <h2 className="section-title appear" style={{ '--i': 1 } as CSSProperties}>{T.people}</h2>
        <div className="ig-card list-card appear" data-variant="solid" style={{ '--i': 2 } as CSSProperties}>
          <ul className="ig-rows">
            {people.map((p, i) => {
              const task = myTask(evs, p.id, now);
              return (
                <li key={p.id} className="row-li" style={{ '--i': Math.min(i, 14) } as CSSProperties} {...clickable(() => open({ type: 'person', id: p.id }))}>
                  <Avatar id={p.id} size={56} />
                  <span className="grow">
                    <span className="row-name">{p.name}</span>
                    {task && <span className={`row-sub num${task.live ? ' tint' : ''}`}>{task.live ? T.nowLive : hm(task.ev.s)}</span>}
                  </span>
                  <Call c={contact(p.id)} />
                </li>
              );
            })}
          </ul>
        </div>
      </section>
      <section className="block-section">
        <h2 className="section-title appear" style={{ '--i': 3 } as CSSProperties}>{T.drivers}</h2>
        <div className="ig-card list-card appear" data-variant="solid" style={{ '--i': 4 } as CSSProperties}>
          <ul className="ig-rows">
            {contacts.drivers.map((d) => (
              <li key={d.car} className="row-li">
                <span className="grow">
                  <span className="row-name">{T.car} {d.car}</span>
                  <span className="row-sub">{guestNames[d.guest]}{d.name ? `, ${d.name}` : ''}</span>
                </span>
                <Call c={d} />
              </li>
            ))}
          </ul>
        </div>
      </section>
      {contacts.hotel && (
        <section className="block-section">
          <h2 className="section-title appear" style={{ '--i': 5 } as CSSProperties}>{T.hotel}</h2>
          <div className="ig-card list-card appear" data-variant="solid" style={{ '--i': 6 } as CSSProperties}>
            <ul className="ig-rows">
              <li className="row-li"><span className="grow row-name">{contacts.hotel.name}</span><Call c={contacts.hotel} /></li>
            </ul>
          </div>
        </section>
      )}
      <p className="faint center">{T.phoneTbd}</p>
    </div>
  );
}

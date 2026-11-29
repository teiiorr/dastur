import { IconBrandTelegram, IconCar, IconChevronRight, IconPhone } from '@tabler/icons-react';
import { useApp } from '../state.tsx';
import type { ContactEntry } from '../lib/types.ts';
import { hm } from '../lib/time.ts';
import { fmtDate } from '../lib/i18n.ts';
import { myTask, normName } from '../lib/engine.ts';
import { telHref, tgHref } from '../lib/links.ts';
import { Avatar, clickable, PageHeader, SectionHead } from '../ui/bits.tsx';
import { Ico } from '../ui/icons.tsx';

function CallButtons({ c }: { c: ContactEntry }) {
  const { T } = useApp();
  const tg = tgHref(c);
  if (!c.phone && !tg) return <span className="ig-meta">{T.phoneTbd}</span>;
  return (
    <span className="call-btns">
      {c.phone && (
        <a className="ig-button" data-variant="primary" data-icon="only" href={telHref(c.phone)} aria-label={T.call} onClick={(e) => e.stopPropagation()}>
          <Ico as={IconPhone} />
        </a>
      )}
      {tg && (
        <a className="ig-button" data-variant="outline" data-icon="only" href={tg} target="_blank" rel="noreferrer" aria-label={T.telegram} onClick={(e) => e.stopPropagation()}>
          <Ico as={IconBrandTelegram} />
        </a>
      )}
    </span>
  );
}

export function Contacts() {
  const { data, evs, now, T, lang, contact, open, guestNames } = useApp();
  const { program, contacts } = data!;
  const people = [...program.people].sort((a, b) => {
    const ta = myTask(evs, a.id, now)?.ev.s ?? Infinity;
    const tb = myTask(evs, b.id, now)?.ev.s ?? Infinity;
    return ta - tb || normName(a.name).localeCompare(normName(b.name), 'ru');
  });
  return (
    <div className="content">
      <PageHeader title={T.tabContacts} />
      <div className="ig-sections">
        {contacts.shtab && (
          <section>
            <SectionHead title={T.shtabContact} />
            <div className="ig-card list-card" data-variant="solid" data-bare>
              <ul className="ig-rows"><li><span className="grow"><b>{contacts.shtab.name}</b></span><CallButtons c={contacts.shtab} /></li></ul>
            </div>
          </section>
        )}
        <section>
          <SectionHead title={T.people} meta={people.length} />
          <div className="ig-card list-card" data-variant="solid" data-bare>
            <ul className="ig-rows">
              {people.map((p) => {
                const task = myTask(evs, p.id, now);
                return (
                  <li key={p.id} {...clickable(() => open({ type: 'person', id: p.id }))}>
                    <Avatar id={p.id} name={p.name} size={44} busy={!!task?.live} />
                    <span className="grow">
                      <b>{p.name}</b>
                      <br />
                      {task ? (
                        <span className={`small ${task.live ? 'tint' : 'ig-meta'}`}>
                          {task.live ? T.live : `${fmtDate(task.ev.s, lang)} ${hm(task.ev.s)}`}, {task.ev.title}
                        </span>
                      ) : (
                        <span className="ig-meta">{T.allDone}</span>
                      )}
                    </span>
                    <CallButtons c={contact(p.id)} />
                    <Ico as={IconChevronRight} size={18} className="faint" />
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
        <section>
          <SectionHead title={T.drivers} />
          <div className="ig-card list-card" data-variant="solid" data-bare>
            <ul className="ig-rows">
              {contacts.drivers.map((d) => (
                <li key={d.car}>
                  <Ico as={IconCar} className="faint" />
                  <span className="grow">
                    <b>{T.car} {d.car}</b>, {guestNames[d.guest]}
                    <br />
                    <span className="ig-meta">{d.name || T.tbd}{d.plate ? `, ${d.plate}` : ''}</span>
                  </span>
                  <CallButtons c={d} />
                </li>
              ))}
            </ul>
          </div>
        </section>
        {contacts.hotel && (
          <section>
            <SectionHead title={T.hotel} />
            <div className="ig-card list-card" data-variant="solid" data-bare>
              <ul className="ig-rows"><li><span className="grow"><b>{contacts.hotel.name}</b></span><CallButtons c={contacts.hotel} /></li></ul>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

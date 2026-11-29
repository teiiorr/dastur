import { useEffect, type ReactNode } from 'react';
import { CalendarPlus, Copy, History, Languages, LogOut, Moon, Navigation, Phone, RadioTower, Send, Share2, Sun, X } from 'lucide-react';
import { useApp } from '../state.tsx';
import type { Ev } from '../lib/types.ts';
import { fmtDay, guestLabel, KIND, relIn, relLeft, ROLE } from '../lib/i18n.ts';
import { handover, isDone, isLive, mine, progressOf } from '../lib/engine.ts';
import { hm } from '../lib/time.ts';
import { copyText, download, googleHref, shareText, telHref, tgHref, yandexHref } from '../lib/links.ts';
import { buildIcs } from '../lib/ics.ts';
import { Avatar, Kv, People, Progress, rolesOf, timeRange, VenueLine } from './bits.tsx';
import { Ico, KindIcon, Star } from './icons.tsx';

export function Sheet({ children, label }: { children: ReactNode; label: string }) {
  const { close, T } = useApp();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    document.addEventListener('keydown', onKey);
    document.body.classList.add('no-scroll');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('no-scroll');
    };
  }, [close]);
  return (
    <div className="sheet-wrap" role="dialog" aria-modal="true" aria-label={label}>
      <button type="button" className="sheet-backdrop" aria-label={T.close} onClick={close} />
      <div className="sheet">
        <button type="button" className="sheet-close btn btn-icon" onClick={close} aria-label={T.close}>
          <Ico as={X} size={20} />
        </button>
        {children}
      </div>
    </div>
  );
}

export function eventShareText(e: Ev, app: ReturnType<typeof useApp>): string {
  const v = app.venue(e.venueId);
  const who = guestLabel(e.lanes, app.lang, app.guestNames);
  const duties = e.duties.map((d) => app.person(d.personId)?.name).filter(Boolean).join(', ');
  return [fmtDay(e.s, app.lang), `${timeRange(e)} ${e.title}`, who, v ? v.name : '', duties ? `${app.T.masul}: ${duties}` : '']
    .filter(Boolean)
    .join('\n');
}

export function useIcs() {
  const app = useApp();
  return (evs: Ev[], name: string, file: string) => {
    if (!app.data) return;
    download(file, buildIcs(app.data.program, evs, name), 'text/calendar;charset=utf-8');
  };
}

function EventSheet({ id }: { id: string }) {
  const app = useApp();
  const { evs, now, lang, T, person, open, me } = app;
  const ics = useIcs();
  const e = evs.find((x) => x.id === id);
  if (!e) return null;
  const live = isLive(e, now);
  const done = isDone(e, now);
  const { prev, next } = handover(evs, e);
  const ch = app.changed.get(e.id);
  return (
    <Sheet label={e.title}>
      <div className="sheet-head">
        <span className="sheet-kind"><KindIcon kind={e.kind} size={22} className="gold" /><span className="caps">{KIND[lang][e.kind]}</span></span>
        <h2>{e.critical && <Star size={22} strokeWidth={1.5} className="gold" aria-hidden />} {e.title}</h2>
      </div>
      <Kv k={T.time}>
        <span className="tnum">{timeRange(e)}</span>
        {ch?.wasStart && <span className="warn"> {T.changed}: <s>{ch.wasStart}</s></span>}
        <div className="muted small">
          {e.cancelled ? <span className="err">{T.cancelled}</span> : live ? relLeft(e.e - now, lang) : done ? <span className="ok">{T.done}</span> : relIn(e.s - now, lang)}
        </div>
        {live && <Progress value={progressOf(e, now)} />}
      </Kv>
      <Kv k={T.date}>{fmtDay(e.s, lang)}</Kv>
      <Kv k={T.guest}>{guestLabel(e.lanes, lang, app.guestNames)}</Kv>
      {e.venueId && <Kv k={T.place}><VenueLine e={e} /></Kv>}
      {e.duties.length > 0 && <Kv k={T.masul}><People ids={e.duties.map((d) => d.personId)} roles={rolesOf(e)} size={48} /></Kv>}
      {e.with?.length ? (
        <Kv k={T.withLabel}>
          {e.with.map((w) => person(w)).filter(Boolean).map((p) => (
            <div key={p!.id}>{p!.name}{p!.title && <div className="muted small">{p!.title}</div>}</div>
          ))}
        </Kv>
      ) : null}
      {prev && (
        <Kv k={T.from}>
          <button type="button" className="link-line" onClick={() => open({ type: 'event', id: prev.id })}>
            <span className="tnum">{prev.start}</span> {prev.title}
          </button>
          <People ids={prev.duties.map((d) => d.personId)} exclude={me} size={36} />
        </Kv>
      )}
      {next && (
        <Kv k={T.to}>
          <button type="button" className="link-line" onClick={() => open({ type: 'event', id: next.id })}>
            <span className="tnum">{next.start}</span> {next.title}
          </button>
          <People ids={next.duties.map((d) => d.personId)} exclude={me} size={36} />
        </Kv>
      )}
      {e.note && <Kv k={T.note}>{e.note}</Kv>}
      {e.text !== e.title && <Kv k={T.text}><span className="muted">{e.text}</span></Kv>}
      <div className="actions">
        <button type="button" className="btn" onClick={async () => {
          const r = await shareText(eventShareText(e, app));
          if (r === 'copied') app.say(T.copied);
        }}>
          <Ico as={Share2} size={18} /> {T.share}
        </button>
        <button type="button" className="btn" onClick={() => ics([e], e.title, `tashrif-${e.id}.ics`)}>
          <Ico as={CalendarPlus} size={18} /> {T.addCalendar}
        </button>
      </div>
    </Sheet>
  );
}

function PersonSheet({ id }: { id: string }) {
  const app = useApp();
  const { person, contact, evs, now, T, lang, open } = app;
  const p = person(id);
  if (!p) return null;
  const c = contact(id);
  const tg = tgHref(c);
  const upcoming = mine(evs, id).filter((e) => e.e > now);
  return (
    <Sheet label={p.name}>
      <div className="person-head">
        <Avatar id={p.id} name={p.name} size={112} on={upcoming.some((e) => isLive(e, now))} />
        <div>
          <h2>{p.name}</h2>
          {p.title && <div className="muted small">{p.title}</div>}
        </div>
      </div>
      <div className="actions">
        {c.phone ? (
          <a className="btn btn-primary" href={telHref(c.phone)}><Ico as={Phone} size={18} /> {T.call}</a>
        ) : (
          <span className="faint">{T.phoneTbd}</span>
        )}
        {tg && <a className="btn" href={tg} target="_blank" rel="noreferrer"><Ico as={Send} size={18} /> {T.telegram}</a>}
        {c.phone && (
          <button type="button" className="btn" onClick={async () => (await copyText(c.phone!)) && app.say(T.copied)}>
            <Ico as={Copy} size={18} /> {T.copy}
          </button>
        )}
      </div>
      {upcoming.length > 0 && (
        <Kv k={T.tasksOf}>
          {upcoming.map((e) => (
            <button type="button" key={e.id} className="link-line" onClick={() => open({ type: 'event', id: e.id })}>
              <span className="tnum">{hm(e.s)}</span> {e.title}
              <span className="faint small"> {fmtDay(e.s, lang)}</span>
            </button>
          ))}
        </Kv>
      )}
    </Sheet>
  );
}

function VenueSheet({ id }: { id: string }) {
  const { venue, evs, now, T, lang, open } = useApp();
  const v = venue(id);
  if (!v) return null;
  const next = evs.filter((e) => e.venueId === id && e.e > now).slice(0, 4);
  return (
    <Sheet label={v.name}>
      <div className="sheet-head"><h2>{v.name}</h2></div>
      <Kv k={T.place}>{v.address || <span className="faint">{T.tbd}</span>}</Kv>
      {next.length > 0 && (
        <Kv k={T.nextHere}>
          {next.map((e) => (
            <button type="button" key={e.id} className="link-line" onClick={() => open({ type: 'event', id: e.id })}>
              <span className="tnum">{hm(e.s)}</span> {e.title} <span className="faint small">{fmtDay(e.s, lang)}</span>
            </button>
          ))}
        </Kv>
      )}
      {!v.noMap && (
        <div className="actions">
          <a className="btn btn-primary" href={yandexHref(v)} target="_blank" rel="noreferrer"><Ico as={Navigation} size={18} /> {T.yandex}</a>
          <a className="btn" href={googleHref(v)} target="_blank" rel="noreferrer">{T.google}</a>
        </div>
      )}
    </Sheet>
  );
}

function MenuSheet() {
  const app = useApp();
  const { me, person, T, lang, setLang, theme, setTheme, staff, go, logout, close, data } = app;
  const p = me ? person(me) : null;
  return (
    <Sheet label={T.menu}>
      {p && (
        <div className="person-head">
          <Avatar id={p.id} name={p.name} size={72} />
          <h2>{p.name}</h2>
        </div>
      )}
      <div className="menu-list">
        <div className="menu-row">
          <span className="menu-row-label"><Ico as={Languages} size={18} /> {T.language}</span>
          <span className="seg">
            <button type="button" className={lang === 'uz' ? 'is-on' : ''} onClick={() => setLang('uz')}>Ўз</button>
            <button type="button" className={lang === 'ru' ? 'is-on' : ''} onClick={() => setLang('ru')}>Ру</button>
          </span>
        </div>
        <button type="button" className="menu-row" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
          <span className="menu-row-label"><Ico as={theme === 'dark' ? Sun : Moon} size={18} /> {theme === 'dark' ? T.themeLight : T.themeDark}</span>
        </button>
        {staff && (
          <button type="button" className="menu-row" onClick={() => { close(); go('shtab'); }}>
            <span className="menu-row-label"><Ico as={RadioTower} size={18} /> {T.tabShtab}</span>
          </button>
        )}
        <button type="button" className="menu-row" onClick={() => app.open({ type: 'changes' })}>
          <span className="menu-row-label"><Ico as={History} size={18} /> {T.changes}</span>
        </button>
        <button type="button" className="menu-row" onClick={logout}>
          <span className="menu-row-label"><Ico as={LogOut} size={18} /> {T.changePerson}</span>
        </button>
      </div>
      {data && <p className="faint small">{T.dataVersion}: {data.program.version}</p>}
    </Sheet>
  );
}

function ChangesSheet() {
  const app = useApp();
  const { changeBatches, evs, T, lang, open, markSeen } = app;
  useEffect(() => markSeen(), []); // eslint-disable-line react-hooks/exhaustive-deps
  const list = [...changeBatches].reverse().flatMap((b) => b.list.map((c) => ({ c, at: b.at })));
  return (
    <Sheet label={T.changes}>
      <div className="sheet-head"><h2>{T.changes}</h2></div>
      {list.length === 0 && <p className="muted">{T.noChanges}</p>}
      {list.map(({ c, at }) => {
        const e = evs.find((x) => x.id === c.id);
        return (
          <Kv key={`${at}-${c.id}`} k={hm(at)}>
            <button type="button" className="link-line" onClick={() => e && open({ type: 'event', id: e.id })}>
              {e ? `${e.start} ${e.title}` : c.id}
            </button>
            <div className="warn small">
              {c.kind === 'added' ? T.added : c.kind === 'removed' ? T.removed : `${T.changed}${c.wasStart && e && c.wasStart !== e.start ? `: ${c.wasStart} → ${e.start}` : ''}`}
            </div>
            {e && <div className="faint small">{fmtDay(e.s, lang)}</div>}
          </Kv>
        );
      })}
    </Sheet>
  );
}

export function Sheets() {
  const { sheet } = useApp();
  if (!sheet) return null;
  switch (sheet.type) {
    case 'event': return <EventSheet id={sheet.id} />;
    case 'person': return <PersonSheet id={sheet.id} />;
    case 'venue': return <VenueSheet id={sheet.id} />;
    case 'menu': return <MenuSheet />;
    case 'changes': return <ChangesSheet />;
  }
}

export { ROLE };

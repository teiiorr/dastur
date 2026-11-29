import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import {
  IconBrandTelegram, IconBroadcast, IconCalendarPlus, IconCopy, IconHistory, IconLanguage, IconLogout, IconMoon,
  IconNavigation, IconPencil, IconPhone, IconPlus, IconShare, IconSun, IconTrash, IconX,
} from '@tabler/icons-react';
import { useApp } from '../state.tsx';
import type { Ev, Kind, Lane, RawEvent } from '../lib/types.ts';
import { fmtDay, guestLabel, KIND, relIn, relLeft } from '../lib/i18n.ts';
import { handover, isDone, isLive, mine, progressOf } from '../lib/engine.ts';
import { abs, dayKey, hm } from '../lib/time.ts';
import { copyText, download, googleHref, shareText, telHref, tgHref, yandexHref } from '../lib/links.ts';
import { buildIcs } from '../lib/ics.ts';
import { Avatar, Bar, Kv, People, rolesOf, timeRange, VenueLine } from './bits.tsx';
import { DoneMark, Ico, IconStar, KindIcon } from './icons.tsx';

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
      <div className="sheet ig-glass" data-strength="strong">
        <button type="button" className="ig-button sheet-close" data-variant="ghost" data-icon="only" data-size="s" onClick={close} aria-label={T.close}>
          <Ico as={IconX} />
        </button>
        {children}
      </div>
    </div>
  );
}

export function eventShareText(e: Ev, app: ReturnType<typeof useApp>): string {
  const v = app.venue(e.venueId);
  const duties = e.duties.map((d) => app.person(d.personId)?.name).filter(Boolean).join(', ');
  return [fmtDay(e.s, app.lang), `${timeRange(e)} ${e.title}`, guestLabel(e.lanes, app.lang, app.guestNames), v ? v.name : '', duties ? `${app.T.masul}: ${duties}` : '']
    .filter(Boolean)
    .join('\n');
}

export function useIcs() {
  const app = useApp();
  return (evs: Ev[], name: string, file: string) => {
    if (app.data) download(file, buildIcs(app.data.program, evs, name), 'text/calendar;charset=utf-8');
  };
}

const shiftTime = (t: string, mins: number) => {
  const [h, m] = t.split(':').map(Number);
  const x = (((h * 60 + m + mins) % 1440) + 1440) % 1440;
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`;
};

function AdminTools({ e }: { e: Ev }) {
  const { T, evs, editOverrides, say, open } = useApp();
  const [follow, setFollow] = useState(false);
  const [busy, setBusy] = useState(false);
  const run = async (fn: Parameters<typeof editOverrides>[0]) => {
    setBusy(true);
    const ok = await editOverrides(fn);
    setBusy(false);
    say(ok ? T.saved : T.saveError);
  };
  const shift = (mins: number) =>
    run((ov) => {
      const lanes: Lane[] = e.lanes.filter((l) => l !== 'staff');
      const targets = follow ? evs.filter((o) => o.date === e.date && o.s >= e.s && (o === e || o.lanes.some((l) => lanes.includes(l)))) : [e];
      for (const t of targets) ov.patch[t.id] = { ...ov.patch[t.id], start: shiftTime(t.start, mins), ...(t.end ? { end: shiftTime(t.end, mins) } : {}) };
      return ov;
    });
  return (
    <div className="ig-card admin-box" data-variant="solid">
      <span className="kv-label">{T.shift}</span>
      <div className="shift-row">
        {[-10, -5, 5, 10, 15, 30].map((m) => (
          <button type="button" key={m} className="ig-button" data-variant="outline" data-size="s" aria-disabled={busy || undefined} onClick={() => !busy && shift(m)}>
            {m > 0 ? `+${m}` : m}
          </button>
        ))}
      </div>
      <label className="check">
        <input type="checkbox" checked={follow} onChange={(ev) => setFollow(ev.target.checked)} />
        <span>{T.andFollowing}</span>
      </label>
      <div className="actions">
        <button type="button" className="ig-button" data-variant="outline" onClick={() => open({ type: 'edit', id: e.id })}><Ico as={IconPencil} /> {T.edit}</button>
        <button type="button" className="ig-button" data-variant="outline" aria-disabled={busy || undefined} onClick={() => !busy && run((ov) => { ov.patch[e.id] = { ...ov.patch[e.id], cancelled: !e.cancelled }; return ov; })}>
          {e.cancelled ? T.restoreEvent : T.cancelEvent}
        </button>
      </div>
    </div>
  );
}

function EventSheet({ id }: { id: string }) {
  const app = useApp();
  const { evs, now, lang, T, person, open, me, admin } = app;
  const ics = useIcs();
  const e = evs.find((x) => x.id === id);
  if (!e) return null;
  const live = isLive(e, now);
  const done = isDone(e, now);
  const { prev, next } = handover(evs, e);
  const ch = app.changed.get(e.id);
  const v = app.venue(e.venueId);
  return (
    <Sheet label={e.title}>
      <span className="sheet-kind"><KindIcon kind={e.kind} size={20} /> {KIND[lang][e.kind]}</span>
      <h2 className="sheet-title">
        {e.critical && <IconStar size={20} stroke={1.75} className="ev-star" aria-hidden />} {e.title}
      </h2>
      <Kv k={T.time}>
        <span className="big num">{timeRange(e)}</span>
        <span className="muted">{fmtDay(e.s, lang)}</span>
        {e.cancelled ? (
          <span className="danger">{T.cancelled}</span>
        ) : done ? (
          <span className="success row-inline"><DoneMark size={18} /> {T.done}</span>
        ) : (
          <span className={live ? 'tint' : 'muted'}>{live ? `${T.now}: ${relLeft(e.e - now, lang)}` : relIn(e.s - now, lang)}</span>
        )}
        {live && <Bar value={progressOf(e, now)} />}
        {ch && <span className="warning">{T.changed}{ch.wasStart && ch.wasStart !== e.start ? `: ${ch.wasStart} → ${e.start}` : ''}</span>}
      </Kv>
      <Kv k={T.guest}>{guestLabel(e.lanes, lang, app.guestNames)}</Kv>
      {v && (
        <Kv k={T.place}>
          <span>{v.name}{e.venueGuessed ? `, ${T.approx}` : ''}</span>
          {!v.noMap && (
            <div className="actions">
              <a className="ig-button" data-variant="primary" href={yandexHref(v)} target="_blank" rel="noreferrer"><Ico as={IconNavigation} /> {T.yandex}</a>
              <a className="ig-button" data-variant="outline" href={googleHref(v)} target="_blank" rel="noreferrer">{T.google}</a>
            </div>
          )}
        </Kv>
      )}
      {e.duties.length > 0 && <Kv k={T.masul}><People ids={e.duties.map((d) => d.personId)} roles={rolesOf(e)} size={40} /></Kv>}
      {e.with?.length ? (
        <Kv k={T.withLabel}>
          {e.with.map((w) => person(w)).filter(Boolean).map((p) => (
            <span key={p!.id}>{p!.name}{p!.title && <span className="faint small">, {p!.title}</span>}</span>
          ))}
        </Kv>
      ) : null}
      {prev && (
        <Kv k={T.from}>
          <button type="button" className="link-line" onClick={() => open({ type: 'event', id: prev.id })}>{prev.start} {prev.title}</button>
          <People ids={prev.duties.map((d) => d.personId)} exclude={me} size={32} />
        </Kv>
      )}
      {next && (
        <Kv k={T.to}>
          <button type="button" className="link-line" onClick={() => open({ type: 'event', id: next.id })}>{next.start} {next.title}</button>
          <People ids={next.duties.map((d) => d.personId)} exclude={me} size={32} />
        </Kv>
      )}
      {e.note && <Kv k={T.note}>{e.note}</Kv>}
      {e.text !== e.title && <Kv k={T.text}><span className="muted">{e.text}</span></Kv>}
      {admin && <AdminTools e={e} />}
      <div className="actions sheet-actions">
        <button type="button" className="ig-button" data-variant="outline" onClick={async () => { if ((await shareText(eventShareText(e, app))) === 'copied') app.say(T.copied); }}>
          <Ico as={IconShare} /> {T.share}
        </button>
        <button type="button" className="ig-button" data-variant="outline" onClick={() => ics([e], e.title, `tashrif-${e.id}.ics`)}>
          <Ico as={IconCalendarPlus} /> {T.addCalendar}
        </button>
      </div>
    </Sheet>
  );
}

const KINDS = Object.keys(KIND.uz) as Kind[];
const LANES: Record<string, Lane[]> = { rob: ['rob'], walter: ['walter'], both: ['rob', 'walter'], pietro: ['pietro'], staff: ['staff'] };

/** Админ: изменить пункт или добавить новый. */
function EditSheet({ id }: { id: string | null }) {
  const { evs, data, T, lang, editOverrides, say, close, guestNames, now } = useApp();
  const program = data!.program;
  const src = id ? evs.find((x) => x.id === id) ?? null : null;
  const today = program.days.find((d) => d.date === dayKey(now))?.date ?? program.days[0].date;
  const [f, setF] = useState(() => ({
    date: src?.date ?? today,
    start: src?.start ?? '12:00',
    end: src?.end ?? '',
    title: src?.title ?? '',
    lanes: src ? (src.lanes.includes('rob') && src.lanes.includes('walter') ? 'both' : src.lanes[0]) : 'both',
    kind: (src?.kind ?? 'meeting') as Kind,
    venueId: src?.venueId ?? '',
    duties: src?.duties.map((d) => d.personId) ?? [],
    note: src?.note ?? '',
    critical: !!src?.critical,
  }));
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  const added = !!src && src.id.startsWith('X-');

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!f.title.trim() || !/^\d{1,2}:\d{2}$/.test(f.start)) return;
    setBusy(true);
    const fields: Partial<RawEvent> = {
      date: f.date, start: f.start, end: f.end || undefined, title: f.title.trim(), lanes: LANES[f.lanes], kind: f.kind,
      venueId: f.venueId || undefined, venueGuessed: false, duties: f.duties.map((personId) => ({ personId })),
      note: f.note.trim() || undefined, critical: f.critical || undefined,
    };
    const ok = await editOverrides((ov) => {
      if (src && !added) ov.patch[src.id] = { ...ov.patch[src.id], ...fields };
      else if (src) ov.added = ov.added.map((a) => (a.id === src.id ? ({ ...a, ...fields } as RawEvent) : a));
      else ov.added.push({ id: `X-${Date.now().toString(36)}`, text: f.title.trim(), ...fields } as RawEvent);
      return ov;
    });
    setBusy(false);
    say(ok ? T.saved : T.saveError);
    if (ok) close();
  };

  const remove = async () => {
    if (!src) return;
    setBusy(true);
    const ok = await editOverrides((ov) => {
      ov.added = ov.added.filter((a) => a.id !== src.id);
      delete ov.patch[src.id];
      return ov;
    });
    setBusy(false);
    say(ok ? T.saved : T.saveError);
    if (ok) close();
  };

  return (
    <Sheet label={src ? T.edit : T.newEvent}>
      <h2 className="sheet-title">{src ? T.edit : T.newEvent}</h2>
      <form className="form" onSubmit={submit}>
        <div className="ig-field"><label htmlFor="f-title">{T.fTitle}</label>
          <input id="f-title" className="ig-input" value={f.title} onChange={(e) => set('title', e.target.value)} required />
        </div>
        <div className="ig-field"><label htmlFor="f-date">{T.fDate}</label>
          <select id="f-date" className="ig-input" value={f.date} onChange={(e) => set('date', e.target.value)}>
            {program.days.map((d) => <option key={d.date} value={d.date}>{fmtDay(abs(d.date, '12:00'), lang)}</option>)}
          </select>
        </div>
        <div className="field-row">
          <div className="ig-field"><label htmlFor="f-start">{T.fStart}</label>
            <input id="f-start" className="ig-input" type="time" value={f.start} onChange={(e) => set('start', e.target.value)} required />
          </div>
          <div className="ig-field"><label htmlFor="f-end">{T.fEnd}</label>
            <input id="f-end" className="ig-input" type="time" value={f.end} onChange={(e) => set('end', e.target.value)} />
          </div>
        </div>
        <div className="ig-field"><label htmlFor="f-guest">{T.guest}</label>
          <select id="f-guest" className="ig-input" value={f.lanes} onChange={(e) => set('lanes', e.target.value)}>
            <option value="rob">{guestNames.rob}</option>
            <option value="walter">{guestNames.walter}</option>
            <option value="both">{guestNames.rob}, {guestNames.walter}</option>
            <option value="pietro">{guestNames.pietro}</option>
            <option value="staff">{T.tabShtab}</option>
          </select>
        </div>
        <div className="ig-field"><label htmlFor="f-kind">{T.fKind}</label>
          <select id="f-kind" className="ig-input" value={f.kind} onChange={(e) => set('kind', e.target.value as Kind)}>
            {KINDS.map((k) => <option key={k} value={k}>{KIND[lang][k]}</option>)}
          </select>
        </div>
        <div className="ig-field"><label htmlFor="f-venue">{T.place}</label>
          <select id="f-venue" className="ig-input" value={f.venueId} onChange={(e) => set('venueId', e.target.value)}>
            <option value="">{T.none}</option>
            {program.venues.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
        </div>
        <div className="ig-field"><span className="kv-label">{T.masul}</span>
          <div className="people-pick">
            {program.people.map((p) => (
              <label key={p.id} className="check">
                <input type="checkbox" checked={f.duties.includes(p.id)} onChange={(e) => set('duties', e.target.checked ? [...f.duties, p.id] : f.duties.filter((x) => x !== p.id))} />
                <span>{p.name}</span>
              </label>
            ))}
          </div>
        </div>
        <div className="ig-field"><label htmlFor="f-note">{T.fNote}</label>
          <textarea id="f-note" className="ig-input" value={f.note} onChange={(e) => set('note', e.target.value)} />
        </div>
        <label className="check"><input type="checkbox" checked={f.critical} onChange={(e) => set('critical', e.target.checked)} /><span>{T.fCritical}</span></label>
        <div className="actions">
          <button type="submit" className="ig-button" data-variant="primary" data-size="l" aria-disabled={busy || undefined}>{busy ? T.saving : T.save}</button>
          {added && <button type="button" className="ig-button" data-variant="danger" onClick={remove}><Ico as={IconTrash} /> {T.deleteEvent}</button>}
        </div>
      </form>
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
        <Avatar id={p.id} name={p.name} size={72} busy={upcoming.some((e) => isLive(e, now))} />
        <div>
          <h2 className="sheet-title">{p.name}</h2>
          {p.title && <p className="muted small">{p.title}</p>}
        </div>
      </div>
      <div className="actions">
        {c.phone ? (
          <a className="ig-button" data-variant="primary" data-size="l" href={telHref(c.phone)}><Ico as={IconPhone} /> {T.call}</a>
        ) : (
          <span className="muted">{T.phoneTbd}</span>
        )}
        {tg && <a className="ig-button" data-variant="outline" href={tg} target="_blank" rel="noreferrer"><Ico as={IconBrandTelegram} /> {T.telegram}</a>}
        {c.phone && <button type="button" className="ig-button" data-variant="outline" onClick={async () => (await copyText(c.phone!)) && app.say(T.copied)}><Ico as={IconCopy} /> {T.copy}</button>}
      </div>
      {upcoming.length > 0 && (
        <Kv k={T.tasksOf}>
          <ul className="ig-rows compact">
            {upcoming.map((e) => (
              <li key={e.id} role="button" tabIndex={0} onClick={() => open({ type: 'event', id: e.id })}>
                <KindIcon kind={e.kind} size={20} />
                <span className="grow"><b className="num">{hm(e.s)}</b> {e.title}<br /><span className="ig-meta">{fmtDay(e.s, lang)}</span></span>
              </li>
            ))}
          </ul>
        </Kv>
      )}
    </Sheet>
  );
}

function VenueSheet({ id }: { id: string }) {
  const { venue, evs, now, T, lang, open } = useApp();
  const v = venue(id);
  if (!v) return null;
  const next = evs.filter((e) => e.venueId === id && e.e > now).slice(0, 6);
  return (
    <Sheet label={v.name}>
      <h2 className="sheet-title">{v.name}</h2>
      <Kv k={T.place}>{v.address || <span className="muted">{T.tbd}</span>}</Kv>
      {!v.noMap && (
        <div className="actions">
          <a className="ig-button" data-variant="primary" data-size="l" href={yandexHref(v)} target="_blank" rel="noreferrer"><Ico as={IconNavigation} /> {T.yandex}</a>
          <a className="ig-button" data-variant="outline" data-size="l" href={googleHref(v)} target="_blank" rel="noreferrer">{T.google}</a>
        </div>
      )}
      {next.length > 0 && (
        <Kv k={T.nextHere}>
          <ul className="ig-rows compact">
            {next.map((e) => (
              <li key={e.id} role="button" tabIndex={0} onClick={() => open({ type: 'event', id: e.id })}>
                <KindIcon kind={e.kind} size={20} />
                <span className="grow"><b className="num">{hm(e.s)}</b> {e.title}<br /><span className="ig-meta">{fmtDay(e.s, lang)}</span></span>
              </li>
            ))}
          </ul>
        </Kv>
      )}
    </Sheet>
  );
}

function MenuSheet() {
  const app = useApp();
  const { me, person, T, lang, setLang, theme, setTheme, staff, admin, go, logout, close, data } = app;
  const p = me ? person(me) : null;
  return (
    <Sheet label={T.menu}>
      <div className="person-head">
        {p && <Avatar id={p.id} name={p.name} size={56} me />}
        <h2 className="sheet-title">{p ? p.name : admin ? T.adminMode : T.staffMode}</h2>
      </div>
      <ul className="ig-rows menu">
        <li>
          <Ico as={IconLanguage} /> <span className="grow">{T.language}</span>
          <span className="ig-segmented">
            <button type="button" aria-pressed={lang === 'uz'} onClick={() => setLang('uz')}>Ўзбекча</button>
            <button type="button" aria-pressed={lang === 'ru'} onClick={() => setLang('ru')}>Русский</button>
          </span>
        </li>
        <li role="button" tabIndex={0} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
          <Ico as={theme === 'dark' ? IconSun : IconMoon} /> <span className="grow">{theme === 'dark' ? T.themeLight : T.themeDark}</span>
        </li>
        {staff && <li role="button" tabIndex={0} onClick={() => { close(); go('shtab'); }}><Ico as={IconBroadcast} /> <span className="grow">{T.tabShtab}</span></li>}
        {admin && <li role="button" tabIndex={0} onClick={() => app.open({ type: 'edit', id: null })}><Ico as={IconPlus} /> <span className="grow">{T.addEvent}</span></li>}
        <li role="button" tabIndex={0} onClick={() => app.open({ type: 'changes' })}><Ico as={IconHistory} /> <span className="grow">{T.changes}</span></li>
        <li role="button" tabIndex={0} onClick={logout}><Ico as={IconLogout} /> <span className="grow">{T.changePerson}</span></li>
      </ul>
      {data && <p className="faint small">{T.dataVersion}: {data.program.version}</p>}
    </Sheet>
  );
}

function ChangesSheet() {
  const { changeBatches, evs, T, lang, open, markSeen } = useApp();
  useEffect(() => markSeen(), []); // eslint-disable-line react-hooks/exhaustive-deps
  const list = [...changeBatches].reverse().flatMap((b) => b.list.map((c) => ({ c, at: b.at })));
  return (
    <Sheet label={T.changes}>
      <h2 className="sheet-title">{T.changes}</h2>
      {list.length === 0 && <p className="muted">{T.noChanges}</p>}
      <ul className="ig-rows compact">
        {list.map(({ c, at }) => {
          const e = evs.find((x) => x.id === c.id);
          return (
            <li key={`${at}-${c.id}`} role="button" tabIndex={0} onClick={() => e && open({ type: 'event', id: e.id })}>
              {e && <KindIcon kind={e.kind} size={20} />}
              <span className="grow">
                {e ? `${e.start} ${e.title}` : c.id}
                <br />
                <span className="warning small">{c.kind === 'added' ? T.added : c.kind === 'removed' ? T.removed : `${T.changed}${c.wasStart && e && c.wasStart !== e.start ? `: ${c.wasStart} → ${e.start}` : ''}`}</span>
                {e && <span className="ig-meta">, {fmtDay(e.s, lang)}, {hm(at)}</span>}
              </span>
            </li>
          );
        })}
      </ul>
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
    case 'edit': return <EditSheet key={sheet.id ?? 'new'} id={sheet.id} />;
    case 'menu': return <MenuSheet />;
    case 'changes': return <ChangesSheet />;
  }
}

import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { CalendarPlus, Copy, History, Languages, LogOut, Moon, Navigation, Pencil, Phone, Plus, RadioTower, Send, Share2, Sun, Trash2, X } from 'lucide-react';
import { useApp } from '../state.tsx';
import type { Ev, Kind, Lane, RawEvent } from '../lib/types.ts';
import { fmtDay, guestLabel, KIND, relIn, relLeft } from '../lib/i18n.ts';
import { handover, isDone, isLive, mine, progressOf } from '../lib/engine.ts';
import { abs, hm, MIN } from '../lib/time.ts';
import { copyText, download, googleHref, shareText, telHref, tgHref, yandexHref } from '../lib/links.ts';
import { buildIcs } from '../lib/ics.ts';
import { Avatar, Bar, Chip, GuestChip, Kv, People, rolesOf, timeRange, VenueLine } from './bits.tsx';
import { DoneMark, Ico, KindTile, Star } from './icons.tsx';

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
        <div className="sheet-grip" aria-hidden />
        <button type="button" className="sheet-close" onClick={close} aria-label={T.close}>
          <Ico as={X} size={22} />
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

const shiftTime = (hmStr: string, mins: number) => {
  const [h, m] = hmStr.split(':').map(Number);
  const t = (((h * 60 + m + mins) % 1440) + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};

function AdminTools({ e }: { e: Ev }) {
  const app = useApp();
  const { T, evs, editOverrides, say, open } = app;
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
      const targets = follow
        ? evs.filter((o) => o.date === e.date && o.s >= e.s && (o === e || o.lanes.some((l) => lanes.includes(l))))
        : [e];
      for (const t of targets) {
        ov.patch[t.id] = { ...ov.patch[t.id], start: shiftTime(t.start, mins), ...(t.end ? { end: shiftTime(t.end, mins) } : {}) };
      }
      return ov;
    });
  return (
    <div className="admin-box">
      <div className="label">{T.shift}</div>
      <div className="shift-row">
        {[-10, -5, 5, 10, 15, 30].map((m) => (
          <button type="button" key={m} className="btn btn-small" disabled={busy} onClick={() => shift(m)}>
            {m > 0 ? `+${m}` : m}
          </button>
        ))}
      </div>
      <label className="check">
        <input type="checkbox" checked={follow} onChange={(ev) => setFollow(ev.target.checked)} />
        <span>{T.andFollowing}</span>
      </label>
      <div className="actions">
        <button type="button" className="btn" onClick={() => open({ type: 'edit', id: e.id })}><Ico as={Pencil} size={18} /> {T.edit}</button>
        <button type="button" className="btn" disabled={busy} onClick={() => run((ov) => { ov.patch[e.id] = { ...ov.patch[e.id], cancelled: !e.cancelled }; return ov; })}>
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
      <div className="sheet-head">
        <KindTile kind={e.kind} size={56} />
        <div>
          <div className="label">{KIND[lang][e.kind]}</div>
          <h2 className="sheet-title">{e.critical && <Star size={20} strokeWidth={2} className="gold" aria-hidden />} {e.title}</h2>
        </div>
      </div>
      <div className="erow-meta">
        <GuestChip lanes={e.lanes} />
        {live && <Chip kind="now">{T.now}</Chip>}
        {done && <Chip kind="done"><DoneMark size={13} /> {T.done}</Chip>}
        {e.cancelled && <Chip kind="cancel">{T.cancelled}</Chip>}
        {ch && <Chip kind="changed">{T.changed}{ch.wasStart && ch.wasStart !== e.start ? ` ${ch.wasStart}→${e.start}` : ''}</Chip>}
      </div>
      <Kv k={T.time}>
        <span className="big tnum">{timeRange(e)}</span>
        <span className="muted">{fmtDay(e.s, lang)}</span>
        {!done && !e.cancelled && <span className={live ? 'ok' : 'warn'}>{live ? relLeft(e.e - now, lang) : relIn(e.s - now, lang)}</span>}
        {live && <Bar value={progressOf(e, now)} />}
      </Kv>
      <Kv k={T.guest}>{guestLabel(e.lanes, lang, app.guestNames)}</Kv>
      {v && (
        <Kv k={T.place}>
          <VenueLine e={e} />
          {!v.noMap && (
            <div className="actions">
              <a className="btn btn-primary" href={yandexHref(v)} target="_blank" rel="noreferrer"><Ico as={Navigation} size={18} /> {T.yandex}</a>
              <a className="btn" href={googleHref(v)} target="_blank" rel="noreferrer">{T.google}</a>
            </div>
          )}
        </Kv>
      )}
      {e.duties.length > 0 && <Kv k={T.masul}><People ids={e.duties.map((d) => d.personId)} roles={rolesOf(e)} size={44} /></Kv>}
      {e.with?.length ? (
        <Kv k={T.withLabel}>
          {e.with.map((w) => person(w)).filter(Boolean).map((p) => (
            <div key={p!.id}>{p!.name}{p!.title && <div className="muted small">{p!.title}</div>}</div>
          ))}
        </Kv>
      ) : null}
      {prev && (
        <Kv k={T.from}>
          <button type="button" className="link-line" onClick={() => open({ type: 'event', id: prev.id })}><span className="tnum">{prev.start}</span> {prev.title}</button>
          <People ids={prev.duties.map((d) => d.personId)} exclude={me} size={34} />
        </Kv>
      )}
      {next && (
        <Kv k={T.to}>
          <button type="button" className="link-line" onClick={() => open({ type: 'event', id: next.id })}><span className="tnum">{next.start}</span> {next.title}</button>
          <People ids={next.duties.map((d) => d.personId)} exclude={me} size={34} />
        </Kv>
      )}
      {e.note && <Kv k={T.note}>{e.note}</Kv>}
      {e.text !== e.title && <Kv k={T.text}><span className="muted">{e.text}</span></Kv>}
      {admin && <AdminTools e={e} />}
      <div className="actions">
        <button type="button" className="btn" onClick={async () => { if ((await shareText(eventShareText(e, app))) === 'copied') app.say(T.copied); }}>
          <Ico as={Share2} size={18} /> {T.share}
        </button>
        <button type="button" className="btn" onClick={() => ics([e], e.title, `tashrif-${e.id}.ics`)}>
          <Ico as={CalendarPlus} size={18} /> {T.addCalendar}
        </button>
      </div>
    </Sheet>
  );
}

const KINDS = Object.keys(KIND.uz) as Kind[];
const LANE_OPTIONS: [string, Lane[]][] = [['rob', ['rob']], ['walter', ['walter']], ['both', ['rob', 'walter']], ['pietro', ['pietro']], ['staff', ['staff']]];

/** Админ: изменить пункт или добавить новый. */
function EditSheet({ id }: { id: string | null }) {
  const app = useApp();
  const { evs, data, T, lang, editOverrides, say, close, guestNames, now } = app;
  const program = data!.program;
  const src = id ? evs.find((x) => x.id === id) : null;
  const isAdded = !!id && !program.events.some((x) => x.id === id && !id.startsWith('X-')) && id.startsWith('X-');
  const today = program.days.find((d) => d.date === new Date(now + 5 * 3600_000).toISOString().slice(0, 10))?.date ?? program.days[0].date;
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

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!f.title.trim() || !/^\d{1,2}:\d{2}$/.test(f.start)) return;
    setBusy(true);
    const lanes = LANE_OPTIONS.find(([k]) => k === f.lanes)![1];
    const fields: Partial<RawEvent> = {
      date: f.date,
      start: f.start,
      end: f.end || undefined,
      title: f.title.trim(),
      lanes,
      kind: f.kind,
      venueId: f.venueId || undefined,
      venueGuessed: false,
      duties: f.duties.map((personId) => ({ personId })),
      note: f.note.trim() || undefined,
      critical: f.critical || undefined,
    };
    const ok = await editOverrides((ov) => {
      if (src && !src.id.startsWith('X-')) {
        ov.patch[src.id] = { ...ov.patch[src.id], ...fields };
      } else if (src) {
        ov.added = ov.added.map((a) => (a.id === src.id ? { ...a, ...fields } as RawEvent : a));
      } else {
        ov.added.push({ id: `X-${Date.now().toString(36)}`, text: f.title.trim(), ...fields } as RawEvent);
      }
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
        <label className="field"><span className="label">{T.fTitle}</span>
          <input className="input" value={f.title} onChange={(e) => set('title', e.target.value)} required />
        </label>
        <div className="field-row">
          <label className="field"><span className="label">{T.fDate}</span>
            <select className="input" value={f.date} onChange={(e) => set('date', e.target.value)}>
              {program.days.map((d) => <option key={d.date} value={d.date}>{fmtDay(abs(d.date, '12:00'), lang)}</option>)}
            </select>
          </label>
        </div>
        <div className="field-row">
          <label className="field"><span className="label">{T.fStart}</span>
            <input className="input" type="time" value={f.start} onChange={(e) => set('start', e.target.value)} required />
          </label>
          <label className="field"><span className="label">{T.fEnd}</span>
            <input className="input" type="time" value={f.end} onChange={(e) => set('end', e.target.value)} />
          </label>
        </div>
        <label className="field"><span className="label">{T.guest}</span>
          <select className="input" value={f.lanes} onChange={(e) => set('lanes', e.target.value)}>
            <option value="rob">{guestNames.rob}</option>
            <option value="walter">{guestNames.walter}</option>
            <option value="both">{guestNames.rob}, {guestNames.walter}</option>
            <option value="pietro">{guestNames.pietro}</option>
            <option value="staff">{T.tabShtab}</option>
          </select>
        </label>
        <label className="field"><span className="label">{T.fKind}</span>
          <select className="input" value={f.kind} onChange={(e) => set('kind', e.target.value as Kind)}>
            {KINDS.map((k) => <option key={k} value={k}>{KIND[lang][k]}</option>)}
          </select>
        </label>
        <label className="field"><span className="label">{T.place}</span>
          <select className="input" value={f.venueId} onChange={(e) => set('venueId', e.target.value)}>
            <option value="">{T.none}</option>
            {program.venues.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
        </label>
        <div className="field"><span className="label">{T.masul}</span>
          <div className="people-pick">
            {program.people.map((p) => (
              <label key={p.id} className="check">
                <input type="checkbox" checked={f.duties.includes(p.id)} onChange={(e) => set('duties', e.target.checked ? [...f.duties, p.id] : f.duties.filter((x) => x !== p.id))} />
                <span>{p.name}</span>
              </label>
            ))}
          </div>
        </div>
        <label className="field"><span className="label">{T.fNote}</span>
          <textarea className="input" rows={2} value={f.note} onChange={(e) => set('note', e.target.value)} />
        </label>
        <label className="check"><input type="checkbox" checked={f.critical} onChange={(e) => set('critical', e.target.checked)} /><span>{T.fCritical}</span></label>
        <div className="actions">
          <button type="submit" className="btn btn-primary btn-wide" disabled={busy}>{busy ? T.saving : T.save}</button>
          {src?.id.startsWith('X-') && <button type="button" className="btn btn-danger" disabled={busy} onClick={remove}><Ico as={Trash2} size={18} /> {T.deleteEvent}</button>}
        </div>
      </form>
      {isAdded && null}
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
        <Avatar id={p.id} name={p.name} size={88} on={upcoming.some((e) => isLive(e, now))} />
        <div>
          <h2 className="sheet-title">{p.name}</h2>
          {p.title && <div className="muted small">{p.title}</div>}
        </div>
      </div>
      <div className="actions">
        {c.phone ? (
          <a className="btn btn-call btn-wide" href={telHref(c.phone)}><Ico as={Phone} size={20} /> {T.call}</a>
        ) : (
          <span className="muted">{T.phoneTbd}</span>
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
            <button type="button" key={e.id} className="task-line" onClick={() => open({ type: 'event', id: e.id })}>
              <KindTile kind={e.kind} size={34} />
              <span>
                <span className="tnum">{hm(e.s)}</span> {e.title}
                <span className="faint small"> {fmtDay(e.s, lang)}</span>
              </span>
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
  const next = evs.filter((e) => e.venueId === id && e.e > now).slice(0, 5);
  return (
    <Sheet label={v.name}>
      <h2 className="sheet-title">{v.name}</h2>
      <Kv k={T.place}>{v.address || <span className="muted">{T.tbd}</span>}</Kv>
      {!v.noMap && (
        <div className="actions">
          <a className="btn btn-primary btn-wide" href={yandexHref(v)} target="_blank" rel="noreferrer"><Ico as={Navigation} size={18} /> {T.yandex}</a>
          <a className="btn btn-wide" href={googleHref(v)} target="_blank" rel="noreferrer">{T.google}</a>
        </div>
      )}
      {next.length > 0 && (
        <Kv k={T.nextHere}>
          {next.map((e) => (
            <button type="button" key={e.id} className="task-line" onClick={() => open({ type: 'event', id: e.id })}>
              <KindTile kind={e.kind} size={34} />
              <span><span className="tnum">{hm(e.s)}</span> {e.title} <span className="faint small">{fmtDay(e.s, lang)}</span></span>
            </button>
          ))}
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
        {p ? <Avatar id={p.id} name={p.name} size={64} /> : <span className="admin-dot admin-dot-big">A</span>}
        <h2 className="sheet-title">{p ? p.name : admin ? T.adminMode : T.staffMode}</h2>
      </div>
      <div className="menu-list">
        <div className="menu-row">
          <span className="menu-row-label"><Ico as={Languages} size={20} /> {T.language}</span>
          <span className="seg">
            <button type="button" className={lang === 'uz' ? 'is-on' : ''} onClick={() => setLang('uz')}>Ўзбекча</button>
            <button type="button" className={lang === 'ru' ? 'is-on' : ''} onClick={() => setLang('ru')}>Русский</button>
          </span>
        </div>
        <button type="button" className="menu-row" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
          <span className="menu-row-label"><Ico as={theme === 'dark' ? Sun : Moon} size={20} /> {theme === 'dark' ? T.themeLight : T.themeDark}</span>
        </button>
        {staff && (
          <button type="button" className="menu-row" onClick={() => { close(); go('shtab'); }}>
            <span className="menu-row-label"><Ico as={RadioTower} size={20} /> {T.tabShtab}</span>
          </button>
        )}
        {admin && (
          <button type="button" className="menu-row" onClick={() => app.open({ type: 'edit', id: null })}>
            <span className="menu-row-label"><Ico as={Plus} size={20} /> {T.addEvent}</span>
          </button>
        )}
        <button type="button" className="menu-row" onClick={() => app.open({ type: 'changes' })}>
          <span className="menu-row-label"><Ico as={History} size={20} /> {T.changes}</span>
        </button>
        <button type="button" className="menu-row" onClick={logout}>
          <span className="menu-row-label"><Ico as={LogOut} size={20} /> {T.changePerson}</span>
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
      <h2 className="sheet-title">{T.changes}</h2>
      {list.length === 0 && <p className="muted">{T.noChanges}</p>}
      {list.map(({ c, at }) => {
        const e = evs.find((x) => x.id === c.id);
        return (
          <button type="button" key={`${at}-${c.id}`} className="task-line" onClick={() => e && open({ type: 'event', id: e.id })}>
            {e ? <KindTile kind={e.kind} size={34} /> : null}
            <span>
              {e ? `${e.start} ${e.title}` : c.id}
              <span className="warn small"> {c.kind === 'added' ? T.added : c.kind === 'removed' ? T.removed : `${T.changed}${c.wasStart && e && c.wasStart !== e.start ? `: ${c.wasStart} → ${e.start}` : ''}`}</span>
              {e && <span className="faint small"> {fmtDay(e.s, lang)}, {hm(at)}</span>}
            </span>
          </button>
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
    case 'edit': return <EditSheet key={sheet.id ?? 'new'} id={sheet.id} />;
    case 'menu': return <MenuSheet />;
    case 'changes': return <ChangesSheet />;
  }
}

export const SHIFT_MIN = MIN;

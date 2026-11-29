import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { ContactEntry, Ev, Guest, GuestId, Overrides, Person, Vault, VaultPayload, Venue } from './lib/types.ts';
import { applyOverrides, buildEvents, diff, snapshot, type Change, type Snapshot } from './lib/engine.ts';
import { canonical } from './lib/codes.ts';
import { ADMIN_SALT, adminToken, b64d, b64e, openJson, personSalt, sealJson, STAFF_SALT, unwrapMaster } from './lib/vault.ts';
import { loadSessionAsync, loadSessionSync, prefs, saveSession, type Session } from './lib/persist.ts';
import { STRINGS, type Lang } from './lib/i18n.ts';
import { DAY, parseLocal } from './lib/time.ts';
import { ADMIN_ID, OVERRIDES_URL } from './config.ts';

export type Tab = 'now' | 'mine' | 'program' | 'contacts' | 'info' | 'shtab';
const TABS: Tab[] = ['now', 'mine', 'program', 'contacts', 'info', 'shtab'];

export type SheetState =
  | { type: 'event'; id: string }
  | { type: 'person'; id: string }
  | { type: 'venue'; id: string }
  | { type: 'edit'; id: string | null }
  | { type: 'menu' }
  | { type: 'changes' };

export interface ChangeBatch { at: number; list: Change[] }

const simParam = new URLSearchParams(location.search).get('now');
const simBase = simParam ? parseLocal(simParam) : null;
const simOffset = simBase != null ? simBase - Date.now() : 0;

/** Без вкладки в адресе человек сразу попадает в «Менинг вазифаларим» (auto). */
function routeFromHash(): { tab: Tab; user?: string; secret?: string; auto?: boolean } {
  const h = location.hash.replace(/^#\/?/, '');
  const [a, b] = h.split('/');
  if (a === 'u' && b) return { tab: 'mine', user: decodeURIComponent(b) };
  if (a === 'shtab' && b) return { tab: 'shtab', secret: decodeURIComponent(b) };
  if (a === 'me') return { tab: 'mine' };
  if (a !== 'now' && (TABS as string[]).includes(a)) return { tab: a as Tab };
  return { tab: loadSessionSync()?.me ? 'mine' : 'program', auto: true };
}

const defaultLang = (): Lang => (navigator.language?.toLowerCase().startsWith('ru') ? 'ru' : 'uz');

/** undefined — сеть недоступна, null — правок ещё нет. */
async function fetchOverrides(raw: Uint8Array, fresh = false): Promise<{ ov: Overrides; text: string } | null | undefined> {
  try {
    const bucket = fresh ? Date.now() : Math.floor(Date.now() / 20_000);
    const res = await fetch(`${OVERRIDES_URL}?t=${bucket}`, { cache: 'no-store' });
    if (res.status === 404) return null;
    if (!res.ok) return undefined;
    const text = await res.text();
    return { ov: await openJson<Overrides>(raw, JSON.parse(text)), text };
  } catch {
    return undefined;
  }
}

interface AppCtx {
  status: 'loading' | 'locked' | 'ready' | 'error';
  vault: Vault | null;
  data: VaultPayload | null;
  evs: Ev[];
  now: number;
  simulated: boolean;
  offline: boolean;
  me: string | null;
  staff: boolean;
  admin: boolean;
  preselect: string | null;
  unlock(personId: string, code: string): Promise<boolean>;
  logout(): void;
  lang: Lang;
  setLang(l: Lang): void;
  T: (typeof STRINGS)['uz'];
  theme: 'dark' | 'light';
  setTheme(t: 'dark' | 'light'): void;
  tab: Tab;
  go(tab: Tab): void;
  sheet: SheetState | null;
  open(s: SheetState): void;
  close(): void;
  toast: string | null;
  say(msg: string): void;
  changeBatches: ChangeBatch[];
  changed: Map<string, Change>;
  unseen: number;
  markSeen(): void;
  person(id: string): Person | undefined;
  venue(id?: string): Venue | undefined;
  guest(id: GuestId): Guest | undefined;
  contact(id: string): ContactEntry;
  guestNames: Record<GuestId, string>;
  reload(): void;
  overrides: Overrides | null;
  editOverrides(fn: (ov: Overrides) => Overrides): Promise<boolean>;
  photo(id: string): string | undefined;
  uploadPhoto(id: string, img: Blob): Promise<boolean>;
}

const Ctx = createContext<AppCtx | null>(null);

export function useApp(): AppCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('AppProvider missing');
  return v;
}

const EMPTY_OV: Overrides = { rev: 0, at: 0, patch: {}, added: [] };

export function AppProvider({ children }: { children: ReactNode }) {
  const initialRoute = useRef(routeFromHash());
  const [status, setStatus] = useState<AppCtx['status']>('loading');
  const [vault, setVault] = useState<Vault | null>(null);
  const [base, setBase] = useState<VaultPayload | null>(null);
  const [ov, setOv] = useState<Overrides | null>(null);
  const [session, setSession] = useState<Session | null>(() => loadSessionSync());
  const [now, setNow] = useState(() => Date.now() + simOffset);
  const [offline, setOffline] = useState(false);
  const [lang, setLangState] = useState<Lang>(() => prefs.get<Lang>('lang', defaultLang()));
  const [theme, setThemeState] = useState<'dark' | 'light'>(() => prefs.get('theme-ig', 'light'));
  const [tab, setTab] = useState<Tab>(initialRoute.current.tab);
  const [sheet, setSheet] = useState<SheetState | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [changeBatches, setChangeBatches] = useState<ChangeBatch[]>(() => prefs.get<ChangeBatch[]>('changes', []));
  const [seenAt, setSeenAt] = useState<number>(() => prefs.get('changesSeen', 0));
  const [preselect, setPreselect] = useState<string | null>(initialRoute.current.user ?? null);
  const keyRef = useRef<Uint8Array | null>(session ? b64d(session.key) : null);

  useEffect(() => {
    let id = 0;
    const tick = () => {
      setNow(Date.now() + simOffset);
      id = window.setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
    };
    tick();
    const onVis = () => document.visibilityState === 'visible' && setNow(Date.now() + simOffset);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearTimeout(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0a1026' : '#f4f2ed');
  }, [theme]);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const data = useMemo<VaultPayload | null>(
    () => (base ? { program: applyOverrides(base.program, ov), contacts: base.contacts } : null),
    [base, ov],
  );

  // Изменения программы между версиями — для отметок «изменено».
  useEffect(() => {
    if (!data || status !== 'ready') return;
    const prev = prefs.get<{ snap: Snapshot } | null>('snapshot', null);
    if (prev) {
      const d = diff(prev.snap, data.program);
      if (d.length) {
        const at = Date.now();
        const batches = prefs.get<ChangeBatch[]>('changes', []).filter((b) => at - b.at < DAY);
        batches.push({ at, list: d });
        prefs.set('changes', batches);
        setChangeBatches(batches);
      }
    }
    prefs.set('snapshot', { snap: snapshot(data.program) });
  }, [data, status]);

  const openWithKey = useCallback(async (v: Vault, raw: Uint8Array): Promise<boolean> => {
    let payload: VaultPayload;
    try {
      payload = await openJson<VaultPayload>(raw, v.data);
    } catch {
      return false;
    }
    let next: Overrides | null = null;
    const cached = prefs.get<string | null>('ovRaw', null);
    if (cached) next = await openJson<Overrides>(raw, JSON.parse(cached)).catch(() => null);
    const fresh = await fetchOverrides(raw);
    if (fresh) {
      next = fresh.ov;
      prefs.set('ovRaw', fresh.text);
    } else if (fresh === null) next = null;
    setBase(payload);
    setOv(next);
    setStatus('ready');
    return true;
  }, []);

  const fetchVault = useCallback(async (): Promise<Vault | null> => {
    try {
      const res = await fetch('data/vault.json', { cache: 'no-store' });
      if (!res.ok) throw new Error(String(res.status));
      const text = await res.text();
      prefs.set('vault', text);
      setOffline(false);
      return JSON.parse(text) as Vault;
    } catch {
      setOffline(true);
      const cached = prefs.get<string | null>('vault', null);
      return cached ? (JSON.parse(cached) as Vault) : null;
    }
  }, []);

  const lastVaultText = useRef('');

  const load = useCallback(
    async (first: boolean) => {
      const v = await fetchVault();
      if (!v) {
        if (first) setStatus('error');
        return;
      }
      const text = JSON.stringify(v.data);
      if (!first && text === lastVaultText.current) {
        const raw = keyRef.current;
        if (raw) {
          const fresh = await fetchOverrides(raw);
          if (fresh) {
            prefs.set('ovRaw', fresh.text);
            setOv((cur) => (cur && cur.rev === fresh.ov.rev && cur.at === fresh.ov.at ? cur : fresh.ov));
          }
        }
        return;
      }
      lastVaultText.current = text;
      setVault(v);
      let raw = keyRef.current;
      if (!raw && first) {
        const s = await loadSessionAsync();
        if (s) {
          setSession(s);
          saveSession(s);
          raw = keyRef.current = b64d(s.key);
          if (s.me && initialRoute.current.auto) setTab('mine');
        }
      }
      const route = initialRoute.current;
      if (first && route.secret) {
        const staffRaw = await unwrapMaster(route.secret, STAFF_SALT, v.iter, v.staff);
        if (staffRaw) {
          const s: Session = { ...(loadSessionSync() ?? {}), me: loadSessionSync()?.me ?? null, key: b64e(staffRaw), staff: true };
          saveSession(s);
          setSession(s);
          raw = keyRef.current = staffRaw;
        }
        history.replaceState(null, '', `${location.pathname}${location.search}#/shtab`);
      }
      if (first && route.user) history.replaceState(null, '', `${location.pathname}${location.search}#/mine`);
      if (raw && (await openWithKey(v, raw))) return;
      if (raw) {
        keyRef.current = null;
        saveSession(null);
        setSession(null);
      }
      setStatus('locked');
    },
    [fetchVault, openWithKey],
  );

  useEffect(() => {
    void load(true);
    const id = window.setInterval(() => void load(false), 30_000);
    const onVis = () => document.visibilityState === 'visible' && void load(false);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [load]);

  useEffect(() => {
    const onHash = () => {
      const r = routeFromHash();
      setTab(r.tab);
      if (r.user && !session) setPreselect(r.user);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [session]);

  const unlock = useCallback(
    async (personId: string, code: string) => {
      if (!vault) return false;
      const isAdmin = personId === ADMIN_ID;
      const wrapped = isAdmin ? vault.admin : vault.keys[personId];
      if (!wrapped) return false;
      const c = canonical(code);
      const raw = await unwrapMaster(c, isAdmin ? ADMIN_SALT : personSalt(personId), vault.iter, wrapped);
      if (!raw) return false;
      const s: Session = isAdmin
        ? { me: null, key: b64e(raw), staff: true, admin: true, token: await adminToken(c) }
        : { me: personId, key: b64e(raw), staff: session?.staff };
      keyRef.current = raw;
      saveSession(s);
      setSession(s);
      setPreselect(null);
      // После входа человек сразу видит свои задачи, админ — программу.
      const first: Tab = isAdmin ? 'program' : 'mine';
      history.replaceState(null, '', `${location.pathname}${location.search}#/${first}`);
      setTab(first);
      return openWithKey(vault, raw);
    },
    [vault, session, openWithKey],
  );

  const logout = useCallback(() => {
    keyRef.current = null;
    saveSession(null);
    setSession(null);
    setBase(null);
    setOv(null);
    setSheet(null);
    setStatus('locked');
    history.replaceState(null, '', `${location.pathname}${location.search}#/mine`);
    setTab('mine');
  }, []);

  const go = useCallback((t: Tab) => {
    history.replaceState(null, '', `${location.pathname}${location.search}#/${t}`);
    setTab(t);
    window.scrollTo({ top: 0 });
  }, []);

  const toastTimer = useRef(0);
  const say = useCallback((msg: string) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  /** Правка админа: берём свежую версию с сервера, меняем, шифруем и сохраняем. */
  const editOverrides = useCallback(
    async (fn: (o: Overrides) => Overrides) => {
      const raw = keyRef.current;
      const token = session?.token;
      if (!raw || !token) return false;
      const latest = await fetchOverrides(raw, true);
      const cur = latest ? latest.ov : latest === null ? EMPTY_OV : ov ?? EMPTY_OV;
      const next = { ...fn(structuredClone(cur)), rev: cur.rev + 1, at: Date.now() };
      const body = JSON.stringify(await sealJson(raw, next));
      try {
        const res = await fetch('api/overrides', {
          method: 'PUT',
          headers: { 'content-type': 'application/json', 'x-admin-token': token },
          body,
        });
        if (!res.ok) return false;
      } catch {
        return false;
      }
      prefs.set('ovRaw', body);
      setOv(next);
      return true;
    },
    [session, ov],
  );

  /** Фото: загрузка в Blob, затем адрес записывается в правки — у всех появляется само. */
  const uploadPhoto = useCallback(
    async (id: string, img: Blob) => {
      const token = session?.token;
      if (!token) return false;
      try {
        const res = await fetch(`api/photo?id=${encodeURIComponent(id)}`, {
          method: 'PUT',
          headers: { 'content-type': img.type || 'image/jpeg', 'x-admin-token': token },
          body: img,
        });
        if (!res.ok) return false;
        const { url } = (await res.json()) as { url: string };
        return editOverrides((o) => ({ ...o, photos: { ...(o.photos ?? {}), [id]: url } }));
      } catch {
        return false;
      }
    },
    [session, editOverrides],
  );

  const evs = useMemo(() => (data ? buildEvents(data.program.events) : []), [data]);

  const changed = useMemo(() => {
    const m = new Map<string, Change>();
    for (const b of changeBatches) if (now - b.at < DAY || simOffset !== 0) for (const c of b.list) m.set(c.id, c);
    return m;
  }, [changeBatches, now]);

  const unseen = useMemo(
    () => changeBatches.filter((b) => b.at > seenAt).reduce((n, b) => n + b.list.length, 0),
    [changeBatches, seenAt],
  );

  const maps = useMemo(() => {
    const p = data?.program;
    return {
      people: new Map((p?.people ?? []).map((x) => [x.id, x])),
      venues: new Map((p?.venues ?? []).map((x) => [x.id, x])),
      guests: new Map((p?.guests ?? []).map((x) => [x.id, x])),
    };
  }, [data]);

  const guestNames = useMemo(
    () => ({
      rob: maps.guests.get('rob')?.name ?? 'Роб Минкофф',
      walter: maps.guests.get('walter')?.name ?? 'Уолтер Афанасьефф',
      pietro: maps.guests.get('pietro')?.name ?? 'Пьетро Вентани',
    }),
    [maps],
  );

  const value: AppCtx = {
    status,
    vault,
    data,
    evs,
    now,
    simulated: simOffset !== 0,
    offline,
    me: session?.me ?? null,
    staff: !!session?.staff,
    admin: !!session?.admin,
    preselect,
    unlock,
    logout,
    lang,
    setLang: (l) => {
      prefs.set('lang', l);
      setLangState(l);
    },
    T: STRINGS[lang],
    theme,
    setTheme: (t) => {
      prefs.set('theme-ig', t);
      setThemeState(t);
    },
    tab,
    go,
    sheet,
    open: setSheet,
    close: () => setSheet(null),
    toast,
    say,
    changeBatches,
    changed,
    unseen,
    markSeen: () => {
      const t = Date.now();
      prefs.set('changesSeen', t);
      setSeenAt(t);
    },
    person: (id) => maps.people.get(id),
    venue: (id) => (id ? maps.venues.get(id) : undefined),
    guest: (id) => maps.guests.get(id),
    contact: (id) => data?.contacts.people[id] ?? {},
    guestNames,
    reload: () => void load(false),
    overrides: ov,
    editOverrides,
    photo: (id) => ov?.photos?.[id],
    uploadPhoto,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

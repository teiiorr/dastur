import type { MouseEvent, ReactNode } from 'react';
import { IconAddressBook, IconBroadcast, IconCalendarEvent, IconClock, IconInfoCircle, IconKey, IconMoon, IconSun } from '@tabler/icons-react';
import { useApp, type Tab } from '../state.tsx';
import { hm, parts, pad2 } from '../lib/time.ts';
import { Avatar } from './bits.tsx';
import { Ico, type TablerIcon } from './icons.tsx';
import logo from '../assets/img/tiger.png';

/** Липкая шапка из плотного стекла: знак слева, часы, тема и профиль справа. */
export function Header({ right }: { right?: ReactNode }) {
  const { me, person, open, now, T, status, admin, theme, setTheme } = useApp();
  const p = me ? person(me) : null;
  return (
    <header className="ig-header">
      <div className="ig-header-inner">
        <img className="brand-mark" src={logo} alt="" />
        <b className="brand">Ташриф</b>
        <div className="hdr-right">
          {right}
          {status === 'ready' && <span className="hdr-clock">{hm(now)}</span>}
          <button
            type="button"
            className="ig-button"
            data-variant="ghost"
            data-icon="only"
            data-size="s"
            aria-label={theme === 'dark' ? T.themeLight : T.themeDark}
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          >
            <Ico as={theme === 'dark' ? IconSun : IconMoon} />
          </button>
          {status === 'ready' && (
            <button type="button" className="avatar-btn" onClick={() => open({ type: 'menu' })} aria-label={T.menu}>
              {p ? <Avatar id={p.id} name={p.name} size={40} me /> : <span className="av" data-me style={{ ['--s' as string]: '40px' }}>{admin ? <Ico as={IconKey} /> : 'Ш'}</span>}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

type TabDef = { id: Tab; icon: TablerIcon; label: 'tabNow' | 'tabProgram' | 'tabContacts' | 'tabInfo' | 'tabShtab' };

const TABS: TabDef[] = [
  { id: 'now', icon: IconClock, label: 'tabNow' },
  { id: 'program', icon: IconCalendarEvent, label: 'tabProgram' },
  { id: 'contacts', icon: IconAddressBook, label: 'tabContacts' },
  { id: 'info', icon: IconInfoCircle, label: 'tabInfo' },
];

function useTabs(): TabDef[] {
  const { staff } = useApp();
  return staff ? [...TABS, { id: 'shtab', icon: IconBroadcast, label: 'tabShtab' }] : TABS;
}

function TabLink({ t, menu }: { t: TabDef; menu?: boolean }) {
  const { tab, go, T } = useApp();
  const onClick = (e: MouseEvent) => {
    e.preventDefault();
    go(t.id);
  };
  return (
    <a href={`#/${t.id}`} aria-current={tab === t.id ? 'page' : undefined} onClick={onClick}>
      <Ico as={t.icon} size={menu ? 20 : 24} />
      {T[t.label]}
    </a>
  );
}

/** Боковое меню от 768px. */
export function Sidebar() {
  const tabs = useTabs();
  return (
    <aside className="ig-sidebar">
      <div className="ig-glass">
        <ul className="ig-nav">
          {tabs.map((t) => <li key={t.id}><TabLink t={t} menu /></li>)}
        </ul>
      </div>
    </aside>
  );
}

/** Нижняя панель вкладок на телефоне. */
export function TabBar() {
  const tabs = useTabs();
  return (
    <div className="ig-tabbar">
      <nav className="ig-glass" data-strength="strong" aria-label="Навигация">
        {tabs.map((t) => <TabLink key={t.id} t={t} />)}
      </nav>
    </div>
  );
}

export function TestBar() {
  const { now, T } = useApp();
  const p = parts(now);
  return (
    <div className="testbar">
      <span>{T.testTime}: {pad2(p.d)}.{pad2(p.mo + 1)} {hm(now)}</span>
      <a href={`${location.pathname}${location.hash}`}>{T.exitTest}</a>
    </div>
  );
}

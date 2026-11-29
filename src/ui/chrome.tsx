import { CalendarDays, Clock, Info, Menu, Phone, RadioTower, type LucideIcon } from 'lucide-react';
import { useApp, type Tab } from '../state.tsx';
import { hm, parts, pad2 } from '../lib/time.ts';
import { Avatar } from './bits.tsx';
import { Ico } from './icons.tsx';
import logo from '../assets/img/tiger.png';

/** Верхняя строка: знак, название экрана, часы и кнопка меню. */
export function TopBar({ title }: { title: string }) {
  const { me, person, open, now, T, status, admin } = useApp();
  const p = me ? person(me) : null;
  return (
    <header className="topbar">
      <img className="logo" src={logo} alt="Ўзбекфильм" />
      <h1 className="topbar-title">{title}</h1>
      {status === 'ready' && <span className="topbar-clock tnum">{hm(now)}</span>}
      {status === 'ready' && (
        <button type="button" className="me-btn" onClick={() => open({ type: 'menu' })} aria-label={T.menu}>
          {p ? <Avatar id={p.id} name={p.name} size={40} /> : admin ? <span className="admin-dot">A</span> : <Ico as={Menu} size={24} />}
        </button>
      )}
    </header>
  );
}

const TABS: { id: Tab; icon: LucideIcon; label: 'tabNow' | 'tabProgram' | 'tabContacts' | 'tabInfo' | 'tabShtab' }[] = [
  { id: 'now', icon: Clock, label: 'tabNow' },
  { id: 'program', icon: CalendarDays, label: 'tabProgram' },
  { id: 'contacts', icon: Phone, label: 'tabContacts' },
  { id: 'info', icon: Info, label: 'tabInfo' },
];

export function TabBar() {
  const { tab, go, T, staff } = useApp();
  const list = staff ? [...TABS, { id: 'shtab' as Tab, icon: RadioTower, label: 'tabShtab' as const }] : TABS;
  return (
    <nav className="tabbar" aria-label="Навигация">
      {list.map((t) => (
        <button type="button" key={t.id} className={`tab${tab === t.id ? ' is-on' : ''}`} onClick={() => go(t.id)} aria-current={tab === t.id ? 'page' : undefined}>
          <span className="tab-ico"><Ico as={t.icon} size={24} /></span>
          <span className="tab-label">{T[t.label]}</span>
        </button>
      ))}
    </nav>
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

import type { ReactNode } from 'react';
import { CalendarDays, Clock, ContactRound, Info, Menu, RadioTower, UserRound, type LucideIcon } from 'lucide-react';
import { useApp, type Tab } from '../state.tsx';
import { hm, parts, pad2 } from '../lib/time.ts';
import { Avatar } from './bits.tsx';
import { Ico } from './icons.tsx';
import logo from '../assets/img/tiger.png';

export function Header({ variant = 'sub', title, children, right }: { variant?: 'main' | 'sub'; title?: string; children?: ReactNode; right?: ReactNode }) {
  const { me, person, open, now, T, status } = useApp();
  const p = me ? person(me) : null;
  return (
    <header className={`hero hero-${variant}`}>
      <div className="hero-bg" aria-hidden />
      <div className="hero-inner wrap">
        <div className="hero-top">
          <img className="logo" src={logo} alt="Ўзбекфильм" />
          <div className="hero-top-right">
            {variant === 'sub' && status === 'ready' && <span className="caps tnum">{hm(now)}</span>}
            {right}
            {status === 'ready' && (
              <button type="button" className="me-btn" onClick={() => open({ type: 'menu' })} aria-label={T.menu}>
                {p ? <Avatar id={p.id} name={p.name} size={40} /> : <Ico as={Menu} size={24} />}
              </button>
            )}
          </div>
        </div>
        {title && (
          <h1 className="reveal">
            <span>{title}</span>
          </h1>
        )}
        {children}
      </div>
    </header>
  );
}

const TABS: { id: Tab; icon: LucideIcon; label: 'tabNow' | 'tabMe' | 'tabProgram' | 'tabContacts' | 'tabInfo' | 'tabShtab' }[] = [
  { id: 'now', icon: Clock, label: 'tabNow' },
  { id: 'me', icon: UserRound, label: 'tabMe' },
  { id: 'program', icon: CalendarDays, label: 'tabProgram' },
  { id: 'contacts', icon: ContactRound, label: 'tabContacts' },
  { id: 'info', icon: Info, label: 'tabInfo' },
];

export function TabBar() {
  const { tab, go, T, staff } = useApp();
  const list = staff ? [...TABS, { id: 'shtab' as Tab, icon: RadioTower, label: 'tabShtab' as const }] : TABS;
  return (
    <nav className="tabbar" aria-label="Навигация">
      {list.map((t) => (
        <button type="button" key={t.id} className={`tab${tab === t.id ? ' is-on' : ''}`} onClick={() => go(t.id)} aria-current={tab === t.id ? 'page' : undefined}>
          <Ico as={t.icon} size={22} />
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
      <span className="caps">{T.testTime} {pad2(p.d)}.{pad2(p.mo + 1)} {hm(now)}</span>
      <a className="caps" href={`${location.pathname}${location.hash}`}>{T.exitTest}</a>
    </div>
  );
}

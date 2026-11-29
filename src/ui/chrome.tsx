import type { CSSProperties, MouseEvent, ReactNode } from 'react';
import { useApp, type Tab } from '../state.tsx';
import { hm, parts, pad2 } from '../lib/time.ts';
import logo from '../assets/img/tiger.png';

/** Шапка: знак и название слева, кнопка меню справа. */
export function Header({ right }: { right?: ReactNode }) {
  const { open, T, status } = useApp();
  return (
    <header className="ig-header">
      <div className="ig-header-inner">
        <img className="brand-mark" src={logo} alt="" />
        <b className="brand">Ташриф</b>
        <div className="hdr-right">
          {right}
          {status === 'ready' && (
            <button type="button" className="ig-button" data-variant="outline" onClick={() => open({ type: 'menu' })}>{T.menu}</button>
          )}
        </div>
      </div>
    </header>
  );
}

type TabDef = { id: Tab; label: 'tabNow' | 'tabMine' | 'tabProgram' | 'tabContacts' | 'tabInfo' | 'tabShtab' };

/** У человека — «Менинг вазифаларим», у админа на этом месте — «Штаб». */
function useTabs(): TabDef[] {
  const { me, staff } = useApp();
  const second: TabDef = me ? { id: 'mine', label: 'tabMine' } : staff ? { id: 'shtab', label: 'tabShtab' } : { id: 'mine', label: 'tabMine' };
  return [
    { id: 'now', label: 'tabNow' },
    second,
    { id: 'program', label: 'tabProgram' },
    { id: 'contacts', label: 'tabContacts' },
    { id: 'info', label: 'tabInfo' },
  ];
}

function TabLink({ t }: { t: TabDef }) {
  const { tab, go, T } = useApp();
  const onClick = (e: MouseEvent) => {
    e.preventDefault();
    go(t.id);
  };
  return (
    <a href={`#/${t.id}`} aria-current={tab === t.id ? 'page' : undefined} onClick={onClick}>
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
          {tabs.map((t) => <li key={t.id}><TabLink t={t} /></li>)}
        </ul>
      </div>
    </aside>
  );
}

/** Нижняя панель вкладок: подсветка плавно переезжает к выбранной. */
export function TabBar() {
  const { tab } = useApp();
  const tabs = useTabs();
  const idx = Math.max(0, tabs.findIndex((t) => t.id === tab));
  return (
    <div className="ig-tabbar">
      <nav className="ig-glass tabbar-nav" data-strength="strong" aria-label="Навигация" style={{ '--n': tabs.length, '--idx': idx } as CSSProperties}>
        <span className="tab-indicator" aria-hidden />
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

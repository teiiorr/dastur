import { useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import { useApp, type Tab } from '../state.tsx';
import { hm, parts, pad2 } from '../lib/time.ts';
import logo from '../assets/img/tiger.png';
import bkrmBlue from '../assets/img/logo-bkrm-h-blue.png';
import bkrmWhite from '../assets/img/logo-bkrm-h-white.png';

/** Шапка: знаки «Ўзбекфильм» и БКРМ, название (на широком экране), кнопка меню справа. */
export function Header({ right }: { right?: ReactNode }) {
  const { open, T, status, theme } = useApp();
  return (
    <header className="ig-header">
      <div className="ig-header-inner">
        <span className="brand-logos">
          <img className="brand-mark" src={logo} alt="«Ўзбекфильм»" />
          <img className="brand-bkrm" src={theme === 'dark' ? bkrmWhite : bkrmBlue} alt="Болалар контентини ривожлантириш маркази" />
        </span>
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

type Label = 'tabNow' | 'tabMine' | 'tabMineShort' | 'tabProgram' | 'tabContacts' | 'tabInfo' | 'tabShtab';
/** short — подпись для нижней панели телефона, где каждая вкладка в одну строку. */
type TabDef = { id: Tab; label: Label; short?: Label };

/** У человека первая вкладка — «Менинг вазифаларим», у админа вместо неё — «Штаб» после «Ҳозир». */
function useTabs(): TabDef[] {
  const { me, staff } = useApp();
  const mine: TabDef = { id: 'mine', label: 'tabMine', short: 'tabMineShort' };
  const rest: TabDef[] = [{ id: 'program', label: 'tabProgram' }, { id: 'info', label: 'tabInfo' }];
  if (me) return [mine, { id: 'now', label: 'tabNow' }, ...rest];
  return [{ id: 'now', label: 'tabNow' }, staff ? { id: 'shtab', label: 'tabShtab' } : mine, ...rest];
}

function TabLink({ t, short }: { t: TabDef; short?: boolean }) {
  const { tab, go, T } = useApp();
  const onClick = (e: MouseEvent) => {
    e.preventDefault();
    go(t.id);
  };
  return (
    <a href={`#/${t.id}`} aria-current={tab === t.id ? 'page' : undefined} aria-label={T[t.label]} onClick={onClick}>
      {T[(short && t.short) || t.label]}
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

/**
 * Нижняя панель вкладок: каждая подпись в одну строку, вкладка — по ширине слова.
 * Под выбранной — синяя «таблетка»; она меряет вкладку и плавно переезжает.
 */
export function TabBar() {
  const { tab, lang } = useApp();
  const tabs = useTabs();
  const nav = useRef<HTMLElement>(null);
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null);
  useLayoutEffect(() => {
    const el = nav.current;
    if (!el) return;
    const measure = () => {
      const a = el.querySelector<HTMLElement>('a[aria-current="page"]');
      setPill(a ? { x: a.offsetLeft, w: a.offsetWidth } : null);
    };
    measure();
    // Меряем заново, если меняется панель или любая вкладка (шрифт, язык, поворот экрана).
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    el.querySelectorAll('a').forEach((a) => ro.observe(a));
    void document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, [tab, lang, tabs.length]);
  return (
    <div className="ig-tabbar">
      <nav ref={nav} className="ig-glass tabbar-nav" data-strength="strong" aria-label="Навигация">
        <span
          className="tab-indicator"
          aria-hidden
          style={pill ? ({ width: pill.w, transform: `translateX(${pill.x}px)` } as CSSProperties) : { opacity: 0 }}
        />
        {tabs.map((t) => <TabLink key={t.id} t={t} short />)}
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

import { useApp } from './state.tsx';
import { Entry } from './screens/Entry.tsx';
import { Mine } from './screens/Mine.tsx';
import { Program } from './screens/Program.tsx';
import { Info } from './screens/Info.tsx';
import { Shtab } from './screens/Shtab.tsx';
import { Header, Sidebar, TabBar, TestBar } from './ui/chrome.tsx';
import { Sheets } from './ui/sheets.tsx';

export function App() {
  const { status, tab, staff, me, simulated, toast } = useApp();
  if (status !== 'ready') return <Entry />;
  // Старые ссылки на «Ҳозир» ведут на стартовый экран: человеку — его задачи, админу — программа.
  const screen =
    tab === 'program' ? <Program /> :
    tab === 'info' ? <Info /> :
    tab === 'shtab' && staff ? <Shtab /> :
    me ? <Mine /> : <Program />;
  return (
    <>
      {simulated && <TestBar />}
      <Header />
      <div className="ig-shell">
        <Sidebar />
        <main className="ig-main" key={tab}>{screen}</main>
      </div>
      <TabBar />
      <Sheets />
      {toast && <div className="toast ig-glass" data-strength="strong" role="status">{toast}</div>}
    </>
  );
}

import { useApp } from './state.tsx';
import { Entry } from './screens/Entry.tsx';
import { Now } from './screens/Now.tsx';
import { Mine } from './screens/Mine.tsx';
import { Program } from './screens/Program.tsx';
import { Contacts } from './screens/Contacts.tsx';
import { Info } from './screens/Info.tsx';
import { Shtab } from './screens/Shtab.tsx';
import { Header, Sidebar, TabBar, TestBar } from './ui/chrome.tsx';
import { Sheets } from './ui/sheets.tsx';

export function App() {
  const { status, tab, staff, simulated, toast } = useApp();
  if (status !== 'ready') return <Entry />;
  const screen =
    tab === 'mine' ? <Mine /> :
    tab === 'program' ? <Program /> :
    tab === 'contacts' ? <Contacts /> :
    tab === 'info' ? <Info /> :
    tab === 'shtab' && staff ? <Shtab /> :
    <Now />;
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

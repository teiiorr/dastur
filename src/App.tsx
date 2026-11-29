import { useApp } from './state.tsx';
import { Entry } from './screens/Entry.tsx';
import { Now } from './screens/Now.tsx';
import { Me } from './screens/Me.tsx';
import { Program } from './screens/Program.tsx';
import { Contacts } from './screens/Contacts.tsx';
import { Info } from './screens/Info.tsx';
import { Shtab } from './screens/Shtab.tsx';
import { TabBar, TestBar } from './ui/chrome.tsx';
import { Sheets } from './ui/sheets.tsx';

export function App() {
  const { status, tab, staff, simulated, toast } = useApp();
  if (status !== 'ready') return <Entry />;
  const screen =
    tab === 'me' ? <Me /> :
    tab === 'program' ? <Program /> :
    tab === 'contacts' ? <Contacts /> :
    tab === 'info' ? <Info /> :
    tab === 'shtab' && staff ? <Shtab /> :
    <Now />;
  return (
    <div className={`app${simulated ? ' has-testbar' : ''}`}>
      {simulated && <TestBar />}
      <main key={tab}>{screen}</main>
      <TabBar />
      <Sheets />
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}

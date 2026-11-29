import { useMemo, useState, type FormEvent } from 'react';
import { Search } from 'lucide-react';
import { useApp } from '../state.tsx';
import { Avatar } from '../ui/bits.tsx';
import { Header } from '../ui/chrome.tsx';
import { Ico } from '../ui/icons.tsx';
import { normName } from '../lib/engine.ts';

const surname = (name: string) => normName(name.split(/\s+/).slice(-1)[0] ?? name);

export function Entry() {
  const { vault, T, lang, setLang, unlock, preselect, status, reload } = useApp();
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<string | null>(preselect);
  const [code, setCode] = useState('');
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState(false);

  const people = useMemo(() => {
    const list = [...(vault?.people ?? [])].sort((a, b) => surname(a.name).localeCompare(surname(b.name), 'ru'));
    const nq = normName(q);
    return nq ? list.filter((p) => normName(p.name).includes(nq)) : list;
  }, [vault, q]);
  const p = sel ? vault?.people.find((x) => x.id === sel) : null;

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!sel || !code.trim()) return;
    setBusy(true);
    const ok = await unlock(sel, code);
    if (!ok) {
      setErr(true);
      setBusy(false);
    }
  };

  const langSwitch = (
    <span className="seg">
      <button type="button" className={lang === 'uz' ? 'is-on' : ''} onClick={() => setLang('uz')}>Ўз</button>
      <button type="button" className={lang === 'ru' ? 'is-on' : ''} onClick={() => setLang('ru')}>Ру</button>
    </span>
  );

  if (status === 'loading') {
    return (
      <div className="entry">
        <Header variant="main" title="Ташриф" right={langSwitch} />
        <p className="wrap muted">{T.loading}</p>
      </div>
    );
  }
  if (status === 'error' || !vault) {
    return (
      <div className="entry">
        <Header variant="main" title="Ташриф" right={langSwitch} />
        <div className="wrap stack">
          <p className="err">{T.loadError}</p>
          <button type="button" className="btn btn-primary" onClick={reload}>{T.retry}</button>
        </div>
      </div>
    );
  }

  return (
    <div className="entry">
      <Header variant="main" title={T.whoAreYou} right={langSwitch} />
      {!p ? (
        <section className="wrap stack">
          <label className="search">
            <Ico as={Search} size={18} />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={T.search} aria-label={T.search} />
          </label>
          <div className="entry-grid">
            {people.map((x) => (
              <button type="button" key={x.id} className="entry-person" onClick={() => { setSel(x.id); setCode(''); setErr(false); }}>
                <Avatar id={x.id} name={x.name} size={104} />
                <span>{x.name}</span>
              </button>
            ))}
          </div>
        </section>
      ) : (
        <section className="wrap entry-code">
          <Avatar id={p.id} name={p.name} size={128} />
          <h2>{p.name}</h2>
          <form onSubmit={submit} className="stack">
            <label className="caps" htmlFor="code">{T.code}</label>
            <input
              id="code"
              className={`input input-code${err ? ' is-err' : ''}`}
              value={code}
              onChange={(e) => { setCode(e.target.value); setErr(false); }}
              autoFocus
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={8}
              inputMode="text"
              enterKeyHint="go"
            />
            {err && <div className="err" role="alert">{T.wrongCode}</div>}
            <button type="submit" className="btn btn-primary btn-wide" disabled={!code.trim() || busy}>
              {busy ? T.checking : T.enter}
            </button>
            <button type="button" className="btn btn-ghost btn-wide" onClick={() => setSel(null)}>{T.back}</button>
          </form>
        </section>
      )}
    </div>
  );
}

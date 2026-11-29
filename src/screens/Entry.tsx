import { useMemo, useState, type CSSProperties, type FormEvent } from 'react';
import { useApp } from '../state.tsx';
import { Header } from '../ui/chrome.tsx';
import { Credit } from '../ui/bits.tsx';
import { normName } from '../lib/engine.ts';
import { ADMIN_ID } from '../config.ts';

const surname = (name: string) => normName(name.split(/\s+/).slice(-1)[0] ?? name);

/** Вход: нажать своё имя, ввести код. */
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
  const isAdmin = sel === ADMIN_ID;
  const p = sel && !isAdmin ? vault?.people.find((x) => x.id === sel) : null;

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!sel || !code.trim() || busy) return;
    setBusy(true);
    if (!(await unlock(sel, code))) {
      setErr(true);
      setBusy(false);
    }
  };

  const pick = (id: string) => {
    setSel(id);
    setCode('');
    setErr(false);
  };

  const langSwitch = (
    <span className="ig-segmented lang-switch">
      <button type="button" aria-pressed={lang === 'uz'} onClick={() => setLang('uz')}>Ўз</button>
      <button type="button" aria-pressed={lang === 'ru'} onClick={() => setLang('ru')}>Ру</button>
    </span>
  );

  let body;
  if (status === 'loading') {
    body = <p className="muted big-text">{T.loading}</p>;
  } else if (status === 'error' || !vault) {
    body = (
      <div className="stack">
        <p className="danger big-text">{T.loadError}</p>
        <button type="button" className="ig-button wide" data-variant="primary" data-size="l" onClick={reload}>{T.retry}</button>
      </div>
    );
  } else if (sel && (p || isAdmin)) {
    body = (
      <div className="stack appear" key={sel}>
        <button type="button" className="ig-button back" data-variant="ghost" onClick={() => { setSel(null); setErr(false); }}>← {T.back}</button>
        <section className="ig-glass ig-card code-card">
          <h1 className="page-title center">{p ? p.name : T.admin}</h1>
          <form className="stack code-form" onSubmit={submit}>
            <label className="field-label center" htmlFor="code">{isAdmin ? T.password : T.enterCode}</label>
            <input
              id="code"
              className={`ig-input code-input${err ? ' shake' : ''}`}
              value={code}
              aria-invalid={err || undefined}
              onChange={(e) => { setCode(e.target.value); setErr(false); }}
              autoFocus
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={12}
              enterKeyHint="go"
            />
            {err ? <p className="danger center" role="alert">{T.wrongCode}</p> : !isAdmin && <p className="faint center">{T.codeHint}</p>}
            <button type="submit" className="ig-button wide" data-variant="primary" data-size="l" aria-disabled={!code.trim() || busy || undefined}>
              {busy ? T.checking : T.enter}
            </button>
          </form>
        </section>
      </div>
    );
  } else {
    body = (
      <div className="stack">
        <h1 className="page-title appear">{T.whoAreYou}</h1>
        <p className="muted big-text appear" style={{ '--i': 1 } as CSSProperties}>{T.tapYourName}</p>
        <input className="ig-input search appear" style={{ '--i': 2 } as CSSProperties} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={T.search} aria-label={T.search} />
        <div className="ig-card list-card appear" data-variant="solid" style={{ '--i': 3 } as CSSProperties}>
          <ul className="ig-rows names">
            {people.map((x, i) => (
              <li key={x.id} className="name-li" style={{ '--i': Math.min(i, 16) } as CSSProperties}>
                <button type="button" className="name-row" onClick={() => pick(x.id)}>{x.name}</button>
              </li>
            ))}
          </ul>
        </div>
        <button type="button" className="ig-button admin-link" data-variant="ghost" onClick={() => pick(ADMIN_ID)}>{T.admin}</button>
      </div>
    );
  }

  return (
    <>
      <Header right={langSwitch} />
      <main className="ig-main entry">
        <div className="content screen">
          {body}
          <Credit />
        </div>
      </main>
    </>
  );
}

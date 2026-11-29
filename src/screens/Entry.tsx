import { useMemo, useState, type FormEvent } from 'react';
import { ArrowLeft, KeyRound, Search } from 'lucide-react';
import { useApp } from '../state.tsx';
import { Avatar } from '../ui/bits.tsx';
import { Ico } from '../ui/icons.tsx';
import { normName } from '../lib/engine.ts';
import { ADMIN_ID } from '../config.ts';
import logo from '../assets/img/tiger.png';

const surname = (name: string) => normName(name.split(/\s+/).slice(-1)[0] ?? name);

/** Вход: нажать своё имя, ввести код. Без паролей и регистраций. */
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
    if (!sel || !code.trim()) return;
    setBusy(true);
    const ok = await unlock(sel, code);
    if (!ok) {
      setErr(true);
      setBusy(false);
    }
  };

  const head = (
    <header className="entry-head">
      <img className="logo" src={logo} alt="Ўзбекфильм" />
      <span className="entry-brand">Ташриф</span>
      <span className="seg">
        <button type="button" className={lang === 'uz' ? 'is-on' : ''} onClick={() => setLang('uz')}>Ўз</button>
        <button type="button" className={lang === 'ru' ? 'is-on' : ''} onClick={() => setLang('ru')}>Ру</button>
      </span>
    </header>
  );

  if (status === 'loading') return <div className="entry">{head}<p className="wrap muted">{T.loading}</p></div>;
  if (status === 'error' || !vault) {
    return (
      <div className="entry">
        {head}
        <div className="wrap stack">
          <p className="err">{T.loadError}</p>
          <button type="button" className="btn btn-primary" onClick={reload}>{T.retry}</button>
        </div>
      </div>
    );
  }

  if (sel && (p || isAdmin)) {
    return (
      <div className="entry">
        {head}
        <section className="wrap entry-code appear">
          <button type="button" className="btn btn-ghost back" onClick={() => { setSel(null); setErr(false); }}>
            <Ico as={ArrowLeft} size={20} /> {T.back}
          </button>
          {p ? <Avatar id={p.id} name={p.name} size={96} /> : <span className="admin-dot admin-dot-big"><Ico as={KeyRound} size={36} /></span>}
          <h1 className="entry-name">{p ? p.name : T.admin}</h1>
          <form onSubmit={submit} className="stack entry-form">
            <label className="label" htmlFor="code">{isAdmin ? T.password : T.enterCode}</label>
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
              maxLength={12}
              enterKeyHint="go"
            />
            {err && <div className="err big" role="alert">{T.wrongCode}</div>}
            <button type="submit" className="btn btn-primary btn-big" disabled={!code.trim() || busy}>
              {busy ? T.checking : T.enter}
            </button>
            {!isAdmin && <p className="muted center">{T.codeHint}</p>}
          </form>
        </section>
      </div>
    );
  }

  return (
    <div className="entry">
      {head}
      <section className="wrap stack">
        <div className="appear">
          <h1 className="entry-title">{T.whoAreYou}</h1>
          <p className="muted big">{T.tapYourName}</p>
        </div>
        <label className="search">
          <Ico as={Search} size={20} />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={T.search} aria-label={T.search} />
        </label>
        <div className="name-grid">
          {people.map((x, i) => (
            <button type="button" key={x.id} className="name-btn appear" style={{ '--i': Math.min(i, 14) } as React.CSSProperties} onClick={() => { setSel(x.id); setCode(''); setErr(false); }}>
              <Avatar id={x.id} name={x.name} size={40} />
              <span>{x.name}</span>
            </button>
          ))}
        </div>
        <button type="button" className="btn btn-ghost admin-link" onClick={() => { setSel(ADMIN_ID); setCode(''); setErr(false); }}>
          <Ico as={KeyRound} size={18} /> {T.admin}
        </button>
      </section>
    </div>
  );
}

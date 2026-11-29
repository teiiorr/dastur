import { useMemo, useState, type FormEvent } from 'react';
import { IconArrowLeft, IconChevronRight, IconKey, IconSearch } from '@tabler/icons-react';
import { useApp } from '../state.tsx';
import { Avatar, PageHeader } from '../ui/bits.tsx';
import { Header } from '../ui/chrome.tsx';
import { Ico } from '../ui/icons.tsx';
import { normName } from '../lib/engine.ts';
import { ADMIN_ID } from '../config.ts';

const surname = (name: string) => normName(name.split(/\s+/).slice(-1)[0] ?? name);

/** Вход: нажать своё имя, ввести код. Без регистрации. */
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

  const langSwitch = (
    <span className="ig-segmented lang-switch">
      <button type="button" aria-pressed={lang === 'uz'} onClick={() => setLang('uz')}>Ўз</button>
      <button type="button" aria-pressed={lang === 'ru'} onClick={() => setLang('ru')}>Ру</button>
    </span>
  );

  let body;
  if (status === 'loading') {
    body = <p className="muted">{T.loading}</p>;
  } else if (status === 'error' || !vault) {
    body = (
      <div className="stack">
        <p className="danger">{T.loadError}</p>
        <button type="button" className="ig-button" data-variant="primary" onClick={reload}>{T.retry}</button>
      </div>
    );
  } else if (sel && (p || isAdmin)) {
    body = (
      <div className="code-wrap appear">
        <button type="button" className="ig-button" data-variant="ghost" onClick={() => { setSel(null); setErr(false); }}>
          <Ico as={IconArrowLeft} /> {T.back}
        </button>
        <section className="ig-glass ig-card code-card">
          {p ? <Avatar id={p.id} name={p.name} size={80} me /> : <span className="av" data-me style={{ ['--s' as string]: '80px' }}><Ico as={IconKey} size={34} /></span>}
          <h1 className="ig-page-title center">{p ? p.name : T.admin}</h1>
          <form className="ig-field code-form" onSubmit={submit}>
            <label htmlFor="code">{isAdmin ? T.password : T.enterCode}</label>
            <input
              id="code"
              className="ig-input code-input"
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
            {err ? <span className="ig-field-error" role="alert">{T.wrongCode}</span> : !isAdmin && <span className="ig-field-hint">{T.codeHint}</span>}
            <button type="submit" className="ig-button wide" data-variant="primary" data-size="l" aria-disabled={!code.trim() || busy || undefined}>
              {busy ? T.checking : T.enter}
            </button>
          </form>
        </section>
      </div>
    );
  } else {
    body = (
      <>
        <PageHeader title={T.whoAreYou}>
          <p className="muted lead">{T.tapYourName}</p>
        </PageHeader>
        <div className="stack">
          <label className="search-field">
            <Ico as={IconSearch} />
            <input className="ig-input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={T.search} aria-label={T.search} />
          </label>
          <div className="ig-card list-card" data-variant="solid" data-bare>
            <ul className="ig-rows names">
              {people.map((x) => (
                <li key={x.id}>
                  <button type="button" className="name-row" onClick={() => { setSel(x.id); setCode(''); setErr(false); }}>
                    <Avatar id={x.id} name={x.name} size={40} />
                    <span className="grow">{x.name}</span>
                    <Ico as={IconChevronRight} size={18} className="faint" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <button type="button" className="ig-button admin-link" data-variant="ghost" onClick={() => { setSel(ADMIN_ID); setCode(''); setErr(false); }}>
            <Ico as={IconKey} /> {T.admin}
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      <Header right={langSwitch} />
      <main className="ig-main entry">
        <div className="content">{body}</div>
      </main>
    </>
  );
}

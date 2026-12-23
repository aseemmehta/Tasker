import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { clean, now, running, seed, uid } from './lib/data.js';
import { GD, LS, NeedAuth, Store, backend, backendName } from './lib/storage.js';
import { Dashboard } from './components/Dashboard.jsx';
import { Settings } from './components/Settings.jsx';
import { Dialog, StatusPill } from './components/Misc.jsx';
import { Login } from './components/Login.jsx';
import { ConsentBanner } from './components/Consent.jsx';

/* Actions that never need the data file, so they skip the "sign in again first" step. */
const NOGATE = new Set(['reconnect', 'signin', 'unlink', 'theme', 'tab', 'chart', 'range', 'open', 'editses', 'canceledit', 'export', 'dlgno']);
const BAD_TIMES = 'Enter a start and an end time, with the end after the start.';

/* Theme is shared with the other apps on aseemmehta.github.io via localStorage. */
const THEME_KEY = 'theme';
const systemTheme = () => window.matchMedia && window.matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light';
const applyTheme = (t) => { document.documentElement.dataset.theme = t; };

export default function App() {
  const [D, setD] = useState(() => clean(Store.load()) || seed());
  const Dref = useRef(D);
  const [tab, setTab] = useState('dash');
  const [range, setRange] = useState('day');
  const [chart, setChart] = useState('bar');
  const [openMap, setOpenMap] = useState({});
  const [edit, setEdit] = useState(null);
  const [dlg, setDlg] = useState(null);
  const [boot, setBoot] = useState(true);
  const [signedIn, setSignedIn] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [err, setErr] = useState('');
  const [savedAt, setSavedAt] = useState(0);
  const [need, setNeedState] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [, rerender] = useReducer(x => x + 1, 0);
  const needRef = useRef(false);
  const bootRef = useRef(true);
  const setNeed = v => { needRef.current = v; setNeedState(v); };

  /* Follow theme changes made in another tab/site on this origin. */
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== THEME_KEY) return;
      applyTheme(e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : systemTheme());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  /* Replace the data (from Drive or a merge). */
  const apply = useCallback(next => { Dref.current = next; setD(next); }, []);

  /* Write the current data to Drive. */
  const persist = useCallback(() => {
    Store.save(Dref.current);
    setSavedAt(now());
    if (!needRef.current) {
      GD.write(() => Dref.current, apply)
        .then(() => { setErr(''); setSavedAt(now()); })
        .catch(e => {
          if (e instanceof NeedAuth) { needRef.current = true; setNeedState(true); }
          setErr('Could not write data file');
        });
    }
  }, [apply]);

  /* Change the data: the callback edits a copy, which is then stored and saved. */
  const mutate = useCallback(fn => {
    const next = structuredClone(Dref.current);
    fn(next);
    apply(next);
    persist();
  }, [apply, persist]);

  /* ---- actions ---- */
  const A = {
    tab: () => setTab(t => (t === 'dash' ? 'set' : 'dash')),
    chart: () => setChart(c => (c === 'line' ? 'bar' : 'line')),
    range: r => setRange(r),
    open: id => setOpenMap(m => ({ ...m, [id]: !m[id] })),
    editses: sid => setEdit(sid),
    canceledit: () => setEdit(null),

    archive: id => mutate(d => {
      const t = d.tasks.find(x => x.id === id);
      t.arch = !t.arch;
      if (t.arch) { const r = running(t); if (r) r.e = now(); }
    }),
    toggle: id => mutate(d => {
      const t = d.tasks.find(x => x.id === id);
      const r = running(t);
      if (r) r.e = now(); else t.s.push({ id: uid(), s: now(), e: null });
    }),
    addses: (id, s, n, reset) => {
      if (s && n && n > s) { mutate(d => d.tasks.find(x => x.id === id).s.push({ id: uid(), s, e: n })); reset && reset(); }
      else setErr(BAD_TIMES);
    },
    saveses: (tid, sid, sv, ev, hadEnd) => {
      const s = new Date(sv).getTime();
      const n = ev ? new Date(ev).getTime() : 0;
      if (s && ((n && n > s) || (!ev && !hadEnd))) {
        mutate(d => { const x = d.tasks.find(t => t.id === tid).s.find(y => y.id === sid); x.s = s; x.e = n || null; });
        setEdit(null);
      } else setErr(BAD_TIMES);
    },
    delses: (tid, sid) => mutate(d => { const t = d.tasks.find(x => x.id === tid); t.s = t.s.filter(y => y.id !== sid); }),
    addtask: v => mutate(d => d.tasks.push({ id: uid(), name: v.name, gv: v.gv, gu: v.gu, desc: v.desc, arch: false, s: [] })),
    deltask: id => {
      const t = Dref.current.tasks.find(x => x.id === id);
      setDlg({
        title: 'Delete "' + t.name + '"?',
        msg: 'This permanently deletes the task and all ' + t.s.length + ' recorded sessions. It cannot be undone. Archiving keeps the history and only hides the task.',
        yes: 'Delete anyway',
        alt: t.arch ? '' : 'Archive instead',
        altFn: () => A.archive(id),
        fn: d => { d.tasks = d.tasks.filter(x => x.id !== id); d.dashes.forEach(x => (x.tasks = x.tasks.filter(i => i !== id))); },
      });
    },
    adddash: (name, desc) => mutate(d => { const x = { id: uid(), name, desc, tasks: [] }; d.dashes.push(x); if (!d.cur) d.cur = x.id; }),
    deldash: id => {
      const x = Dref.current.dashes.find(y => y.id === id);
      setDlg({
        title: 'Delete "' + x.name + '"?',
        msg: 'This permanently deletes the dashboard and cannot be undone. Dashboards cannot be archived. The tasks in it, and all their recorded time, are not deleted and stay available in Settings.',
        yes: 'Delete anyway',
        fn: d => { d.dashes = d.dashes.filter(y => y.id !== id); if (d.cur === id) d.cur = (d.dashes[0] || {}).id; },
      });
    },
    dlgno: () => setDlg(null),
    dlgyes: () => { const f = dlg.fn; setDlg(null); mutate(f); },
    dlgalt: () => { const f = dlg.altFn; setDlg(null); f(); },

    theme: () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      LS.set(THEME_KEY, next);
    },
    export: () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(Dref.current, null, 1)], { type: 'application/json' }));
      const t = new Date(), p = n => String(n).padStart(2, '0');
      a.download = 'tasker-' + t.getFullYear() + '-' + p(t.getMonth() + 1) + '-' + p(t.getDate()) + '.json';
      a.click();
    },

    /* ---- storage ---- */
    async signin() {
      setSigningIn(true); setErr('');
      try {
        await GD.auth(true);
        const c = await GD.load(Dref.current);
        if (c) apply(c);
        GD.ready = true;
        setNeed(false); setSignedIn(true); setErr('');
        Store.save(Dref.current);
        setSavedAt(now());
      } catch (e) { setErr(e.message || 'Could not sign in'); }
      setSigningIn(false); rerender();
    },
    async reconnect() {
      try {
        await GD.auth(true);
        setNeed(false); setErr('');
        if (GD.ready) await GD.write(() => Dref.current, apply);
        else { const c = await GD.load(Dref.current); if (c) apply(c); GD.ready = true; }
      } catch (e) { setErr(e.message); }
      rerender();
    },
    unlink: () => {
      if (GD.tok && window.google && window.google.accounts) { try { window.google.accounts.oauth2.revoke(GD.tok); } catch (e) { /* ignore */ } }
      GD.tok = ''; GD.ready = false; GD.fid = null; LS.set('sl-fid', null);
      setNeed(false); setSignedIn(false); rerender();
    },
  };

  /* Wraps every button action: if the data file needs a sign-in first, ask for it before doing anything. */
  const run = async (name, ...args) => {
    if (needRef.current && backend() && !NOGATE.has(name)) {
      await A.reconnect();
      if (needRef.current) return;
    }
    return A[name](...args);
  };
  const act = {};
  Object.keys(A).forEach(k => (act[k] = (...a) => run(k, ...a)));

  /* Settings field changes (committed on blur / Enter). */
  const C = {
    cur: v => mutate(d => { d.cur = v; }),
    tname: (id, v) => mutate(d => { d.tasks.find(t => t.id === id).name = v || 'Untitled'; }),
    tgoal: (id, v) => mutate(d => { d.tasks.find(t => t.id === id).gv = Math.max(0, +v || 0); }),
    tunit: (id, v) => mutate(d => { d.tasks.find(t => t.id === id).gu = v; }),
    tdesc: (id, v) => mutate(d => { d.tasks.find(t => t.id === id).desc = v; }),
    ddesc: (id, v) => mutate(d => { d.dashes.find(x => x.id === id).desc = v; }),
    dname: (id, v) => mutate(d => { d.dashes.find(x => x.id === id).name = v || 'Untitled'; }),
    assign: (did, tid, on) => mutate(d => {
      const x = d.dashes.find(y => y.id === did);
      x.tasks = x.tasks.filter(i => i !== tid);
      if (on) x.tasks.push(tid);
    }),
    cid: v => { GD.cid = v; LS.set('sl-cid', GD.cid || null); rerender(); },
    import: input => {
      const f = input.files[0];
      if (!f) return;
      if (f.size > 5e6) { setErr('That file is too large to be a Tasker export.'); input.value = ''; return; }
      const r = new FileReader();
      r.onload = () => {
        input.value = '';
        try {
          const c = clean(JSON.parse(r.result));
          if (!c) throw new Error('invalid');
          setDlg({
            title: 'Replace all data?',
            msg: 'This replaces everything currently saved with the contents of ' + f.name + '. It cannot be undone.',
            yes: 'Replace everything',
            fn: d => { Object.keys(d).forEach(k => delete d[k]); Object.assign(d, c); },
          });
        } catch (x) { setErr('That file is not a valid Tasker export.'); }
      };
      r.readAsText(f);
    },
  };

  /* Pick up changes made through another browser. */
  const pull = async () => {
    const b = backend();
    if (!b || needRef.current || bootRef.current || !GD.ready || b.busy) return;
    const a = document.activeElement;
    if (a && /INPUT|SELECT|TEXTAREA/.test(a.tagName)) return;
    try {
      const c = await b.pull();
      if (c) { apply(c); setSavedAt(now()); }
    } catch (e) { /* try again next time */ }
  };
  const pullRef = useRef(pull);
  pullRef.current = pull;

  useEffect(() => {
    const go = () => pullRef.current();
    const i = setInterval(go, 4000);
    addEventListener('focus', go);
    document.addEventListener('visibilitychange', go);
    return () => { clearInterval(i); removeEventListener('focus', go); document.removeEventListener('visibilitychange', go); };
  }, []);

  /* First load: only the browser cache is available until the user signs in. */
  useEffect(() => {
    setBoot(false);
  }, []);

  /* ---- render ---- */
  const name = backendName();
  let content;
  if (boot) content = <div className="empty">Loading</div>;
  else if (!signedIn)
    content = (
      <Login
        name="Tasker"
        onSignIn={() => act.signin()}
        err={err}
        signingIn={signingIn}
        themeButton={() => act.theme()}
      />
    );
  else if (need && !GD.ready) content = null;
  else if (tab === 'dash')
    content = D.tasks.length ? (
      <Dashboard D={D} range={range} chart={chart} openMap={openMap} edit={edit} A={act} />
    ) : (
      <div className="card">
        <h3>Welcome to Tasker</h3>
        <p className="mute">Add your first task in Settings, then start tracking time. Your data is saved to Google Drive.</p>
        <button className="p" onClick={() => act.tab()}>Open Settings</button>
      </div>
    );
  else content = <Settings D={D} cid={GD.cid} driveOn={GD.on} backendName={name} fsOk={false} C={C} A={act} />;

  return (
    <main className={!signedIn && !boot ? 'login-main' : ''}>
      {signedIn && !boot && (
        <header className={`topbar${menuOpen ? ' menu-open' : ''}`}>
          <div className="brand-row">
            <button type="button" className="brand-btn" onClick={() => { setTab('dash'); setMenuOpen(false); }} aria-label="Go to dashboard">
              <span className="brand-mark" aria-hidden="true">T</span>
              <span className="brand-name">Tasker</span>
            </button>
            <button
              type="button"
              className="menu-btn"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              aria-controls="topbar-menu"
              onClick={() => setMenuOpen(v => !v)}
            >
              <span aria-hidden="true">{menuOpen ? '✕' : '☰'}</span>
            </button>
          </div>
          <div className="topbar-menu" id="topbar-menu">
            <div className="topbar-center">
              <StatusPill need={need} err={err} savedAt={savedAt} where={name} drive onReconnect={() => act.reconnect()} />
              {tab === 'dash' && (
                <select value={D.cur || ''} onChange={e => C.cur(e.target.value)} aria-label="Dashboard">
                  {D.dashes.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              )}
            </div>
            <div className="topbar-actions">
              <button onClick={() => { act.tab(); setMenuOpen(false); }}>{tab === 'dash' ? 'Settings' : 'Back to dashboard'}</button>
              <button className="icon-btn" onClick={() => { act.theme(); setMenuOpen(false); }} aria-label="Toggle theme">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
                </svg>
              </button>
            </div>
          </div>
        </header>
      )}
      <div>{content}</div>
      {signedIn && !boot && (
        <footer>
          <a href="./privacy.html">Privacy policy</a> · <a href="./terms.html">Terms of service</a>
        </footer>
      )}
      <Dialog dlg={dlg} A={act} />
      <ConsentBanner />
    </main>
  );
}

import { useEffect, useRef, useState } from 'react';

/* Text/number input that commits on blur or Enter (like the native "change" event). */
export function CommitInput({ value, onCommit, trim = true, ...rest }) {
  const [v, setV] = useState(String(value ?? ''));
  useEffect(() => setV(String(value ?? '')), [value]);
  const commit = () => {
    const nv = trim ? v.trim() : v;
    setV(nv);
    if (nv !== String(value ?? '')) onCommit(nv);
  };
  return (
    <input
      {...rest}
      value={v}
      onChange={e => setV(e.target.value)}
      onBlur={commit}
      onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }}
    />
  );
}

export function StatusPill({ need, err, savedAt, where, drive, onReconnect }) {
  let content;
  if (need)
    content = (
      <>
        {drive ? 'Signed out of Google' : 'Data file needs permission'}
        <button onClick={onReconnect}>{drive ? 'Sign in' : 'Reconnect'}</button>
      </>
    );
  else if (err) content = err;
  else content = savedAt ? 'Saved ' + new Date(savedAt).toLocaleTimeString() + ' · ' + where : 'Ready · ' + where;
  return (
    <span className={'pill' + (err ? ' err' : '')} role="status">
      {content}
    </span>
  );
}

export function Dialog({ dlg, A }) {
  const noRef = useRef(null);
  useEffect(() => {
    if (!dlg) return;
    noRef.current && noRef.current.focus();
    const onKey = e => { if (e.key === 'Escape') A.dlgno(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [dlg]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!dlg) return null;
  return (
    <div className="ov">
      <div className="dlg" role="alertdialog" aria-modal="true" aria-labelledby="dt">
        <h3 id="dt">{dlg.title}</h3>
        <p>{dlg.msg}</p>
        <div className="row">
          <button ref={noRef} onClick={() => A.dlgno()}>Cancel</button>
          {dlg.alt && <button onClick={() => A.dlgalt()}>{dlg.alt}</button>}
          <button className="danger" onClick={() => A.dlgyes()}>{dlg.yes}</button>
        </div>
      </div>
    </div>
  );
}

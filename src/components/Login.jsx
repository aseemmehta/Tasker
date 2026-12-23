/* FileSecure-style landing/sign-in page. Information on the left and below,
   the already-built Google sign-in box on the right. */
export function Login({ name, onSignIn, err, signingIn, themeButton }) {
  return (
    <div className="login-page">
      <div className="login-top">
        <div className="login-head">
          <div className="login-brand">
            <span className="login-mark">T</span>
            <span>{name}</span>
          </div>
          <div className="login-actions">
            <button className="g" onClick={themeButton} aria-label="Toggle theme">◐</button>
          </div>
        </div>
        <div className="login-body">
          <div className="login-info">
            <p className="login-eyebrow">Time-based task tracker</p>
            <h1>Track your time. Keep it in your own Drive.</h1>
            <p className="login-intro">
              {name} is a simple time tracker for the work you repeat. Start and stop a task as often as you like,
              fix times when something goes wrong, and see your totals, streaks and goals. Your data lives in one JSON
              file in your Google Drive, so it is available on every device and browser.
            </p>
            <ul className="login-features">
              <li><strong>One source of truth</strong> — every change is saved straight to your Drive.</li>
              <li><strong>Daily and weekly goals</strong> — see progress, streaks and time by task.</li>
              <li><strong>Your data stays yours</strong> — export or import a JSON backup any time.</li>
            </ul>
          </div>
          <aside className="login-card">
            <div className="login-google-icon" aria-hidden="true">
              <svg viewBox="0 0 48 48" width="30" height="30"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.6.28-3.15.77-4.59l-7.98-6.19A23.94 23.94 0 0 0 0 24c0 3.87.93 7.52 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.14 1.44-4.87 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.9l-7.97 6.19C6.51 42.62 14.62 48 24 48z"/></svg>
            </div>
            <h2>Sign in to {name}</h2>
            <p>Use your Google account to save your time tracking to Google Drive.</p>
            <button className="login-signin" onClick={onSignIn} disabled={signingIn}>
              {signingIn ? 'Signing in…' : 'Sign in with Google'}
            </button>
            {err ? <p className="login-err" role="alert">{err}</p> : null}
            <p className="login-note">You will be asked to allow access to a single JSON file in your Drive.</p>
          </aside>
        </div>
      </div>
      <div className="login-bottom">
        <div>
          <h3>Designed for repeatable work</h3>
          <p>Set a daily or weekly goal for each task, group tasks into dashboards, and watch your streak grow. Edit times to correct a session, or add past time you forgot to track.</p>
        </div>
        <div>
          <h3>Private by design</h3>
          <p>There is no account on this site and no server that stores your data. The app talks directly to Google Drive with your permission. See the <a href="./privacy.html">privacy policy</a> and <a href="./terms.html">terms of service</a>.</p>
        </div>
      </div>
    </div>
  );
}

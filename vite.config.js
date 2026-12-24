import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { buildCsp } from './scripts/csp.mjs';

// Content-Security-Policy, added to the built page only (the dev server needs inline scripts).
// The policy itself lives in scripts/csp.mjs, so the page and the nginx header cannot drift apart.
const csp = apiUrl => ({
  name: 'inject-csp',
  apply: 'build',
  transformIndexHtml: () => [
    { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: buildCsp(apiUrl) }, injectTo: 'head-prepend' },
  ],
});

export default defineConfig(({ mode }) => {
  // Includes VITE_* values from the process environment (Docker build args, GitHub Actions).
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    // Relative asset paths: works at https://<user>.github.io/<repo>/ whatever the repo is called.
    base: './',
    plugins: [react(), csp(env.VITE_API_URL)],
  };
});

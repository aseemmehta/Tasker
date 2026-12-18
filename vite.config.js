import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Content-Security-Policy, added to the built page only (the dev server needs inline scripts).
// Fonts are self-hosted (no third-party font request before consent).
// React style props are applied via CSSOM (not inline style attributes), and static pages use classes,
// so style-src can remain strict.
const CSP = [
  "default-src 'self'",
  "script-src 'self' https://accounts.google.com/gsi/client https://www.googletagmanager.com/gtag/js",
  "style-src 'self'",
  "font-src 'self'",
  "img-src 'self' data: https://*.google-analytics.com https://*.googletagmanager.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
  "connect-src 'self' https://www.googleapis.com https://oauth2.googleapis.com https://accounts.google.com/gsi/ https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com",
  "frame-src https://accounts.google.com/gsi/",
].join('; ');

const csp = () => ({
  name: 'inject-csp',
  apply: 'build',
  transformIndexHtml: () => [
    { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' },
  ],
});

export default defineConfig({
  // Relative asset paths: works at https://<user>.github.io/<repo>/ whatever the repo is called.
  base: './',
  plugins: [react(), csp()],
});

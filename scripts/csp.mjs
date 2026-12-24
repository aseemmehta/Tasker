// Single source for the Content-Security-Policy.
// - vite.config.js injects it into index.html at build time (this is what GitHub Pages uses).
// - scripts/nginx-csp.mjs prints it as an nginx header for the Docker production image.
// Fonts are self-hosted (no third-party font request before consent). React style props are applied via CSSOM
// (not inline style attributes) and static pages use classes, so style-src can stay strict.

/** Origin of the apps-backend Worker (https, or http on localhost), or '' when unset or invalid. */
export const apiOrigin = value => {
  try {
    const u = new URL((value || '').trim());
    return u.protocol === 'https:' || (u.protocol === 'http:' && u.hostname === 'localhost') ? u.origin : '';
  } catch (e) {
    return '';
  }
};

/**
 * @param apiUrl  VITE_API_URL (optional). When valid, its origin is added to connect-src.
 * @param header  true for an HTTP header: adds frame-ancestors, which browsers ignore in a <meta> tag.
 */
export function buildCsp(apiUrl, { header = false } = {}) {
  const connect = [
    "'self'",
    'https://www.googleapis.com',
    'https://oauth2.googleapis.com',
    'https://accounts.google.com/gsi/',
    'https://*.google-analytics.com',
    'https://*.analytics.google.com',
    'https://*.googletagmanager.com',
    apiOrigin(apiUrl),
  ].filter(Boolean);

  const directives = [
    "default-src 'self'",
    "script-src 'self' https://accounts.google.com/gsi/client https://www.googletagmanager.com/gtag/js",
    "style-src 'self'",
    "font-src 'self'",
    "img-src 'self' data: https://*.google-analytics.com https://*.googletagmanager.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'none'",
    'connect-src ' + connect.join(' '),
    'frame-src https://accounts.google.com/gsi/',
  ];
  if (header) directives.push("frame-ancestors 'none'");
  return directives.join('; ');
}

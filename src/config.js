// Public build-time values. Nothing in this file is secret, and no secret may ever be added here.

// Google OAuth client ID (public by design). Never put a client secret in this repo.
// It can also be overridden at runtime in Settings > Data.
export const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

// Google Analytics 4 measurement ID (public by design, e.g. G-XXXXXXXXXX). Empty = analytics disabled.
export const GA_ID = (import.meta.env.VITE_GA_MEASUREMENT_ID || '').trim();

// Base URL of the apps-backend Worker (public), e.g. https://apps-backend.<account>.workers.dev. Empty = no backend features.
// Only https, or http on localhost for development, is accepted.
const cleanApiUrl = v => {
  try {
    const u = new URL((v || '').trim());
    if (u.protocol !== 'https:' && !(u.protocol === 'http:' && u.hostname === 'localhost')) return '';
    return u.origin;
  } catch (e) { return ''; }
};
export const API_URL = cleanApiUrl(import.meta.env.VITE_API_URL);

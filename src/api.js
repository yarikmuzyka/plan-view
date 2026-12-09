// Direct calls to the intervals.icu REST API (it allows browser CORS).
// Auth: HTTP Basic with user "API_KEY" and the athlete's personal key.
const BASE = 'https://intervals.icu/api/v1';
const CREDS = 'pv.creds';

export class AuthError extends Error {}

export const loadCreds = () => { try { return JSON.parse(localStorage.getItem(CREDS)); } catch { return null; } };
export const saveCreds = (c) => localStorage.setItem(CREDS, JSON.stringify(c));
export const clearCreds = () => { localStorage.removeItem(CREDS); clearCache(); };

async function get(c, path) {
  const res = await fetch(BASE + path, { headers: { Authorization: 'Basic ' + btoa('API_KEY:' + c.key) } });
  if (res.status === 401 || res.status === 403) throw new AuthError('Невірний ключ або Athlete ID');
  if (!res.ok) throw new Error(`intervals.icu відповів ${res.status}`);
  return res.json();
}

const ath = (c) => encodeURIComponent(c.athlete || '0');

export const fetchAthlete = (c) => get(c, `/athlete/${ath(c)}`);
export const fetchEvents = (c, oldest, newest) =>
  get(c, `/athlete/${ath(c)}/events?oldest=${oldest}&newest=${newest}T23:59:59&resolve=true`);
export const fetchActivities = (c, oldest, newest) =>
  get(c, `/athlete/${ath(c)}/activities?oldest=${oldest}&newest=${newest}T23:59:59`);
export const fetchStreams = (c, id) =>
  get(c, `/activity/${encodeURIComponent(id)}/streams.json?types=time,watts,heartrate`);

// --- small localStorage cache so the week shows instantly on launch ---
const CK = 'pv.cache.';
export function cacheGet(key) { try { return JSON.parse(localStorage.getItem(CK + key)); } catch { return null; } }
export function cacheSet(key, val) {
  try { localStorage.setItem(CK + key, JSON.stringify(val)); }
  catch { clearCache(); try { localStorage.setItem(CK + key, JSON.stringify(val)); } catch { /* full */ } }
}
export function clearCache() {
  Object.keys(localStorage).filter((k) => k.startsWith(CK)).forEach((k) => localStorage.removeItem(k));
}

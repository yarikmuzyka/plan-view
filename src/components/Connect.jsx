import { useState } from 'preact/hooks';
import { CalendarLogo } from './icons.jsx';
import { fetchAthlete, AuthError } from '../api.js';

export function Connect({ onConnected }) {
  const [athlete, setAthlete] = useState('');
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function submit(e) {
    e.preventDefault();
    const creds = { athlete: athlete.trim() || '0', key: key.trim() };
    if (!creds.key) { setErr('Встав API key'); return; }
    setBusy(true); setErr('');
    try {
      const a = await fetchAthlete(creds);
      onConnected({ ...creds, athlete: a.id || creds.athlete }, a);
    } catch (ex) {
      setErr(ex instanceof AuthError ? 'intervals.icu не прийняв ключ. Перевір API key і Athlete ID.' : 'Не вдалося зʼєднатися з intervals.icu. Перевір інтернет.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form class="connect" onSubmit={submit}>
      <div class="brand">
        <div class="brand-mark"><CalendarLogo /></div>
        <div class="brand-name">Plan View</div>
      </div>
      <h1>Підключи intervals.icu</h1>
      <p class="lead">Застосунок лише читає твій календар. Нічого не змінює в intervals.icu.</p>
      <label for="ath">Athlete ID</label>
      <input id="ath" value={athlete} onInput={(e) => setAthlete(e.currentTarget.value)} placeholder="i123456" autocapitalize="off" autocorrect="off" spellcheck={false} />
      <label for="key">API key</label>
      <input id="key" type="password" value={key} onInput={(e) => setKey(e.currentTarget.value)} placeholder="••••••••••••••••" autocomplete="off" />
      <p class="hint">Де взяти: intervals.icu → Settings → Developer Settings → API key. Athlete ID можна лишити порожнім. Ключ зберігається тільки на цьому телефоні.</p>
      {err && <p class="error" role="alert">{err}</p>}
      <div class="grow" />
      <button class="primary" type="submit" disabled={busy}>{busy ? 'Перевіряю…' : 'Підключити'}</button>
    </form>
  );
}

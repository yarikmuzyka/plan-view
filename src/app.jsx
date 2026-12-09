import { useState, useEffect, useRef, useMemo, useCallback } from 'preact/hooks';
import * as real from './api.js';
import { AuthError, loadCreds, saveCreds, clearCreds, cacheGet, cacheSet } from './api.js';
import * as demo from './demo.js';
import { iso, mondayOf, addDays } from './dates.js';
import { buildWeek, streamOf, downsample } from './model.js';
import { Connect } from './components/Connect.jsx';
import { Week } from './components/Week.jsx';
import { Detail } from './components/Detail.jsx';

const DEMO = new URLSearchParams(location.search).has('demo');
const api = DEMO ? demo : real;
const cget = DEMO ? () => null : cacheGet;
const cset = DEMO ? () => {} : cacheSet;

function packStream(raw) {
  const time = streamOf(raw, 'time');
  const w = streamOf(raw, 'watts');
  const h = streamOf(raw, 'heartrate');
  const n = (w || h || time || []).length;
  if (!n) return null;
  return {
    dur: time?.length ? time[time.length - 1] : n,
    w: w ? downsample(w, 400).map((v) => (v == null ? null : Math.round(v))) : null,
    h: h ? downsample(h, 400).map((v) => (v == null ? null : Math.round(v))) : null,
  };
}

export function App() {
  const [creds, setCreds] = useState(() => (DEMO ? { athlete: '0', key: 'demo' } : loadCreds()));
  const [athlete, setAthlete] = useState(() => cget('athlete'));
  const [mon, setMon] = useState(() => mondayOf(new Date()));
  const [weeks, setWeeks] = useState({});
  const [streams, setStreams] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [stack, setStack] = useState([]);
  const lastShown = useRef(null);
  const streamReq = useRef(new Set());

  const todayIso = iso(new Date());
  const key = iso(mon);
  const raw = weeks[key];
  const week = useMemo(() => (raw ? buildWeek(mon, raw.events, raw.activities, todayIso) : null), [raw, key, todayIso]);

  const onAuthFail = useCallback(() => { clearCreds(); setCreds(null); setWeeks({}); setStreams({}); }, []);

  const loadStreams = useCallback(async (c, acts) => {
    for (const a of acts) {
      const id = a.id;
      if (streamReq.current.has(id)) continue;
      streamReq.current.add(id);
      const cached = cget('s' + id);
      if (cached) { setStreams((s) => ({ ...s, [id]: cached })); continue; }
      if (a.source === 'STRAVA' && !a.moving_time) { setStreams((s) => ({ ...s, [id]: null })); continue; }
      try {
        const packed = packStream(await api.fetchStreams(c, id));
        setStreams((s) => ({ ...s, [id]: packed }));
        if (packed) cset('s' + id, packed);
      } catch (ex) {
        streamReq.current.delete(id);
        setStreams((s) => ({ ...s, [id]: null }));
        if (ex instanceof AuthError) { onAuthFail(); return; }
      }
    }
  }, [onAuthFail]);

  const loadWeek = useCallback(async (m) => {
    if (!creds) return;
    const k = iso(m);
    const cached = cget('w' + k);
    if (cached) setWeeks((w) => (w[k] ? w : { ...w, [k]: cached }));
    setLoading(true); setError('');
    try {
      const sun = iso(addDays(m, 6));
      const [events, activities] = await Promise.all([api.fetchEvents(creds, k, sun), api.fetchActivities(creds, k, sun)]);
      const data = { events, activities };
      setWeeks((w) => ({ ...w, [k]: data }));
      cset('w' + k, data);
      loadStreams(creds, activities);
    } catch (ex) {
      if (ex instanceof AuthError) onAuthFail();
      else setError(cached ? 'Немає звʼязку з intervals.icu, показую збережені дані.' : 'Не вдалося завантажити тиждень. Перевір інтернет.');
    } finally {
      setLoading(false);
    }
  }, [creds, loadStreams, onAuthFail]);

  const loadAthlete = useCallback(async () => {
    if (!creds) return;
    try { const a = await api.fetchAthlete(creds); setAthlete(a); cset('athlete', a); }
    catch (ex) { if (ex instanceof AuthError) onAuthFail(); }
  }, [creds, onAuthFail]);

  useEffect(() => { loadWeek(mon); }, [key, creds]);
  useEffect(() => { loadAthlete(); }, [creds]);

  // Refresh when the app comes back to the foreground.
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState !== 'visible') return;
      const now = mondayOf(new Date());
      if (iso(now) !== key && iso(addDays(now, -7)) === key) setMon(now); // a new week began
      else loadWeek(mon);
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [key, loadWeek]);

  const find = useMemo(() => {
    const all = Object.values(weeks);
    return {
      activity: (id) => {
        for (const w of all) {
          const a = w.activities.find((x) => String(x.id) === String(id));
          if (a) return { a, ev: a.paired_event_id != null ? w.events.find((e) => String(e.id) === String(a.paired_event_id)) : null };
        }
        return null;
      },
      event: (id) => { for (const w of all) { const e = w.events.find((x) => String(x.id) === String(id)); if (e) return e; } return null; },
    };
  }, [weeks]);

  if (!creds) {
    return <Connect onConnected={(c, a) => { saveCreds(c); cacheSet('athlete', a); setAthlete(a); setCreds(c); }} />;
  }

  const open = stack[stack.length - 1] || null;
  if (open) lastShown.current = open;
  const shown = open || lastShown.current;

  return (
    <div class={'app' + (open ? ' has-detail' : '')}>
      <Week
        mon={mon} week={week} athlete={athlete} streams={streams} todayIso={todayIso}
        loading={loading} error={error} isCurrent={key === iso(mondayOf(new Date()))}
        onPrev={() => setMon(addDays(mon, -7))}
        onNext={() => setMon(addDays(mon, 7))}
        onToday={() => setMon(mondayOf(new Date()))}
        onOpen={(o) => setStack([o])}
        onDisconnect={() => { if (confirm('Відключити intervals.icu на цьому телефоні?')) { clearCreds(); setCreds(null); setWeeks({}); setStreams({}); } }}
      />
      <div class="detail-layer" aria-hidden={!open}>
        {shown && (
          <Detail
            key={shown.kind + shown.id + stack.length}
            open={shown} find={find} athlete={athlete} streams={streams}
            backLabel={stack.length > 1 ? 'Назад' : 'Тиждень'}
            onBack={() => setStack((s) => s.slice(0, -1))}
            onOpen={(o) => setStack((s) => [...s, o])}
          />
        )}
      </div>
    </div>
  );
}

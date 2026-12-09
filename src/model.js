// Turns raw intervals.icu objects into what the screens draw.
import { addDays, iso, parseDay, dowIdx, DOW_SHORT, MONTH_SHORT, timeOf } from './dates.js';

// intervals.icu-like zone colours, Z1..Z7
export const ZC = ['#5fb39f', '#6fb35a', '#efc94c', '#f0974f', '#e2595b', '#a970d0', '#6d5bd0'];
const DEF_ZONES = [55, 75, 90, 105, 120, 150, 999];
const GREY = '#b8bec8';

export function sportFor(athlete, type) {
  const ss = athlete?.sportSettings || [];
  return ss.find((s) => s.types?.includes(type))
    || (type === 'VirtualRide' && ss.find((s) => s.types?.includes('Ride')))
    || {};
}

export const zonesOf = (sport) => (sport.power_zones?.length ? sport.power_zones : DEF_ZONES);

export const zoneOf = (pct, zones = DEF_ZONES) => {
  for (let i = 0; i < zones.length; i++) if (pct <= zones[i]) return Math.min(i, 6);
  return Math.min(zones.length - 1, 6);
};

const num = (v) => (typeof v === 'number' && isFinite(v) ? v : null);

// ---------- workout steps ----------

/** Pace in m/s -> '4:35 /km' (or /100m for swims) */
export function fmtPace(mps, type) {
  if (!mps) return '';
  const swim = /Swim/.test(type || '');
  const sec = swim ? 100 / mps : 1000 / mps;
  const m = Math.floor(sec / 60), s = Math.round(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}${swim ? ' /100м' : ' /км'}`;
}

function rangeOf(t) {
  if (!t) return null;
  const lo = num(t.start) ?? num(t.value);
  const hi = num(t.end) ?? num(t.value);
  if (lo === null && hi === null) return null;
  return [lo ?? hi, hi ?? lo];
}

/**
 * One step's target as { lo, hi } in % of threshold (for height/colour) plus a label.
 * Prefers absolute values (intervals resolves them with ?resolve=true), else converts.
 */
export function stepTarget(s, ctx) {
  const { ftp, lthr, maxHr, pace, zones, type } = ctx;
  // Power
  if (s.power || s._power) {
    let w = rangeOf(s._power);
    if (!w && s.power) {
      const r = rangeOf(s.power);
      const u = s.power.units || '%ftp';
      if (r && u === 'w') w = r;
      else if (r && u === '%ftp' && ftp) w = r.map((p) => (p * ftp) / 100);
      else if (r && u === 'power_zone' && ftp) {
        const zi = Math.max(1, Math.round(r[0]));
        const top = zones[zi - 1] ?? 150, bot = zi > 1 ? zones[zi - 2] : 40;
        w = [((bot + Math.min(top, bot + 30)) / 2) * ftp / 100, ((bot + Math.min(top, bot + 30)) / 2) * ftp / 100];
      } else if (r && u === '%ftp') {
        return { lo: r[0], hi: r[1], label: r[0] === r[1] ? `${Math.round(r[0])}%` : `${Math.round(r[0])}–${Math.round(r[1])}%`, power: true };
      }
    }
    if (w && ftp) {
      const a = Math.round(w[0]), b = Math.round(w[1]);
      return { lo: (w[0] / ftp) * 100, hi: (w[1] / ftp) * 100, label: a === b ? `${a} W` : `${a}${s.ramp ? ' → ' : '–'}${b} W`, power: true, wlo: w[0], whi: w[1] };
    }
  }
  // Heart rate
  if (s.hr || s._hr) {
    let b = rangeOf(s._hr);
    const r = rangeOf(s.hr);
    const u = s.hr?.units || '%lthr';
    if (!b && r && u === 'hr') b = r;
    if (!b && r && u === '%lthr' && lthr) b = r.map((p) => (p * lthr) / 100);
    if (!b && r && u === '%hr' && maxHr) b = r.map((p) => (p * maxHr) / 100);
    const pct = b && lthr ? b.map((x) => (x / lthr) * 100) : r && u === '%lthr' ? r : r ? r.map((p) => p * 1.05) : [70, 70];
    const label = b ? (Math.round(b[0]) === Math.round(b[1]) ? `${Math.round(b[0])} bpm` : `${Math.round(b[0])}–${Math.round(b[1])} bpm`)
      : r ? `${Math.round(r[0])}${r[0] !== r[1] ? '–' + Math.round(r[1]) : ''}% ${u === '%hr' ? 'HRmax' : 'LTHR'}` : 'пульс';
    return { lo: pct[0], hi: pct[1], label };
  }
  // Pace
  if (s.pace || s._pace) {
    let v = rangeOf(s._pace);
    const r = rangeOf(s.pace);
    if (!v && r && (s.pace.units || '%pace') === '%pace' && pace) v = r.map((p) => (p * pace) / 100);
    const pct = v && pace ? v.map((x) => (x / pace) * 100) : r || [75, 75];
    const label = v ? (v[0] === v[1] ? fmtPace(v[0], type) : `${fmtPace(v[0], type).split(' ')[0]}–${fmtPace(v[1], type)}`)
      : r ? `${Math.round(r[0])}% темпу` : 'темп';
    return { lo: pct[0], hi: pct[1], label };
  }
  return { lo: 45, hi: 45, label: s.freeride ? 'вільно' : '—', free: true };
}

function stepSec(s, ctx) {
  if (num(s.duration)) return s.duration;
  if (num(s.distance) && ctx.pace) return s.distance / ctx.pace;
  return 0;
}

/** Flat timeline of steps: [{ t0, dur, lo, hi, ramp, color }] */
export function flattenSteps(steps, ctx, out = [], t = { v: 0 }) {
  for (const s of steps || []) {
    if (s.steps?.length) {
      const n = s.reps || 1;
      for (let i = 0; i < n; i++) flattenSteps(s.steps, ctx, out, t);
      continue;
    }
    const dur = stepSec(s, ctx);
    if (!dur) continue;
    const tg = stepTarget(s, ctx);
    out.push({ t0: t.v, dur, lo: tg.lo, hi: tg.hi, ramp: !!s.ramp, color: tg.free ? GREY : ZC[zoneOf((tg.lo + tg.hi) / 2, ctx.zones)], wlo: tg.wlo, whi: tg.whi });
    t.v += dur;
  }
  return out;
}

/** Rows for the steps list, grouped by repeats. */
export function stepRows(steps, ctx, depth = 0, rows = []) {
  for (const s of steps || []) {
    if (s.steps?.length) {
      rows.push({ group: true, label: `${s.reps || 1}× повтор${s.text ? ' · ' + s.text : ''}` });
      stepRows(s.steps, ctx, depth + 1, rows);
      continue;
    }
    const tg = stepTarget(s, ctx);
    const z = zoneOf((tg.lo + tg.hi) / 2, ctx.zones);
    const kind = s.text || (s.warmup ? 'розминка' : s.cooldown ? 'заминка' : (s.ramp ? 'рампа · ' : '') + (tg.free ? '' : 'Z' + (z + 1)));
    rows.push({ step: true, inner: depth > 0, dur: stepSec(s, ctx), distance: !num(s.duration) && num(s.distance) ? s.distance : null, target: tg.label, kind, color: tg.free ? GREY : ZC[z] });
  }
  return rows;
}

export function ctxFor(athlete, type, ftpOverride) {
  const sp = sportFor(athlete, type);
  return {
    type,
    ftp: ftpOverride || sp.ftp || null,
    lthr: sp.lthr || null,
    maxHr: sp.max_hr || null,
    pace: sp.threshold_pace || null,
    zones: zonesOf(sp),
  };
}

/** Planned metrics from the step timeline (power workouts only). */
export function planMetrics(segs, ftp, zones = DEF_ZONES) {
  let sum = 0, sum4 = 0, T = 0;
  const zt = [0, 0, 0, 0, 0, 0, 0];
  for (const g of segs) {
    const n = Math.max(1, Math.round(g.dur / 15));
    for (let i = 0; i < n; i++) {
      const p = g.lo + (g.hi - g.lo) * ((i + 0.5) / n);
      const dt = g.dur / n;
      zt[zoneOf(p, zones)] += dt;
      if (ftp) { const w = (p * ftp) / 100; sum += w * dt; sum4 += w ** 4 * dt; }
      T += dt;
    }
  }
  if (!T) return { zt };
  const avg = sum / T, np = (sum4 / T) ** 0.25;
  return { zt, avg, np, vi: avg ? np / avg : null, kj: sum / 1000 };
}

// ---------- streams ----------

/** Downsample a series to n points by averaging buckets. */
export function downsample(arr, n) {
  if (!arr?.length) return [];
  if (arr.length <= n) return arr.slice();
  const out = [], k = arr.length / n;
  for (let i = 0; i < n; i++) {
    let s = 0, c = 0;
    for (let j = Math.floor(i * k); j < Math.floor((i + 1) * k); j++) if (arr[j] != null) { s += arr[j]; c++; }
    out.push(c ? s / c : null);
  }
  return out;
}

export const streamOf = (streams, type) => (Array.isArray(streams) ? streams.find((s) => s.type === type)?.data : null) || null;

// ---------- week ----------

const isWorkout = (e) => e.category === 'WORKOUT';
const SPAN_CATS = ['NOTE', 'HOLIDAY', 'SICK', 'INJURED'];

export function buildWeek(mon, events = [], activities = [], todayIso) {
  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = addDays(mon, i);
    days.push({ iso: iso(d), date: d, items: [], notes: [], tss: 0, isToday: iso(d) === todayIso });
  }
  const byDay = (s) => days.find((d) => d.iso === (s || '').slice(0, 10));
  const evById = new Map(events.map((e) => [String(e.id), e]));
  const pairedEv = new Set();
  const notes = [];
  const target = { tss: 0, time: 0, has: false };

  for (const a of activities) {
    const ev = a.paired_event_id != null ? evById.get(String(a.paired_event_id)) : null;
    if (ev) pairedEv.add(String(ev.id));
    const day = byDay(a.start_date_local);
    if (!day) continue;
    day.items.push({ kind: 'done', key: 'a' + a.id, start: a.start_date_local, a, ev });
  }
  for (const e of events) {
    if (e.paired_activity_id != null && activities.some((a) => String(a.id) === String(e.paired_activity_id))) pairedEv.add(String(e.id));
  }

  for (const e of events) {
    if (e.category === 'TARGET') {
      if (num(e.load_target)) { target.tss += e.load_target; target.has = true; }
      if (num(e.time_target)) { target.time += e.time_target; target.has = true; }
      continue;
    }
    const day = byDay(e.start_date_local);
    const multiDay = e.end_date_local && e.end_date_local.slice(0, 10) > (e.start_date_local || '').slice(0, 10)
      && parseDay(e.end_date_local) - parseDay(e.start_date_local) > 86400000 * 1.5;
    if (SPAN_CATS.includes(e.category) && (multiDay || !day)) { notes.push(e); continue; }
    if (!day) continue;
    if (e.category === 'NOTE') { day.notes.push(e); continue; }
    if (isWorkout(e) && pairedEv.has(String(e.id))) continue;
    day.items.push({ kind: isWorkout(e) ? 'plan' : 'other', key: 'e' + e.id, start: e.start_date_local, ev: e });
  }

  let doneTss = 0, doneTime = 0, planTss = 0, planTime = 0;
  for (const day of days) {
    day.items.sort((x, y) => (x.start || '').localeCompare(y.start || ''));
    for (const it of day.items) {
      if (it.kind === 'done') {
        const l = it.a.icu_training_load || 0;
        day.tss += l; doneTss += l; doneTime += it.a.moving_time || 0;
        if (it.ev) { planTss += it.ev.icu_training_load || 0; planTime += it.ev.moving_time || 0; }
        else { planTss += l; planTime += it.a.moving_time || 0; }
      } else if (it.kind === 'plan') {
        const l = it.ev.icu_training_load || 0;
        day.tss += l; planTss += l; planTime += it.ev.moving_time || 0;
      }
    }
    const d = day.date;
    day.label = `${day.isToday ? 'Сьогодні · ' : ''}${DOW_SHORT[dowIdx(d)]} ${d.getDate()} ${MONTH_SHORT[d.getMonth()]}`;
  }

  return {
    days,
    notes,
    done: { tss: Math.round(doneTss), time: doneTime },
    plan: {
      tss: Math.round(target.has && target.tss ? target.tss : planTss),
      time: target.has && target.time ? target.time : planTime,
    },
  };
}

export const startTime = (s) => timeOf(s);

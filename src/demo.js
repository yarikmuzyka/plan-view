// Demo data shaped like the intervals.icu API, used with ?demo (no key needed).
import { iso, mondayOf, addDays } from './dates.js';

const FTP = 288;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const s = (min, p, extra) => ({ duration: min * 60, power: { units: '%ftp', value: p }, ...extra });
const r = (min, a, b, extra) => ({ duration: min * 60, ramp: true, power: { units: '%ftp', start: a, end: b }, ...extra });
const rep = (n, steps) => ({ reps: n, steps });
const sw = (min, w, text) => ({ duration: min * 60, power: { units: 'w', value: w }, text });

const doc = (steps) => ({ steps });

function weekEvents(mon) {
  const d = (i, t = '09:00') => `${iso(addDays(mon, i))}T${t}:00`;
  const sun = `${iso(addDays(mon, 6))}T00:00:00`;
  return [
    { id: 9001, category: 'NOTE', name: 'Блок 2 — sweet spot/поріг (експеримент)', start_date_local: d(0, '00:00'), end_date_local: sun },
    { id: 9002, category: 'TARGET', name: 'Тиждень', start_date_local: d(0, '00:00'), load_target: 470, time_target: 34200 },
    { id: 1001, category: 'WORKOUT', type: 'Ride', name: 'Recovery + sft', start_date_local: d(0), moving_time: 3600, icu_training_load: 38, icu_intensity: 61,
      workout_doc: doc([r(7, 46, 59, { warmup: true }), s(4, 53), s(4, 50), s(6, 60), sw(3, 316, 'SFT'), sw(1, 0, 'HRR'), s(5, 60), rep(3, [s(4, 53), s(4, 50)]), r(6, 55, 45, { cooldown: true })]) },
    { id: 1002, category: 'WORKOUT', type: 'Ride', name: 'SS 3x15', start_date_local: d(2), moving_time: 6000, icu_training_load: 98, icu_intensity: 77,
      workout_doc: doc([r(15, 45, 65, { warmup: true }), s(5, 60), rep(3, [s(15, 90), s(5, 55)]), s(10, 62), r(10, 55, 45, { cooldown: true })]) },
    { id: 1003, category: 'WORKOUT', type: 'Ride', name: 'Z2 1h30', start_date_local: d(3), moving_time: 5400, icu_training_load: 59, icu_intensity: 63,
      workout_doc: doc([r(10, 45, 60), s(70, 65), r(10, 60, 45)]) },
    { id: 1004, category: 'WORKOUT', type: 'Run', name: 'Легкий біг', start_date_local: d(4, '07:30'), moving_time: 2400, icu_training_load: 30, icu_intensity: 70,
      workout_doc: doc([{ duration: 600, hr: { units: '%lthr', start: 70, end: 80 }, ramp: true }, { duration: 1500, hr: { units: '%lthr', value: 82 } }, { duration: 300, hr: { units: '%lthr', value: 72 } }]) },
    { id: 1005, category: 'WORKOUT', type: 'Ride', name: 'Long Z2 + 2x15 tempo', start_date_local: d(5), moving_time: 9300, icu_training_load: 122, icu_intensity: 69,
      workout_doc: doc([r(15, 45, 65), s(50, 65), rep(2, [s(15, 85), s(10, 62)]), s(30, 65), r(10, 55, 45)]) },
    { id: 1006, category: 'WORKOUT', type: 'WeightTraining', name: 'Сила: ноги + кор', start_date_local: d(6, '18:00'), moving_time: 2700, icu_training_load: 25,
      description: 'Присідання 4×8, румунська тяга 3×10, випади 3×12, планка 3×60 с.' },
  ];
}

const PWR = [113,135,138,140,143,146,149,151,154,157,159,162,165,168,153,152,152,152,152,152,152,152,143,143,143,143,143,143,143,144,172,172,172,172,172,172,172,172,172,172,172,184,315,315,315,315,315,294,36,44,164,172,172,172,172,173,172,172,172,168,152,152,152,152,152,152,152,150,143,143,143,143,143,143,143,145,153,152,152,152,152,152,152,150,143,143,143,144,143,143,143,148,156,153,151,148,146,144,141,139,137,134,132,70];
const HR = [111,132,140,140,137,137,137,143,143,147,145,146,148,152,147,149,147,146,143,144,143,147,144,143,141,141,139,141,140,139,137,147,149,148,147,150,150,149,150,149,148,148,164,174,178,181,181,181,176,148,142,149,149,147,148,150,152,150,150,151,150,144,144,141,146,145,145,142,152,144,142,140,138,142,139,139,137,141,141,143,142,139,142,142,144,141,140,139,144,139,140,137,141,143,153,140,142,142,140,143,142,141,139,140,140,135,139,141,143,140,140,140,139,135,138,137,136,134,145,137];

function weekActivities(mon) {
  return [{
    id: 'i219511449', type: 'Ride', name: 'Recovery + sft', start_date_local: `${iso(mon)}T16:16:00`, source: 'GARMIN_CONNECT',
    moving_time: 3600, elapsed_time: 3650, distance: 31000, icu_training_load: 38, icu_intensity: 61, icu_ftp: FTP,
    icu_weighted_avg_watts: 177, icu_average_watts: 158, average_heartrate: 145, max_heartrate: 182, compliance: 100,
    paired_event_id: 1001, icu_variability_index: 1.12, icu_joules: 570000, decoupling: 12.6, icu_efficiency_factor: 1.22,
    icu_hrr: { hrr: 46 },
    icu_zone_times: [{ id: 'Z1', secs: 2640 }, { id: 'Z2', secs: 780 }, { id: 'Z3', secs: 0 }, { id: 'Z4', secs: 0 }, { id: 'Z5', secs: 180 }, { id: 'Z6', secs: 0 }, { id: 'Z7', secs: 0 }, { id: 'SS', secs: 0 }],
  }];
}

export async function fetchAthlete() {
  await sleep(150);
  return { id: 'i0', name: 'Demo', sportSettings: [
    { types: ['Ride', 'VirtualRide'], ftp: FTP, lthr: 165, max_hr: 190, power_zones: [55, 75, 90, 105, 120, 150, 999] },
    { types: ['Run'], ftp: null, lthr: 170, max_hr: 192, threshold_pace: 3.7 },
  ] };
}

const thisMon = () => mondayOf(new Date());

export async function fetchEvents(_c, oldest) {
  await sleep(250);
  return iso(thisMon()) === oldest ? weekEvents(thisMon()) : [];
}

export async function fetchActivities(_c, oldest) {
  await sleep(250);
  return iso(thisMon()) === oldest ? weekActivities(thisMon()) : [];
}

export async function fetchStreams() {
  await sleep(300);
  const n = 3650;
  const time = [], watts = [], hr = [];
  for (let i = 0; i < n; i++) {
    const f = (i / n) * (PWR.length - 1);
    const j = Math.floor(f);
    const p = PWR[j] + (PWR[Math.min(j + 1, PWR.length - 1)] - PWR[j]) * (f - j);
    const fh = (i / n) * (HR.length - 1), k = Math.floor(fh);
    time.push(i);
    watts.push(Math.max(0, Math.round(p + Math.sin(i * 0.7) * 6)));
    hr.push(Math.round(HR[k] + (HR[Math.min(k + 1, HR.length - 1)] - HR[k]) * (fh - k)));
  }
  return [{ type: 'time', data: time }, { type: 'watts', data: watts }, { type: 'heartrate', data: hr }];
}

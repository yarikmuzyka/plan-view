export const DOW = ['Понеділок', 'Вівторок', 'Середа', 'Четвер', 'Пʼятниця', 'Субота', 'Неділя'];
export const DOW_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];
export const MONTH_GEN = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'];
export const MONTH_SHORT = ['січ', 'лют', 'бер', 'квіт', 'трав', 'черв', 'лип', 'серп', 'вер', 'жовт', 'лист', 'груд'];

const pad = (n) => String(n).padStart(2, '0');

/** Local date -> 'YYYY-MM-DD' */
export const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** 'YYYY-MM-DD...' -> local Date at midnight */
export const parseDay = (s) => {
  const [y, m, d] = s.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

/** 0 = Monday ... 6 = Sunday */
export const dowIdx = (d) => (d.getDay() + 6) % 7;

export const mondayOf = (d) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); return addDays(x, -dowIdx(x)); };

export const isoWeek = (d) => {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t - y0) / 86400000 + 1) / 7);
};

export function weekTitle(mon) {
  const sun = addDays(mon, 6);
  if (mon.getMonth() === sun.getMonth()) return `${mon.getDate()} – ${sun.getDate()} ${MONTH_GEN[sun.getMonth()]}`;
  return `${mon.getDate()} ${MONTH_SHORT[mon.getMonth()]} – ${sun.getDate()} ${MONTH_SHORT[sun.getMonth()]}`;
}

/** seconds -> '1h05m' */
export const hm = (sec) => {
  const m = Math.round((sec || 0) / 60);
  return `${Math.floor(m / 60)}h${pad(m % 60)}m`;
};

/** seconds -> '1:05' (h:mm) */
export const clock = (sec) => {
  const m = Math.round((sec || 0) / 60);
  return `${Math.floor(m / 60)}:${pad(m % 60)}`;
};

/** seconds -> '12 хв' or '45 с' or '1 год 10 хв' */
export const stepDur = (sec) => {
  if (sec < 60) return `${Math.round(sec)} с`;
  const m = Math.floor(sec / 60), s = Math.round(sec % 60);
  if (m >= 60) return `${Math.floor(m / 60)} год${m % 60 ? ' ' + (m % 60) + ' хв' : ''}`;
  return s ? `${m}:${pad(s)}` : `${m} хв`;
};

/** seconds -> '12m30s' */
export const ms = (sec) => {
  const m = Math.floor(sec / 60), s = Math.round(sec % 60);
  return `${m}m${s ? pad(s) + 's' : ''}`;
};

/** 'YYYY-MM-DDTHH:MM:SS' -> 'HH:MM' */
export const timeOf = (s) => (s && s.length >= 16 ? s.slice(11, 16) : '');

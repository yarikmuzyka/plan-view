import { useRef } from 'preact/hooks';
import { Chevron, Check, SportIcon } from './icons.jsx';
import { StepChart } from './Chart.jsx';
import { hm, weekTitle, isoWeek } from '../dates.js';
import { ctxFor, flattenSteps, downsample, startTime } from '../model.js';

export const compColor = (c) => (c >= 80 ? '#15803d' : c >= 50 ? '#b45309' : '#b4234a');

const CAT_LABEL = {
  RACE_A: 'Старт A', RACE_B: 'Старт B', RACE_C: 'Старт C', HOLIDAY: 'Відпустка', SICK: 'Хвороба', INJURED: 'Травма',
  FITNESS_DAYS: 'Фітнес', SET_EFTP: 'eFTP', PLAN: 'План',
};

function PlannedCard({ ev, athlete, past, onOpen }) {
  const ctx = ctxFor(athlete, ev.type);
  const segs = flattenSteps(ev.workout_doc?.steps, ctx);
  const total = segs.reduce((a, g) => a + g.dur, 0);
  const maxPct = Math.max(105, ...segs.map((g) => Math.max(g.lo, g.hi)));
  const dur = ev.moving_time || ev.workout_doc?.duration || total;
  const bits = [];
  if (ev.icu_training_load != null) bits.push(<>TSS <b>{Math.round(ev.icu_training_load)}</b></>);
  if (ev.icu_intensity) bits.push(<>{Math.round(ev.icu_intensity)}%</>);
  if (startTime(ev.start_date_local) && startTime(ev.start_date_local) !== '00:00') bits.push(<>{startTime(ev.start_date_local)}</>);
  return (
    <button class={'card' + (past ? ' past' : '')} onClick={onOpen}>
      <div class="card-head">
        <SportIcon type={ev.type} />
        <div class="card-name">{ev.name || 'Тренування'}</div>
        {dur ? <div class="card-dur">{hm(dur)}</div> : null}
      </div>
      <div class="card-sub">
        {bits.map((b, i) => <>{i ? ' · ' : ''}{b}</>)}
        {past && <span class="tag">не виконано</span>}
      </div>
      {segs.length ? <StepChart className="card-chart" segs={segs} total={total} maxPct={maxPct} height={40} />
        : ev.description ? <div class="card-desc">{ev.description}</div> : null}
    </button>
  );
}

function DoneCard({ a, ev, athlete, stream, onOpen }) {
  const ctx = ctxFor(athlete, a.type, a.icu_ftp);
  const segs = ev ? flattenSteps(ev.workout_doc?.steps, ctx) : [];
  const planDur = segs.reduce((x, g) => x + g.dur, 0);
  const dur = stream?.dur || a.elapsed_time || a.moving_time || 0;
  const total = Math.max(planDur, dur) || 1;
  const lines = [];
  if (stream?.w?.length && ctx.ftp) lines.push({ values: downsample(stream.w, 120), dur, toPct: (v) => (v / ctx.ftp) * 100, color: '#3b2a8f' });
  else if (stream?.h?.length) lines.push({ values: downsample(stream.h, 120), dur, range: [60, 200], color: '#d6334f' });
  const showChart = segs.length || lines.length;
  const np = a.icu_weighted_avg_watts;
  const comp = ev && a.compliance != null ? Math.round(a.compliance) : null;
  return (
    <button class="card" onClick={onOpen}>
      <div class="card-head">
        <SportIcon type={a.type} />
        <div class="card-name">{a.name || 'Активність'}</div>
        <div class="card-dur">{hm(a.moving_time)}</div>
      </div>
      <div class="card-sub stats">
        {a.average_heartrate ? <span class="hr">{Math.round(a.average_heartrate)} bpm</span> : null}
        {np ? <span class="pw">{Math.round(np)} W</span> : null}
        {a.icu_training_load != null ? <span>TSS <b>{Math.round(a.icu_training_load)}</b></span> : null}
        {a.distance ? <span>{(a.distance / 1000).toFixed(1)} km</span> : null}
      </div>
      {showChart ? (
        <StepChart className="card-chart" segs={segs} total={total} maxPct={120} height={40} fade={0.35} lines={lines} />
      ) : null}
      <div class="card-foot">
        {comp != null ? (
          <span class="comp" style={{ color: compColor(comp) }}><Check color={compColor(comp)} />{comp}%</span>
        ) : (
          <span class="comp" style={{ color: '#15803d' }}><Check />Виконано</span>
        )}
        {ev ? <span class="plan-link">План: {ev.name} ›</span> : <span class="plan-link">без плану</span>}
      </div>
    </button>
  );
}

function OtherCard({ ev }) {
  return (
    <div class="card other">
      <div class="card-head">
        <SportIcon kind={/RACE/.test(ev.category) ? 'flag' : 'note'} color="#4b5260" />
        <div class="card-name">{ev.name || CAT_LABEL[ev.category] || ev.category}</div>
        <div class="card-cat">{CAT_LABEL[ev.category] || ''}</div>
      </div>
      {ev.description ? <div class="card-desc">{ev.description}</div> : null}
    </div>
  );
}

export function Week({ mon, week, athlete, streams, todayIso, loading, error, onPrev, onNext, onToday, onOpen, onDisconnect, isCurrent }) {
  const touch = useRef(null);
  const onTouchStart = (e) => { const t = e.touches[0]; touch.current = { x: t.clientX, y: t.clientY }; };
  const onTouchEnd = (e) => {
    const s = touch.current; touch.current = null;
    if (!s) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - s.x, dy = t.clientY - s.y;
    if (Math.abs(dx) > 70 && Math.abs(dy) < 50) (dx > 0 ? onPrev : onNext)();
  };

  const note = week?.notes?.[0];
  const pct = week && week.plan.tss ? Math.min(100, (week.done.tss / week.plan.tss) * 100) : 0;

  return (
    <div class="week" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <header class="bar">
        <button class="icon-btn" aria-label="Попередній тиждень" onClick={onPrev}><Chevron dir="left" /></button>
        <button class="week-title" onClick={onToday} aria-label="До поточного тижня">
          <div class="t">{weekTitle(mon)}</div>
          <div class="s">{isCurrent ? 'Цей тиждень · ' : ''}тиждень {isoWeek(mon)}{loading ? ' · оновлюю…' : ''}</div>
        </button>
        <button class="icon-btn" aria-label="Наступний тиждень" onClick={onNext}><Chevron dir="right" /></button>
      </header>

      {error && <div class="banner" role="alert">{error}</div>}

      {!week ? (
        <div class="empty">{loading ? 'Завантажую тиждень…' : ''}</div>
      ) : (
        <div class="list">
          <div class="summary">
            {note && <div class="summary-note">{note.name}</div>}
            <div class="summary-row">
              <span>TSS <b>{week.done.tss}</b> / {week.plan.tss}</span>
              <span>Час <b>{hm(week.done.time)}</b> / {hm(week.plan.time)}</span>
            </div>
            <div class="progress"><div style={{ width: pct + '%' }} /></div>
            {week.notes.slice(1).map((n) => <div class="summary-extra">{n.name}</div>)}
          </div>

          {week.days.map((day) => (
            <section class="day">
              <div class="day-head">
                <div class={'day-label' + (day.isToday ? ' today' : '')}>{day.label}</div>
                <div class="day-tss">{day.tss ? 'TSS ' + Math.round(day.tss) : ''}</div>
              </div>
              {day.notes.map((n) => <div class="day-note">{n.name}{n.description ? ' — ' + n.description : ''}</div>)}
              {!day.items.length && <div class="rest">Відпочинок</div>}
              {day.items.map((it) =>
                it.kind === 'done' ? <DoneCard a={it.a} ev={it.ev} athlete={athlete} stream={streams[it.a.id]} onOpen={() => onOpen({ kind: 'a', id: it.a.id })} />
                  : it.kind === 'plan' ? <PlannedCard ev={it.ev} athlete={athlete} past={day.iso < todayIso} onOpen={() => onOpen({ kind: 'e', id: it.ev.id })} />
                    : <OtherCard ev={it.ev} />
              )}
            </section>
          ))}
          <button class="link-btn" onClick={onDisconnect}>Відключити intervals.icu</button>
        </div>
      )}
    </div>
  );
}

import { useRef } from 'preact/hooks';
import { Chevron, Check } from './icons.jsx';
import { StepChart } from './Chart.jsx';
import { compColor } from './Week.jsx';
import { hm, clock, ms, stepDur, parseDay, DOW, MONTH_GEN, dowIdx, timeOf } from '../dates.js';
import { ctxFor, flattenSteps, stepRows, planMetrics, downsample, ZC } from '../model.js';

const r0 = (v) => (v == null ? '—' : String(Math.round(v)));
const fx = (v, n) => (v == null ? '—' : Number(v).toFixed(n));

function whenLine(start, extra) {
  if (!start) return '';
  const d = parseDay(start);
  const t = timeOf(start);
  return `${DOW[dowIdx(d)]}, ${d.getDate()} ${MONTH_GEN[d.getMonth()]}${t && t !== '00:00' ? ' · ' + t : ''}${extra ? ' · ' + extra : ''}`;
}

function Stats({ items }) {
  return <div class="stats3">{items.map((s) => <div class="tile"><div class="k">{s.k}</div><div class="v">{s.v}</div></div>)}</div>;
}

function Metrics({ items }) {
  return <div class="metrics">{items.map((m) => <div class="tile c"><div class="k">{m.k}</div><div class="v">{m.v}</div></div>)}</div>;
}

function Zones({ secs }) {
  const total = secs.reduce((a, b) => a + b, 0);
  if (!total) return null;
  const max = Math.max(...secs);
  return (
    <div class="panel">
      <div class="panel-title">Час у зонах</div>
      {secs.map((t, i) => (t > 0 ? (
        <div class="zone">
          <span class="zn">Z{i + 1}</span>
          <div class="zbar"><div style={{ width: (t / max) * 100 + '%', background: ZC[i] }} /></div>
          <span class="zt">{ms(t)}</span>
          <span class="zp">{((t / total) * 100).toFixed(1)}%</span>
        </div>
      ) : null))}
    </div>
  );
}

function Steps({ rows, title }) {
  if (!rows.length) return null;
  return (
    <div class="panel steps">
      <div class="panel-title">{title}</div>
      {rows.map((r) => (r.group ? <div class="step-group">{r.label}</div> : (
        <div class={'step' + (r.inner ? ' inner' : '')}>
          <span class="sw" style={{ background: r.color }} />
          <span class="sd">{r.distance ? (r.distance >= 1000 ? (r.distance / 1000).toFixed(1) + ' км' : r.distance + ' м') : stepDur(r.dur)}</span>
          <span class="st">{r.target}</span>
          <span class="sk">{r.kind}</span>
        </div>
      )))}
    </div>
  );
}

/** The big chart with y ticks in watts and x labels in h:mm. */
function BigChart({ ctx, segs, total, fade, lines, legend, title }) {
  const maxSeg = Math.max(0, ...segs.map((g) => Math.max(g.lo, g.hi)));
  const maxPct = Math.max(120, maxSeg * 1.08);
  const ticks = ctx.ftp ? [100, 200, 300, 400, 500, 600].filter((w) => (w / ctx.ftp) * 100 < maxPct * 0.97) : [];
  return (
    <div class="panel chart">
      <div class="chart-top">
        <div class="panel-title">{title}</div>
        {legend}
      </div>
      <div class="chart-body">
        <div class="yax">{ticks.map((w) => <div style={{ bottom: ((w / ctx.ftp) * 100 / maxPct) * 100 + '%' }}>{w}</div>)}</div>
        <div class="plot">
          {ticks.map((w) => <div class="grid" style={{ bottom: ((w / ctx.ftp) * 100 / maxPct) * 100 + '%' }} />)}
          <StepChart className="big" segs={segs} total={total} maxPct={maxPct} height={150} fade={fade} lines={lines} ftpPct={ctx.ftp && segs.length ? 100 : null} />
        </div>
      </div>
      <div class="xax">{[0, 0.25, 0.5, 0.75, 1].map((f) => <span>{clock(total * f)}</span>)}</div>
    </div>
  );
}

function Header({ onBack, backLabel }) {
  return (
    <header class="bar detail-bar">
      <button class="back" onClick={onBack}><Chevron dir="left" />{backLabel}</button>
    </header>
  );
}

function PlannedDetail({ ev, athlete }) {
  const ctx = ctxFor(athlete, ev.type);
  const segs = flattenSteps(ev.workout_doc?.steps, ctx);
  const total = segs.reduce((a, g) => a + g.dur, 0);
  const pm = planMetrics(segs, ctx.ftp, ctx.zones);
  const power = segs.some((g) => g.wlo != null);
  const rows = stepRows(ev.workout_doc?.steps, ctx);
  return (
    <>
      <div>
        <div class="d-name">{ev.name}</div>
        <div class="d-when">{whenLine(ev.start_date_local)}</div>
      </div>
      <Stats items={[
        { k: 'Тривалість', v: hm(ev.moving_time || total) },
        { k: 'TSS', v: r0(ev.icu_training_load) },
        { k: 'Інтенсивність', v: ev.icu_intensity ? Math.round(ev.icu_intensity) + '%' : '—' },
      ]} />
      {segs.length ? (
        <BigChart ctx={ctx} segs={segs} total={total} fade={1} lines={[]} title={power ? 'Потужність' : 'Інтенсивність'}
          legend={ctx.ftp && power ? <div class="legend">FTP {ctx.ftp} W</div> : null} />
      ) : null}
      {segs.length ? <Zones secs={pm.zt} /> : null}
      {power && pm.np ? (
        <Metrics items={[
          { k: 'NP', v: Math.round(pm.np) + ' W' }, { k: 'Середня', v: Math.round(pm.avg) + ' W' },
          { k: 'VI', v: pm.vi.toFixed(2) }, { k: 'Робота', v: Math.round(pm.kj) + ' kJ' },
        ]} />
      ) : null}
      <Steps rows={rows} title={'Кроки' + (ctx.ftp && power ? ' · FTP ' + ctx.ftp + ' W' : '')} />
      {ev.description && !rows.length ? <div class="panel desc">{ev.description}</div> : null}
    </>
  );
}

function DoneDetail({ a, ev, athlete, stream, onOpenPlan }) {
  const ctx = ctxFor(athlete, a.type, a.icu_ftp);
  const segs = ev ? flattenSteps(ev.workout_doc?.steps, ctx) : [];
  const planDur = segs.reduce((x, g) => x + g.dur, 0);
  const dur = stream?.dur || a.elapsed_time || a.moving_time || 0;
  const total = Math.max(planDur, dur) || 1;
  const lines = [];
  const hasW = stream?.w?.length && ctx.ftp;
  if (stream?.h?.length) lines.push({ values: downsample(stream.h, 300), dur, range: [60, 200], color: '#d6334f', width: 1.4 });
  if (hasW) lines.push({ values: downsample(stream.w, 300), dur, toPct: (v) => (v / ctx.ftp) * 100, color: '#3b2a8f', width: 1.8 });
  const comp = ev && a.compliance != null ? Math.round(a.compliance) : null;
  const zt = (a.icu_zone_times || []).filter((z) => /^Z\d$/.test(z.id)).map((z) => z.secs);
  const hrz = a.icu_hr_zone_times || [];
  const rows = ev ? stepRows(ev.workout_doc?.steps, ctx) : [];
  const strava = a.source === 'STRAVA' && !a.moving_time;

  return (
    <>
      <div>
        <div class="d-name">{a.name || 'Активність'}</div>
        <div class="d-when">{whenLine(a.start_date_local, a.distance ? (a.distance / 1000).toFixed(1) + ' km' : '')}</div>
      </div>
      {strava ? <div class="banner">Ця активність прийшла зі Strava, тож intervals.icu не віддає її дані стороннім застосункам.</div> : null}
      <div class="done-badge" style={comp != null ? { color: comp >= 80 ? '#14532d' : compColor(comp) } : null}>
        <Check size={18} color={comp != null ? compColor(comp) : '#15803d'} />
        {comp != null ? `Виконано · ${comp}% від плану` : 'Виконано'}
      </div>
      <Stats items={[
        { k: 'Тривалість', v: hm(a.moving_time) },
        { k: 'TSS', v: r0(a.icu_training_load) },
        { k: 'Інтенсивність', v: a.icu_intensity ? Math.round(a.icu_intensity) + '%' : '—' },
      ]} />
      {segs.length || lines.length ? (
        <BigChart ctx={ctx} segs={segs} total={total} fade={0.35} lines={lines} title={hasW ? 'Потужність' : 'Пульс'}
          legend={
            <div class="legend">
              {segs.length ? <span><i class="lg-block" />план</span> : null}
              {hasW ? <span><i class="lg-line" style={{ background: '#3b2a8f' }} />факт</span> : null}
              {stream?.h?.length ? <span><i class="lg-line" style={{ background: '#d6334f' }} />пульс</span> : null}
            </div>
          } />
      ) : stream === undefined ? <div class="panel muted">Завантажую графік…</div> : null}
      {zt.length ? <Zones secs={zt} /> : hrz.length ? <Zones secs={hrz} /> : null}
      <Metrics items={[
        { k: 'NP', v: a.icu_weighted_avg_watts ? Math.round(a.icu_weighted_avg_watts) + ' W' : '—' },
        { k: 'Середня', v: a.icu_average_watts ? Math.round(a.icu_average_watts) + ' W' : '—' },
        { k: 'VI', v: fx(a.icu_variability_index, 2) },
        { k: 'Робота', v: a.icu_joules ? Math.round(a.icu_joules / 1000) + ' kJ' : '—' },
        { k: 'Пульс', v: a.average_heartrate ? `${Math.round(a.average_heartrate)}/${r0(a.max_heartrate)}` : '—' },
        { k: 'Decoupling', v: a.decoupling != null ? fx(a.decoupling, 1) + '%' : '—' },
        { k: 'EF', v: fx(a.icu_efficiency_factor, 2) },
        { k: 'HRRc', v: r0(a.icu_hrr?.hrr) },
      ]} />
      <Steps rows={rows} title={'Заплановані кроки' + (ctx.ftp && segs.some((g) => g.wlo != null) ? ' · FTP ' + ctx.ftp + ' W' : '')} />
      {ev ? (
        <button class="panel plan-card" onClick={onOpenPlan}>
          <div>
            <div class="k">Заплановане тренування</div>
            <div class="v">{ev.name}{ev.icu_training_load != null ? ' · TSS ' + Math.round(ev.icu_training_load) : ''}{ev.moving_time ? ' · ' + hm(ev.moving_time) : ''}</div>
          </div>
          <Chevron dir="right" color="#5d6470" size={18} />
        </button>
      ) : null}
    </>
  );
}

export function Detail({ open, find, athlete, streams, onBack, onOpen, backLabel }) {
  const touch = useRef(null);
  const onTouchStart = (e) => { const t = e.touches[0]; touch.current = t.clientX < 40 ? { x: t.clientX, y: t.clientY } : null; };
  const onTouchEnd = (e) => {
    const s = touch.current; touch.current = null;
    if (!s) return;
    const t = e.changedTouches[0];
    if (t.clientX - s.x > 80 && Math.abs(t.clientY - s.y) < 60) onBack();
  };

  let body = null;
  if (open?.kind === 'a') {
    const hit = find.activity(open.id);
    if (hit) body = <DoneDetail a={hit.a} ev={hit.ev} athlete={athlete} stream={streams[hit.a.id]} onOpenPlan={() => onOpen({ kind: 'e', id: hit.ev.id })} />;
  } else if (open?.kind === 'e') {
    const ev = find.event(open.id);
    if (ev) body = <PlannedDetail ev={ev} athlete={athlete} />;
  }

  return (
    <div class="detail" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <Header onBack={onBack} backLabel={backLabel} />
      <div class="detail-body">{body || <div class="empty">Не знайшов це тренування.</div>}</div>
    </div>
  );
}

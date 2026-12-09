// SVG step chart: planned blocks (optionally faded) with actual lines on top.
const VW = 1000;

/**
 * segs: [{ t0, dur, lo, hi, ramp, color }] in % of threshold
 * total: seconds on the x axis
 * maxPct: top of the y axis in % of threshold
 * lines: [{ values, dur, toPct?, range?, color, width }]
 *   values sampled evenly over `dur` seconds; mapped by toPct (-> % of threshold) or by range [min,max] onto full height
 */
export function StepChart({ segs = [], total, maxPct, height, fade = 1, lines = [], ftpPct, className }) {
  const H = height;
  const y = (p) => H - (Math.max(0, Math.min(p, maxPct)) / maxPct) * H;
  const x = (t) => (t / total) * VW;
  const gap = segs.length > 60 ? 0.6 : 2;
  return (
    <svg class={className} viewBox={`0 0 ${VW} ${H}`} preserveAspectRatio="none" aria-hidden="true" style={{ height: H + 'px' }}>
      <g opacity={fade}>
        {segs.map((g) => {
          const x0 = x(g.t0), x1 = Math.max(x0 + 0.8, x(g.t0 + g.dur) - gap);
          const pts = `${x0},${H} ${x0},${y(g.ramp ? g.lo : (g.lo + g.hi) / 2)} ${x1},${y(g.ramp ? g.hi : (g.lo + g.hi) / 2)} ${x1},${H}`;
          return <polygon points={pts} fill={g.color} />;
        })}
      </g>
      {ftpPct ? <line x1="0" x2={VW} y1={y(ftpPct)} y2={y(ftpPct)} stroke="#6b7280" stroke-width="1.5" stroke-dasharray="6 5" vector-effect="non-scaling-stroke" /> : null}
      {lines.map((l) => {
        const n = l.values.length;
        if (n < 2) return null;
        const span = x(l.dur);
        const map = l.toPct ? (v) => y(l.toPct(v)) : (v) => H - ((v - l.range[0]) / (l.range[1] - l.range[0])) * H;
        let d = '';
        l.values.forEach((v, i) => {
          if (v == null) return;
          d += `${d ? ' ' : ''}${((i / (n - 1)) * span).toFixed(1)},${Math.max(0, Math.min(H, map(v))).toFixed(1)}`;
        });
        return <polyline points={d} fill="none" stroke={l.color} stroke-width={l.width || 1.6} stroke-linejoin="round" vector-effect="non-scaling-stroke" />;
      })}
    </svg>
  );
}

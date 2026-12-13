import { fmtDate, startOfToday } from '../data'
import { t } from '../i18n'

// chart geometry and colours follow the Stitch SVGs
const C = { grid: '#C7D0C8', urgent: '#BA1A1A', bar: '#C7D0C8', zero: '#E2E7E0', saved: '#8FB7A0', now: '#005131', ink: '#181D19', muted: '#49544C' }
const MONO = 'Spline Sans Mono, monospace'

const SIZES = {
  mobile: { w: 320, h: 116, base: 94, top: 18, bw: 16, x0: 4, step: 23, font: 10, lines: [22, 58] },
  desktop: { w: 520, h: 180, base: 150, top: 24, bw: 24, x0: 8, step: 36, font: 11, lines: [30, 90] },
}

// value at cost expiring on each of the next 14 days
export function Runway({ days, variant = 'mobile' }) {
  const g = SIZES[variant]
  const max = Math.max(...days.map((d) => d.value), 1)
  const today = startOfToday()
  const label = (i) => {
    if (i === 0) return t('stamp.today')
    const d = new Date(today)
    d.setDate(d.getDate() + i)
    return variant === 'desktop' ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : String(d.getDate())
  }
  return (
    <svg viewBox={`0 0 ${g.w} ${g.h}`} className="w-full h-auto block" role="img" aria-label={t('runway.aria')} dir="ltr">
      {g.lines.map((y) => <line key={y} x1="0" y1={y} x2={g.w} y2={y} stroke={C.grid} strokeDasharray="2 3" strokeWidth="1" />)}
      <line x1="0" y1={g.base} x2={g.w} y2={g.base} stroke={C.grid} strokeWidth="1" />
      {days.map((d) => {
        const x = g.x0 + d.i * g.step
        const h = d.value ? Math.max(8, (d.value / max) * (g.base - g.top)) : 6
        const fill = !d.value ? C.zero : d.i <= 3 ? C.urgent : C.bar
        return (
          <rect key={d.i} x={x} y={g.base - h} width={g.bw} height={h} rx={variant === 'desktop' ? 4 : 3} fill={fill}>
            <title>{`${label(d.i)}: Rs ${Math.round(d.value).toLocaleString('en-PK')}`}</title>
          </rect>
        )
      })}
      {[0, 3, 6, 9, 12].map((i) => (
        <text key={i} x={g.x0 + i * g.step + g.bw / 2} y={g.h - 6} textAnchor="middle" fontFamily={MONO} fontSize={g.font} fill={i === 0 ? C.ink : C.muted} fontWeight={i === 0 ? 600 : 400}>
          {label(i)}
        </text>
      ))}
    </svg>
  )
}

// saved (recovered + returned) vs written off, per month
export function SavedChart({ rows, variant = 'mobile' }) {
  const d = variant === 'desktop'
  const W = d ? 480 : 320, base = d ? 150 : 110, top = d ? 20 : 18, bw = d ? 20 : 14, step = W / rows.length
  const max = Math.max(...rows.flatMap((r) => [r.saved, r.wasted]), 1)
  return (
    <svg viewBox={`0 0 ${W} ${d ? 180 : 140}`} className="w-full h-auto block" role="img" aria-label={t('reports.chartAria')} dir="ltr">
      <line x1="0" y1={top + 2} x2={W} y2={top + 2} stroke={C.grid} strokeDasharray="2 3" />
      <line x1="0" y1={(top + base) / 2} x2={W} y2={(top + base) / 2} stroke={C.grid} strokeDasharray="2 3" />
      <line x1="0" y1={base} x2={W} y2={base} stroke={C.grid} />
      {rows.map((r, i) => {
        const cx = step * i + step / 2
        const hs = Math.max(4, (r.saved / max) * (base - top))
        const hw = Math.max(4, (r.wasted / max) * (base - top))
        const last = i === rows.length - 1
        return (
          <g key={i}>
            <rect x={cx - bw - 1} y={base - hs} width={bw} height={hs} rx="3" fill={last ? C.now : C.saved}><title>{`${r.month}: Rs ${Math.round(r.saved).toLocaleString('en-PK')}`}</title></rect>
            <rect x={cx + 1} y={base - hw} width={bw} height={hw} rx="3" fill={C.bar}><title>{`${r.month}: Rs ${Math.round(r.wasted).toLocaleString('en-PK')}`}</title></rect>
            <text x={cx} y={base + 18} textAnchor="middle" fontFamily={MONO} fontSize={d ? 11 : 10} fill={last ? C.ink : C.muted} fontWeight={last ? 600 : 400}>{r.month}</text>
          </g>
        )
      })}
    </svg>
  )
}

// sales per day for the last 7 days
export function DailyChart({ rows, variant = 'mobile' }) {
  const d = variant === 'desktop'
  const W = d ? 480 : 320, base = d ? 150 : 110, top = d ? 20 : 18, step = W / rows.length, bw = d ? 36 : 24
  const max = Math.max(...rows.map((r) => r.revenue), 1)
  return (
    <svg viewBox={`0 0 ${W} ${d ? 180 : 140}`} className="w-full h-auto block" role="img" aria-label={t('rep.dailyAria')} dir="ltr">
      <line x1="0" y1={top + 2} x2={W} y2={top + 2} stroke={C.grid} strokeDasharray="2 3" />
      <line x1="0" y1={(top + base) / 2} x2={W} y2={(top + base) / 2} stroke={C.grid} strokeDasharray="2 3" />
      <line x1="0" y1={base} x2={W} y2={base} stroke={C.grid} />
      {rows.map((r, i) => {
        const cx = step * i + step / 2
        const h = r.revenue ? Math.max(6, (r.revenue / max) * (base - top)) : 4
        const last = i === rows.length - 1
        return (
          <g key={r.iso}>
            <rect x={cx - bw / 2} y={base - h} width={bw} height={h} rx="3" fill={!r.revenue ? C.zero : last ? C.now : C.saved}>
              <title>{t('rep.dailyTip', { d: fmtDate(r.iso, { weekday: 'short', day: 'numeric' }), rs: `Rs ${Math.round(r.revenue).toLocaleString('en-PK')}`, n: r.bills })}</title>
            </rect>
            <text x={cx} y={base + 18} textAnchor="middle" fontFamily={MONO} fontSize={d ? 11 : 10} fill={last ? C.ink : C.muted} fontWeight={last ? 600 : 400}>
              {last ? t('stamp.today') : fmtDate(r.iso, { weekday: 'short' })}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

// horizontal progress bar (Stitch "at risk by category")
export function Bar({ label, value, frac, color = 'bg-primary', thick }) {
  return (
    <div>
      <div className="flex justify-between gap-md text-body-md mb-xs">
        <span className="font-medium text-on-surface truncate">{label}</span>
        <span className="tabular-nums text-on-surface-variant shrink-0">{value}</span>
      </div>
      <div className={`${thick ? 'h-2.5' : 'h-2'} rounded-full bg-surface-container overflow-hidden`}>
        <div className={`h-full ${color} rounded-full`} style={{ width: `${Math.max(3, Math.min(100, frac * 100))}%` }} />
      </div>
    </div>
  )
}

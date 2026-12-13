import { useState } from 'react'
import { createPortal } from 'react-dom'
import { rs } from '../data'
import { t, isRTL, locale, getLang } from '../i18n'
import { useStore } from '../store'
import { Icon, Name } from './ui'

export const payLabel = (m) => t('pay.' + m)

const when = (iso) => new Date(iso).toLocaleString(locale(), { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })

export function partsNote(line) {
  const groups = new Map()
  for (const p of line.parts || []) {
    const k = `${p.unit}|${p.discountPct}`
    const g = groups.get(k) || { unit: p.unit, pct: p.discountPct, qty: 0 }
    g.qty += p.qty
    groups.set(k, g)
  }
  const list = [...groups.values()]
  if (!list.length) return t('rc.qtyAt', { q: line.qty, rs: rs(line.total / line.qty) })
  return list.map((g) => t('rc.qtyAt', { q: g.qty, rs: rs(g.unit) }) + (g.pct ? ` (${t('rc.off', { p: g.pct })})` : '')).join(' · ')
}

export function Receipt({ sale, shop }) {
  const saved = sale.markdown + sale.discount
  return (
    <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-xl flex flex-col gap-lg" aria-label={t('rc.no', { no: sale.no })}>
      <div className="text-center pb-md border-b border-outline-variant">
        <h3 className="font-title text-title-lg text-on-surface"><bdi>{shop.name}</bdi></h3>
        {shop.city && <p className="text-body-md text-on-surface-variant"><bdi>{shop.city}</bdi></p>}
        <div className="flex items-center justify-between gap-sm text-mono-sm font-mono text-on-surface-variant mt-md">
          <span dir="ltr">{sale.no}</span>
          <span>{when(sale.at)}</span>
        </div>
      </div>
      <div className="flex flex-col gap-md pb-md border-b border-outline-variant">
        {sale.lines.map((l) => (
          <div key={l.key} className="flex items-start justify-between gap-md">
            <div className="min-w-0">
              <p className="text-body-md font-medium text-on-surface"><Name>{l.name}</Name></p>
              <p className="font-label text-label-sm text-on-surface-variant tabular-nums">{partsNote(l)}</p>
            </div>
            <span className="font-mono text-mono-md text-on-surface tabular-nums shrink-0">{rs(l.total)}</span>
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-xs pb-md border-b border-outline-variant">
        <div className="flex justify-between text-body-md text-on-surface-variant">
          <span>{t('rc.items', { n: sale.units })}</span>
          <span className="tabular-nums">{rs(sale.listTotal)}</span>
        </div>
        {sale.markdown > 0 && (
          <div className="flex justify-between text-body-md text-primary">
            <span>{t('bill.markdown')}</span>
            <span className="tabular-nums">-{rs(sale.markdown)}</span>
          </div>
        )}
        {sale.discount > 0 && (
          <div className="flex justify-between text-body-md text-primary">
            <span>{t('s.bill.billDiscount')}{sale.discountRule?.type === 'pct' ? <bdi dir="ltr"> ({sale.discountRule.value}%)</bdi> : ''}</span>
            <span className="tabular-nums">-{rs(sale.discount)}</span>
          </div>
        )}
        <div className="flex justify-between items-baseline pt-sm">
          <span className="font-title text-title-lg text-on-surface">{t('bill.total')}</span>
          <span className="font-headline text-headline-lg text-on-surface tabular-nums">{rs(sale.total)}</span>
        </div>
        <p className="text-body-md text-on-surface-variant pt-xs">
          {t('rc.paidBy', { m: payLabel(sale.payment.method) })}
          {sale.payment.received != null && <span className="tabular-nums"> · {t('rc.received', { rs: rs(sale.payment.received) })} · {t('rc.change', { rs: rs(sale.payment.change) })}</span>}
        </p>
      </div>
      {saved > 0 && (
        <div className="rounded-md bg-secondary-container text-on-secondary-container py-sm px-md text-center font-label text-label-md">{t('s.rc.saved', { rs: rs(saved) })}</div>
      )}
      <p className="font-label text-label-md text-on-surface-variant text-center">{t('rc.thanks')} · {t('rc.powered')}</p>
    </section>
  )
}

export function receiptText(sale, shop) {
  const lines = [
    `*${shop.name}*${shop.city ? ` · ${shop.city}` : ''}`,
    `${t('rc.receipt')} ${sale.no} · ${when(sale.at)}`,
    '',
    ...sale.lines.map((l) => `${l.qty} × ${l.name} = ${rs(l.total)}`),
    '',
  ]
  if (sale.markdown > 0) lines.push(`${t('bill.markdown')}: −${rs(sale.markdown)}`)
  if (sale.discount > 0) lines.push(`${t('bill.discount')}: −${rs(sale.discount)}`)
  lines.push(`*${t('bill.total')}: ${rs(sale.total)}*`, t('rc.paidBy', { m: payLabel(sale.payment.method) }), '', t('rc.thanks'))
  return lines.join('\n')
}

// 03xx... / +92 3xx... -> 923xxxxxxxxx
export function waNumber(input) {
  const d = String(input || '').replace(/\D/g, '')
  if (/^03\d{9}$/.test(d)) return '92' + d.slice(1)
  if (/^923\d{9}$/.test(d)) return d
  if (/^3\d{9}$/.test(d)) return '92' + d
  return d.length >= 10 ? d : ''
}

async function saveImage(sale, shop) {
  try { await document.fonts?.ready } catch {}
  const rtl = isRTL()
  const ur = getLang() === 'ur'
  const W = 576, pad = 32, scale = 2
  const body = ur ? "'Noto Nastaliq Urdu', 'Instrument Sans Variable', serif" : "'Instrument Sans Variable', system-ui, sans-serif"
  const lh = ur ? 1.9 : 1.35

  const rows = []
  const add = (text, opts = {}) => rows.push({ text, size: 20, weight: 400, ...opts })
  add(shop.name, { size: 30, weight: 600, align: 'center' })
  if (shop.city) add(shop.city, { align: 'center', color: '#49544C' })
  add(`${sale.no} · ${when(sale.at)}`, { align: 'center', color: '#49544C', size: 18 })
  rows.push({ rule: true })
  for (const l of sale.lines) {
    add(l.name, { right: rs(l.total), weight: 500, latin: true })
    add(partsNote(l), { color: '#49544C', size: 17 })
    rows.push({ gap: 8 })
  }
  rows.push({ rule: true })
  add(t('rc.items', { n: sale.units }), { right: rs(sale.listTotal) })
  if (sale.markdown > 0) add(t('bill.markdown'), { right: '−' + rs(sale.markdown) })
  if (sale.discount > 0) add(t('bill.discount'), { right: '−' + rs(sale.discount) })
  add(t('bill.total'), { right: rs(sale.total), size: 28, weight: 600 })
  add(t('rc.paidBy', { m: payLabel(sale.payment.method) }), { color: '#49544C' })
  if (sale.payment.received != null) add(`${t('rc.received', { rs: rs(sale.payment.received) })} · ${t('rc.change', { rs: rs(sale.payment.change) })}`, { color: '#49544C', size: 18 })
  rows.push({ rule: true })
  if (sale.markdown + sale.discount > 0) add(t('rc.saved', { rs: rs(sale.markdown + sale.discount) }), { align: 'center', weight: 600, color: '#005131' })
  add(t('rc.thanks'), { align: 'center' })
  add(t('rc.powered'), { align: 'center', color: '#49544C', size: 16 })

  const height = rows.reduce((h, r) => h + (r.gap || (r.rule ? 24 : r.size * lh + 6)), pad * 2)
  const canvas = document.createElement('canvas')
  canvas.width = W * scale
  canvas.height = Math.ceil(height) * scale
  const ctx = canvas.getContext('2d')
  ctx.scale(scale, scale)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, W, height)
  ctx.textBaseline = 'middle'
  ctx.direction = rtl ? 'rtl' : 'ltr'
  const startX = rtl ? W - pad : pad
  const endX = rtl ? pad : W - pad

  let y = pad
  for (const r of rows) {
    if (r.gap) { y += r.gap; continue }
    if (r.rule) {
      ctx.strokeStyle = '#C7D0C8'
      ctx.setLineDash([4, 4])
      ctx.beginPath()
      ctx.moveTo(pad, y + 12)
      ctx.lineTo(W - pad, y + 12)
      ctx.stroke()
      ctx.setLineDash([])
      y += 24
      continue
    }
    const h = r.size * lh + 6
    const cy = y + h / 2
    ctx.font = `${r.weight} ${r.size}px ${r.latin ? "'Instrument Sans Variable', sans-serif" : body}`
    ctx.fillStyle = r.color || '#181D19'
    if (r.align === 'center') {
      ctx.textAlign = 'center'
      ctx.fillText(r.text, W / 2, cy, W - pad * 2)
    } else {
      ctx.textAlign = 'start'
      ctx.fillText(r.text, startX, cy, r.right ? W - pad * 2 - 150 : W - pad * 2)
      if (r.right) {
        ctx.font = `${r.weight} ${r.size}px ${body}`
        ctx.textAlign = 'end'
        ctx.fillText(r.right, endX, cy)
      }
    }
    y += h
  }

  const a = document.createElement('a')
  a.href = canvas.toDataURL('image/png')
  a.download = `receipt-${sale.no}.png`
  document.body.appendChild(a)
  a.click()
  a.remove()
  return true
}

export function ReceiptActions({ sale }) {
  const { state, notify } = useStore()
  const [phone, setPhone] = useState('')

  const waHref = `https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(receiptText(sale, state.shop))}`
  const save = () =>
    saveImage(sale, state.shop)
      .then(() => notify(t('rc.downloaded')))
      .catch(() => notify(t('rc.saveFailed')))
  const btn = 'min-h-[44px] rounded font-label text-label-md inline-flex items-center justify-center gap-xs'

  return (
    <div className="flex flex-col gap-sm">
      <label className="relative block">
        <span className="sr-only">{t('rc.phonePh')}</span>
        <Icon name="call" size={20} className="text-on-surface-variant absolute start-md top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="tel"
          inputMode="tel"
          dir="ltr"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder={t('rc.phonePh')}
          className="w-full min-h-[44px] ps-3xl pe-md rounded bg-surface-container-lowest border border-outline-variant text-body-md tabular-nums placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      </label>
      <div className="grid grid-cols-3 gap-sm">
        <a href={waHref} target="_blank" rel="noopener noreferrer" className={`${btn} bg-primary text-on-primary hover:bg-primary-container`}>
          <Icon name="share" size={18} /> WhatsApp
        </a>
        <button type="button" onClick={() => window.print()} className={`${btn} bg-surface-container-lowest border border-outline-variant text-on-surface hover:bg-surface-container`}>
          <Icon name="print" size={18} /> {t('rc.print')}
        </button>
        <button type="button" onClick={save} className={`${btn} bg-surface-container-lowest border border-outline-variant text-on-surface hover:bg-surface-container`}>
          <Icon name="image" size={18} /> {t('s.rc.save')}
        </button>
      </div>
      {createPortal(<div className="print-root" dir={isRTL() ? 'rtl' : 'ltr'}><Receipt sale={sale} shop={state.shop} /></div>, document.body)}
    </div>
  )
}

import { useState } from 'react'
import { useStore } from '../store'
import { rs, fmtDate, isoFromOffset } from '../data'
import { t, locale } from '../i18n'
import { Page, PageHeader, Chip, Tabs, Empty, back, go, cx } from '../components/ui'
import { payLabel } from '../components/Receipt'
import { since, stats, dayStats } from '../billing/analytics'

const PERIODS = [['today', 1], ['7', 7], ['30', 30]]
const PAY_TAG = {
  cash: 'bg-secondary-container text-on-secondary-container',
  jazzcash: 'bg-warning-container text-on-warning-container',
  easypaisa: 'bg-secondary-container text-on-secondary-container',
  card: 'bg-surface-container text-on-surface-variant',
}

export function Kpi({ label, value, tone = 'text-on-surface', note, noteTone = 'text-primary', big }) {
  return (
    <div className={cx('bg-surface-container-lowest border border-outline-variant rounded-lg p-lg', big && 'lg:p-xl')}>
      <span className="font-label text-label-md text-on-surface-variant block">{label}</span>
      <span className={cx('font-headline tabular-nums mt-xs block text-headline-md', big && 'lg:text-headline-lg', tone)}>{value}</span>
      {note && <span className={cx('font-label text-label-sm block', noteTone)}>{note}</span>}
    </div>
  )
}

export default function Sales() {
  const { state } = useStore()
  const [period, setPeriod] = useState('today')
  const [method, setMethod] = useState('all')
  const [limit, setLimit] = useState(40)
  const days = PERIODS.find((p) => p[0] === period)[1]
  const inPeriod = since(state.sales, days)
  const list = method === 'all' ? inPeriod : inPeriod.filter((s) => s.payment.method === method)
  const sum = stats(list)
  const today = dayStats(state.sales, 0)

  const groups = []
  for (const sale of list.slice(0, limit)) {
    if (groups.at(-1)?.date !== sale.date) groups.push({ date: sale.date, sales: [] })
    groups.at(-1).sales.push(sale)
  }
  const dayLabel = (iso) => (iso === isoFromOffset(0) ? t('sales.today') : iso === isoFromOffset(-1) ? t('sales.yesterday') : fmtDate(iso, { weekday: 'long', day: 'numeric', month: 'short' }))
  const time = (iso) => new Date(iso).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit', hour12: false })

  return (
    <Page
      header={
        <PageHeader
          onBack={() => back('/home')}
          sub={t('s.sales.sub', { n: today.bills, rs: rs(today.revenue) })}
          title={t('set.salesLink')}
          actions={<button onClick={() => go('/bill')} className="min-h-[40px] px-md rounded bg-primary text-on-primary font-label text-label-md inline-flex items-center hover:bg-primary-container">{t('home.newBill')}</button>}
        />
      }
      bodyClass="lg:max-w-4xl"
    >
      <Tabs value={period} onChange={(p) => { setPeriod(p); setLimit(40) }} options={PERIODS.map(([id]) => [id, t('sales.' + id)])} className="lg:max-w-md" />

      <div className="flex items-center gap-xs overflow-x-auto no-scrollbar">
        <Chip active={method === 'all'} onClick={() => setMethod('all')}>{t('filter.all')}</Chip>
        {['cash', 'jazzcash', 'easypaisa', 'card'].map((m) => (
          <Chip key={m} active={method === m} onClick={() => setMethod(m)}>{payLabel(m)}</Chip>
        ))}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-md">
        <Kpi label={t('sales.revenue')} value={rs(sum.revenue)} tone="text-primary" />
        <Kpi label={t('sales.profit')} value={rs(sum.profit)} note={t('sales.margin', { p: Math.round(sum.margin * 100) })} />
        <Kpi label={t('sales.bills')} value={sum.bills} />
        <Kpi label={t('sales.avg')} value={rs(sum.avg)} />
      </div>

      {groups.length ? groups.map((g) => (
        <section key={g.date} className="flex flex-col gap-sm">
          <h2 className="font-title text-title-md text-on-surface px-xs">{dayLabel(g.date)}</h2>
          <div className="bg-surface-container-lowest border border-outline-variant rounded-lg divide-y divide-outline-variant overflow-hidden">
            {g.sales.map((sale) => {
              const saved = sale.markdown + sale.discount
              const voice = sale.source === 'voice' || sale.source === 'mixed'
              return (
                <button key={sale.id} onClick={() => go(`/sale/${sale.id}`)} className="w-full flex items-center justify-between gap-md px-lg py-md hover:bg-surface-container-low text-start">
                  <div className="min-w-0">
                    <div className="flex items-center gap-sm flex-wrap">
                      <span className="font-mono text-mono-md text-on-surface" dir="ltr">{sale.no}</span>
                      <span className={cx('px-sm py-xs rounded-sm font-label text-label-sm', PAY_TAG[sale.payment.method])}>{payLabel(sale.payment.method)}</span>
                      {voice && <span className="px-sm py-xs rounded-sm font-label text-label-sm bg-primary/10 text-primary">{t('src.voice')}</span>}
                    </div>
                    <p className="text-body-md text-on-surface-variant mt-xs tabular-nums">
                      {t('rc.items', { n: sale.units })} · {time(sale.at)}
                      {sale.source === 'product' ? ` · ${t('src.product')}` : ''}
                      {sale.sample ? ` · ${t('sales.sample')}` : ''}
                    </p>
                  </div>
                  <div className="text-end shrink-0">
                    <span className="font-title text-title-lg text-on-surface tabular-nums block">{rs(sale.total)}</span>
                    {saved > 0 && <span className="font-label text-label-sm text-primary">{t('s.sales.saved', { rs: rs(saved) })}</span>}
                  </div>
                </button>
              )
            })}
          </div>
        </section>
      )) : <Empty title={t('sales.emptyT')} body={t('sales.emptyB')} icon="receipt_long" />}

      {list.length > limit && (
        <button onClick={() => setLimit((l) => l + 40)} className="min-h-[44px] rounded bg-surface-container-lowest border border-outline-variant font-label text-label-lg hover:bg-surface-container">{t('sales.more')}</button>
      )}
      {state.sales.some((s) => s.sample) && <p className="font-label text-label-md text-on-surface-variant text-center">{t('sales.hint')}</p>}
    </Page>
  )
}

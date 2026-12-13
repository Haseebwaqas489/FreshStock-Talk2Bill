import { useMemo, useState } from 'react'
import { useStore } from '../store'
import { rs, monthTotals, startOfToday, daysLeft, parseISO, monthLabel, CATEGORIES } from '../data'
import { t, cat, pcs } from '../i18n'
import { Page, PageHeader, Tabs, Name, back, go, cx } from '../components/ui'
import { SavedChart, DailyChart, Bar } from '../components/Charts'
import { Kpi } from './Sales'
import { payLabel } from '../components/Receipt'
import { buildProducts } from '../billing/catalog'
import { since, stats, dailySeries, topSellers, slowMovers, reorderSuggestions, paymentSplit } from '../billing/analytics'

const PAY_COLOR = { cash: 'bg-primary', jazzcash: 'bg-warning', easypaisa: 'bg-[#8FB7A0]', card: 'bg-outline-variant' }
const card = 'bg-surface-container-lowest border border-outline-variant rounded-lg p-xl flex flex-col gap-md'
const Legend = ({ items }) => (
  <div className="flex items-center gap-md text-label-sm text-on-surface-variant shrink-0">
    {items.map(([c, l]) => <span key={l} className="inline-flex items-center gap-xs"><span className={`w-2.5 h-2.5 rounded-sm inline-block ${c}`} /> {l}</span>)}
  </div>
)

function WasteReport() {
  const { state } = useStore()
  const m = monthTotals(state.events)
  const now = startOfToday()
  const label = (h) => (h.date ? monthLabel(parseISO(h.date)) : h.month)
  const rows = [
    ...state.history.map((h) => ({ month: label(h), saved: h.recovered + h.returned, wasted: h.wasted })),
    { month: monthLabel(now), saved: m.recovered + m.returned, wasted: m.wasted },
  ]
  const prev = state.history.at(-1)
  const rate = (w, s) => Math.round((w / (w + s || 1)) * 100)
  const rateNow = rate(m.wasted, m.recovered + m.returned)
  const ratePrev = rate(prev.wasted, prev.recovered + prev.returned)
  const prevName = label(prev)
  const change = rateNow === ratePrev ? t('reports.same', { m: prevName }) : rateNow < ratePrev ? t(ratePrev - rateNow === 1 ? 's.rep.lower1' : 's.rep.lower', { n: ratePrev - rateNow, m: prevName }) : t(rateNow - ratePrev === 1 ? 's.rep.higher1' : 's.rep.higher', { n: rateNow - ratePrev, m: prevName })

  const byCat = CATEGORIES.map((c) => ({
    c,
    v: state.items.filter((it) => it.category === c && it.qty > 0 && daysLeft(it.expiry) <= state.settings.nearDays).reduce((s, it) => s + it.cost * it.qty, 0),
  })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v)
  const catMax = Math.max(...byCat.map((x) => x.v), 1)
  const colors = ['bg-error', 'bg-primary', 'bg-warning']

  return (
    <>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-md lg:gap-lg">
        <Kpi big label={t('s.rep.recovered')} value={rs(m.recovered)} tone="text-primary" />
        <Kpi big label={t('s.rep.returned')} value={rs(m.returned)} />
        <Kpi big label={t('reports.writtenOff')} value={rs(m.wasted)} tone="text-error" />
        <Kpi big label={t('reports.wasteRate')} value={`${rateNow}%`} note={change} noteTone={rateNow <= ratePrev ? 'text-primary' : 'text-error'} />
      </div>
      <div className="flex flex-col gap-lg lg:grid lg:grid-cols-12 lg:items-stretch">
        <section className={cx(card, 'lg:col-span-7')}>
          <div className="flex items-start justify-between gap-sm">
            <div>
              <h2 className="font-title text-title-md lg:text-title-lg text-on-surface">{t('s.rep.savedVs')}</h2>
              <p className="text-body-md text-on-surface-variant">{t('s.rep.last6')}</p>
            </div>
            <Legend items={[['bg-primary', t('reports.saved')], ['bg-outline-variant', t('s.rep.lost')]]} />
          </div>
          <div className="lg:hidden"><SavedChart rows={rows} /></div>
          <div className="hidden lg:block"><SavedChart rows={rows} variant="desktop" /></div>
        </section>
        <section className={cx(card, 'lg:col-span-5 lg:gap-lg')}>
          <h2 className="font-title text-title-md lg:text-title-lg text-on-surface">{t('s.rep.atRiskCat')}</h2>
          <div className="flex flex-col gap-md lg:gap-lg">
            {byCat.length ? byCat.map((x, i) => (
              <button key={x.c} onClick={() => go('/stock?f=7')} className="text-start">
                <Bar label={cat(x.c)} value={rs(x.v)} frac={x.v / catMax} color={colors[i] || 'bg-outline'} />
              </button>
            )) : <p className="text-body-md text-on-surface-variant">{t('home.clear')}</p>}
          </div>
        </section>
      </div>
      <p className="font-label text-label-md text-on-surface-variant text-center">{t('reports.hint', { m: monthLabel(now, 'long') })}</p>
    </>
  )
}

function SalesReport() {
  const { state } = useStore()
  const products = useMemo(() => buildProducts(state.items), [state.items])
  const week = since(state.sales, 7)
  const sum = stats(week)
  const series = dailySeries(state.sales, 7)
  const best = topSellers(week, 5)
  const bestMax = Math.max(...best.map((b) => b.revenue), 1)
  const reorder = reorderSuggestions(products, state.sales).slice(0, 5)
  const slow = slowMovers(products, since(state.sales, 14), 4)
  const split = Object.entries(paymentSplit(week)).sort((a, b) => b[1] - a[1])
  const splitTotal = split.reduce((a, [, v]) => a + v, 0) || 1
  const listCls = 'bg-surface-container-lowest border border-outline-variant rounded-lg divide-y divide-outline-variant overflow-hidden'

  return (
    <>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-md lg:gap-lg">
        <Kpi big label={t('sales.revenue')} value={rs(sum.revenue)} tone="text-primary" note={t('rep.last7')} noteTone="text-on-surface-variant" />
        <Kpi big label={t('sales.profit')} value={rs(sum.profit)} note={t('sales.margin', { p: Math.round(sum.margin * 100) })} />
        <Kpi big label={t('sales.bills')} value={sum.bills} />
        <Kpi big label={t('sales.avg')} value={rs(sum.avg)} />
      </div>
      <div className="flex flex-col gap-lg lg:grid lg:grid-cols-12 lg:items-stretch">
        <section className={cx(card, 'lg:col-span-7')}>
          <div>
            <h2 className="font-title text-title-md lg:text-title-lg text-on-surface">{t('rep.daily')}</h2>
            <p className="text-body-md text-on-surface-variant">{t('rep.dailySub')}</p>
          </div>
          <div className="lg:hidden"><DailyChart rows={series} /></div>
          <div className="hidden lg:block"><DailyChart rows={series} variant="desktop" /></div>
        </section>
        <section className={cx(card, 'lg:col-span-5')}>
          <div>
            <h2 className="font-title text-title-md lg:text-title-lg text-on-surface">{t('rep.best')}</h2>
            <p className="text-body-md text-on-surface-variant">{t('rep.bestSub')}</p>
          </div>
          <div className="flex flex-col gap-md">
            {best.map((b, i) => <Bar key={b.key} label={<Name>{b.name}</Name>} value={`${rs(b.revenue)} · ${t('rep.soldN', { n: b.qty })}`} frac={b.revenue / bestMax} color={i === 0 ? 'bg-primary' : 'bg-[#8FB7A0]'} />)}
          </div>
        </section>
      </div>

      <div className="flex flex-col gap-lg lg:grid lg:grid-cols-2 lg:items-start">
        <section className="flex flex-col gap-sm">
          <h2 className="font-title text-title-md text-on-surface px-xs">{t('rep.reorder')}</h2>
          {reorder.length ? (
            <div className={listCls}>
              {reorder.map((r) => (
                <button key={r.p.key} onClick={() => go(`/item/${r.p.batches.at(-1).id}`)} className="w-full px-lg py-md hover:bg-surface-container-low text-start">
                  <p className="font-title text-title-md text-on-surface truncate"><Name>{r.p.name}</Name></p>
                  <p className="text-body-md text-on-surface-variant tabular-nums">
                    {r.p.available ? t('rep.reorderRow', { n: r.p.available, d: Math.max(0, Math.round(r.cover * 10) / 10), q: r.suggest }) : t('rep.reorderOut', { q: r.suggest })}
                  </p>
                </button>
              ))}
            </div>
          ) : <p className="bg-surface-container-lowest border border-outline-variant rounded-lg p-lg text-body-md text-on-surface-variant">{t('rep.reorderNone')}</p>}
          <p className="font-label text-label-md text-on-surface-variant px-xs">{t('rep.reorderSub')}</p>
        </section>
        {slow.length > 0 && (
          <section className="flex flex-col gap-sm">
            <h2 className="font-title text-title-md text-on-surface px-xs">{t('rep.slow')}</h2>
            <div className={listCls}>
              {slow.map((x) => (
                <button key={x.p.key} onClick={() => go(`/item/${x.p.batches.find((b) => b.qty > 0)?.id}`)} className="w-full flex items-center justify-between gap-md px-lg py-md hover:bg-surface-container-low text-start">
                  <div className="min-w-0">
                    <p className="font-title text-title-md text-on-surface truncate"><Name>{x.p.name}</Name></p>
                    <p className="text-body-md text-on-surface-variant tabular-nums">{t('rep.slowRow', { pcs: pcs(x.p.available), sold: x.qty })}</p>
                  </div>
                  <span className="font-title text-title-md tabular-nums shrink-0">{rs(x.value)}</span>
                </button>
              ))}
            </div>
            <p className="font-label text-label-md text-on-surface-variant px-xs">{t('rep.slowSub')}</p>
          </section>
        )}
      </div>

      {sum.revenue > 0 && (
        <section className={card}>
          <div>
            <h2 className="font-title text-title-md text-on-surface">{t('rep.pay')}</h2>
            <p className="text-body-md text-on-surface-variant">{t('rep.paySub')}</p>
          </div>
          <div className="flex gap-0.5 h-3 rounded-full overflow-hidden" dir="ltr">
            {split.map(([m, v]) => <span key={m} className={PAY_COLOR[m]} style={{ flex: v }} />)}
          </div>
          <div className="flex flex-wrap gap-x-lg gap-y-xs text-body-md text-on-surface-variant">
            {split.map(([m, v]) => (
              <span key={m} className="inline-flex items-center gap-xs"><span className={`w-2.5 h-2.5 rounded-sm ${PAY_COLOR[m]}`} />{payLabel(m)} <b className="text-on-surface tabular-nums">{Math.round((v / splitTotal) * 100)}%</b></span>
            ))}
          </div>
        </section>
      )}
      {state.sales.some((x) => x.sample) && <p className="font-label text-label-md text-on-surface-variant text-center">{t('sales.hint')}</p>}
    </>
  )
}

export default function Reports({ query }) {
  const [tab, setTab] = useState(query?.get('tab') === 'sales' ? 'sales' : 'waste')
  const now = startOfToday()
  const month = `${monthLabel(now, 'long')} ${now.getFullYear()}`
  const tabs = <Tabs value={tab} onChange={setTab} options={[['waste', t('s.rep.tabWaste')], ['sales', t('s.rep.tabSales')]]} />
  return (
    <Page
      header={
        <>
          <PageHeader className="lg:hidden" onBack={() => back('/home')} sub={t('home.reports')} title={month} />
          <PageHeader className="hidden lg:flex" sub={month} title={t('s.rep.title')} actions={<div className="w-[360px]">{tabs}</div>} />
        </>
      }
    >
      <div className="lg:hidden">{tabs}</div>
      {tab === 'waste' ? <WasteReport /> : <SalesReport />}
    </Page>
  )
}

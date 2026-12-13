import { useMemo } from 'react'
import { useStore } from '../store'
import { daysLeft, rs, suggestDiscount, startOfToday, monthTotals } from '../data'
import { t, shelf, pcs, locale } from '../i18n'
import { Page, PageHeader, Icon, IconButton, Button, Stamp, CatImg, Name, go } from '../components/ui'
import { Runway } from '../components/Charts'
import { dayStats } from '../billing/analytics'

function useRunway(items) {
  return useMemo(() => {
    const arr = Array.from({ length: 14 }, (_, i) => ({ i, value: 0 }))
    for (const it of items) {
      const d = daysLeft(it.expiry)
      if (it.qty > 0 && d >= 0 && d < 14) arr[d].value += it.cost * it.qty
    }
    return arr
  }, [items])
}

function ActRow({ it, desktop }) {
  const d = daysLeft(it.expiry)
  const sug = suggestDiscount(it)
  const meta = d < 0
    ? (desktop ? `${shelf(it.shelf)} · ${pcs(it.qty)}` : t('home.pull', { shelf: shelf(it.shelf), pcs: pcs(it.qty) }))
    : it.discount
      ? `${shelf(it.shelf)} · ${t('home.markedDown', { p: it.discount, pcs: pcs(it.qty) })}`
      : desktop ? `${shelf(it.shelf)} · ${pcs(it.qty)}` : `${shelf(it.shelf)} · ${pcs(it.qty)}${sug ? ` · ${t('s.home.suggest', { p: sug.pct })}` : ''}`
  return (
    <button onClick={() => go(`/item/${it.id}`)} className={desktop ? 'w-full py-md flex items-center gap-md hover:bg-surface-container-low rounded px-sm text-start' : 'w-full flex items-center gap-md px-lg py-md hover:bg-surface-container-low text-start'}>
      <CatImg category={it.category} className="w-10 h-10 rounded-md" />
      <div className="flex-1 min-w-0">
        <p className="font-title text-title-md text-on-surface truncate"><Name>{it.name}</Name></p>
        <p className="text-body-md text-on-surface-variant tabular-nums truncate">{meta}</p>
      </div>
      <Stamp expiry={it.expiry} />
    </button>
  )
}

export default function Home() {
  const { state } = useStore()
  const live = state.items.filter((it) => it.qty > 0)
  const { urgentDays, nearDays } = state.settings

  const expired = live.filter((it) => daysLeft(it.expiry) < 0)
  const inUrgent = live.filter((it) => { const d = daysLeft(it.expiry); return d >= 0 && d <= urgentDays })
  const inNear = live.filter((it) => { const d = daysLeft(it.expiry); return d >= 0 && d <= nearDays })
  const atRisk = inNear.reduce((s, it) => s + it.cost * it.qty, 0)
  const actToday = [...expired, ...inUrgent.filter((it) => daysLeft(it.expiry) <= 1)]
    .sort((a, b) => daysLeft(a.expiry) - daysLeft(b.expiry))
    .slice(0, 5)
  const runway = useRunway(state.items)
  const month = monthTotals(state.events)
  const saved = month.recovered + month.returned
  const today = dayStats(state.sales, 0)
  const now = startOfToday()
  const dayTitle = now.toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' })
  const dayLong = now.toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  const shopLine = [state.shop.name, state.shop.city].filter(Boolean).join(' · ')

  const header = (
    <>
      <PageHeader
        className="lg:hidden"
        sub={shopLine}
        title={dayTitle}
        actions={
          <>
            <IconButton icon="receipt_long" label={t('s.nav.sales')} onClick={() => go('/sales')} />
            <IconButton icon="settings" label={t('settings')} onClick={() => go('/settings')} />
          </>
        }
      />
      <PageHeader
        className="hidden lg:flex"
        sub={[dayLong, state.shop.city].filter(Boolean).join(' · ')}
        title={t('s.home.title')}
        actions={
          <>
            <Button kind="outline" icon="add" onClick={() => go('/add')}>{t('home.addStock')}</Button>
            <Button kind="primary" icon="mic" className="px-xl" onClick={() => go('/bill')}>{t('s.home.openPos')}</Button>
          </>
        }
      />
    </>
  )

  const actList = actToday.length ? actToday : null

  return (
    <Page header={header}>
      {/* phone */}
      <div className="flex flex-col gap-lg lg:hidden">
        <button onClick={() => go('/sales')} className="bg-primary text-on-primary rounded-lg p-lg flex items-center justify-between gap-md hover:bg-primary-container transition-colors duration-tap text-start">
          <div className="flex flex-col gap-xs">
            <span className="font-label text-label-md text-on-primary/80">{t('s.home.todaySales', { n: today.bills })}</span>
            <span className="font-headline text-headline-lg text-on-primary tabular-nums">{rs(today.revenue)}</span>
          </div>
          <div className="text-end flex flex-col items-end gap-xs">
            <span className="px-sm py-xs rounded-sm bg-on-primary/15 text-on-primary font-mono text-mono-sm tabular-nums">{t('s.home.profit', { rs: rs(today.profit) })}</span>
            <span className="font-label text-label-md text-on-primary/90 inline-flex items-center gap-xs">
              {t('s.home.viewBills')} <Icon name="chevron_right" size={16} className="flip-rtl" />
            </span>
          </div>
        </button>

        <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-xl flex flex-col gap-lg">
          <div className="flex items-start justify-between gap-md">
            <div>
              <p className="font-label text-label-md text-on-surface-variant">{t('home.atRisk')}</p>
              <p className="font-headline text-display-lg-mobile text-on-surface tabular-nums mt-xs">{rs(atRisk)}</p>
              <p className="text-body-md text-on-surface-variant mt-xs">{t('home.atRiskNote', { n: inNear.length, d: nearDays })}</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-error-container text-on-error-container grid place-items-center shrink-0">
              <Icon name="schedule" size={22} />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-sm pt-md border-t border-outline-variant">
            {[['expired', expired.length, 'text-error', t('home.expired')], ['3', inUrgent.length, 'text-warning', t('home.inDays', { d: urgentDays })], ['7', inNear.length, 'text-on-surface', t('home.inDays', { d: nearDays })]].map(([f, n, c, l]) => (
              <button key={f} onClick={() => go(`/stock?f=${f}`)} className="p-sm rounded hover:bg-surface-container-low flex flex-col gap-xs text-start">
                <span className={`font-headline text-headline-md ${c} tabular-nums`}>{n}</span>
                <span className="font-label text-label-md text-on-surface-variant">{l}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-xl flex flex-col gap-md">
          <div className="flex items-start justify-between gap-md">
            <div>
              <h2 className="font-title text-title-md text-on-surface">{t('runway.title')}</h2>
              <p className="text-body-md text-on-surface-variant">{t('runway.sub')}</p>
            </div>
            <div className="inline-flex items-center gap-xs shrink-0">
              <span className="w-2.5 h-2.5 rounded-sm bg-error inline-block" />
              <span className="font-label text-label-md text-on-surface-variant">{t('runway.legend')}</span>
            </div>
          </div>
          <Runway days={runway} />
        </section>

        <section className="flex flex-col gap-sm">
          <div className="flex items-center justify-between px-xs">
            <h2 className="font-title text-title-md text-on-surface">{t('home.actToday')}</h2>
            <button onClick={() => go('/stock?f=3')} className="inline-flex items-center gap-xs text-primary font-label text-label-lg">
              <span>{t('home.allStock')}</span>
              <Icon name="chevron_right" size={18} className="flip-rtl" />
            </button>
          </div>
          {actList ? (
            <div className="bg-surface-container-lowest border border-outline-variant rounded-lg divide-y divide-outline-variant overflow-hidden">
              {actList.map((it) => <ActRow key={it.id} it={it} />)}
            </div>
          ) : (
            <p className="bg-surface-container-lowest border border-outline-variant rounded-lg p-lg text-body-md text-on-surface-variant">{t('home.clear')}</p>
          )}
        </section>

        <button onClick={() => go('/reports?tab=waste')} className="bg-secondary-container rounded-lg p-xl flex items-center justify-between gap-md hover:bg-surface-container-high transition-colors duration-tap text-start">
          <div>
            <p className="font-label text-label-md text-on-secondary-container">{t('s.home.mtd')}</p>
            <p className="font-headline text-headline-md text-on-secondary-container tabular-nums mt-xs">{rs(saved)}</p>
            <p className="text-body-md text-on-secondary-container/80 mt-xs">{t('s.home.mtdNote', { rs: rs(month.wasted) })}</p>
          </div>
          <Icon name="bar_chart" size={24} className="text-on-secondary-container" />
        </button>
      </div>

      {/* laptop */}
      <div className="hidden lg:flex flex-col gap-xl">
        <section className="grid grid-cols-3 gap-lg items-stretch">
          <button onClick={() => go('/sales')} className="bg-primary text-on-primary rounded-lg p-xl flex flex-col justify-between text-start hover:bg-primary-container transition-colors duration-tap">
            <span className="font-label text-label-md text-on-primary/80">{t('s.home.todaySales', { n: today.bills })}</span>
            <span className="font-headline text-display-lg text-on-primary tabular-nums mt-sm">{rs(today.revenue)}</span>
            <span className="font-label text-label-md text-on-primary/90 mt-md">{t('s.home.grossProfit', { rs: rs(today.profit) })}</span>
          </button>
          <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-xl flex flex-col justify-between">
            <span className="font-label text-label-md text-on-surface-variant">{t('home.atRisk')}</span>
            <span className="font-headline text-display-lg text-on-surface tabular-nums mt-sm">{rs(atRisk)}</span>
            <div className="flex items-center gap-lg mt-md text-label-md flex-wrap">
              <button onClick={() => go('/stock?f=expired')} className="text-error font-semibold tabular-nums hover:underline">{t('s.home.nExpired', { n: expired.length })}</button>
              <button onClick={() => go('/stock?f=3')} className="text-warning font-semibold tabular-nums hover:underline">{t('s.home.nIn', { n: inUrgent.length, d: urgentDays })}</button>
              <button onClick={() => go('/stock?f=7')} className="text-on-surface-variant tabular-nums hover:underline">{t('s.home.nIn', { n: inNear.length, d: nearDays })}</button>
            </div>
          </div>
          <button onClick={() => go('/reports?tab=waste')} className="bg-secondary-container rounded-lg p-xl flex flex-col justify-between text-start hover:bg-surface-container-high transition-colors duration-tap">
            <span className="font-label text-label-md text-on-secondary-container">{t('s.home.mtd')}</span>
            <span className="font-headline text-display-lg text-on-secondary-container tabular-nums mt-sm">{rs(saved)}</span>
            <span className="text-body-md text-on-secondary-container/85 mt-md">{t('s.home.mtdNote', { rs: rs(month.wasted) })}</span>
          </button>
        </section>

        <section className="grid grid-cols-12 gap-lg items-stretch">
          <div className="col-span-7 bg-surface-container-lowest border border-outline-variant rounded-lg p-xl flex flex-col justify-between">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-title text-title-lg text-on-surface">{t('s.home.runway14')}</h2>
                <p className="text-body-md text-on-surface-variant">{t('s.home.runwaySub')}</p>
              </div>
              <span className="inline-flex items-center gap-xs text-label-md text-on-surface-variant">
                <span className="w-3 h-3 rounded-sm bg-error inline-block" /> {t('s.home.urgent', { d: 3 })}
              </span>
            </div>
            <div className="mt-lg"><Runway days={runway} variant="desktop" /></div>
          </div>
          <div className="col-span-5 bg-surface-container-lowest border border-outline-variant rounded-lg p-xl flex flex-col gap-md">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-lg text-on-surface">{t('home.actToday')}</h2>
              <button onClick={() => go('/stock?f=3')} className="text-primary font-label text-label-md hover:underline">{t('s.home.viewAll')}</button>
            </div>
            {actList ? (
              <div className="divide-y divide-outline-variant">
                {actList.map((it) => <ActRow key={it.id} it={it} desktop />)}
              </div>
            ) : (
              <p className="text-body-md text-on-surface-variant">{t('home.clear')}</p>
            )}
          </div>
        </section>
      </div>
    </Page>
  )
}

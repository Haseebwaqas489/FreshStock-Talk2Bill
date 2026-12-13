import { useState } from 'react'
import { useStore } from '../store'
import { daysLeft, rs, CATEGORIES } from '../data'
import { t, cat, shelf, pcs } from '../i18n'
import { Page, PageHeader, Button, Chip, SearchInput, Stamp, CatImg, Empty, Name, cx, go } from '../components/ui'

const isLow = (it) => it.minQty > 0 && it.qty <= it.minQty

export default function Stock({ query }) {
  const { state } = useStore()
  const [filter, setFilter] = useState(query.get('f') || 'all')
  const [q, setQ] = useState('')
  const [category, setCategory] = useState(null)
  const { urgentDays, nearDays } = state.settings

  const live = state.items.filter((it) => it.qty > 0)
  const test = {
    all: () => true,
    expired: (it) => daysLeft(it.expiry) < 0,
    3: (it) => { const d = daysLeft(it.expiry); return d >= 0 && d <= urgentDays },
    7: (it) => { const d = daysLeft(it.expiry); return d >= 0 && d <= nearDays },
    low: isLow,
    fresh: (it) => daysLeft(it.expiry) > nearDays,
  }
  const count = (f) => live.filter(test[f]).length
  const needle = q.trim().toLowerCase()
  const rows = live
    .filter((it) => (test[filter] || test.all)(it))
    .filter((it) => !category || it.category === category)
    .filter((it) => !needle || it.name.toLowerCase().includes(needle) || it.shelf.toLowerCase().includes(needle) || it.supplier.toLowerCase().includes(needle) || it.barcode.includes(needle))
    .sort((a, b) => daysLeft(a.expiry) - daysLeft(b.expiry))
  const units = live.reduce((s, it) => s + it.qty, 0)

  const chips = [
    ['all', `${t('filter.all')} (${count('all')})`],
    ['expired', `${t('filter.expired')} (${count('expired')})`, 'danger'],
    ['3', `${t('s.stock.within', { d: urgentDays })} (${count('3')})`, 'warn'],
    ['7', `${t('s.stock.within', { d: nearDays })} (${count('7')})`],
    ['low', `${t('s.stock.low')} (${count('low')})`],
    ['fresh', `${t('filter.fresh')} (${count('fresh')})`],
  ]
  const summary = t('s.stock.summary', { n: live.length, pcs: units })

  const header = (
    <>
      <PageHeader className="lg:hidden" sub={summary} title={t('s.stock.title')} actions={<Button size="md" icon="add" className="px-md gap-xs" onClick={() => go('/add')}>{t('home.addStock')}</Button>} />
      <PageHeader className="hidden lg:flex" sub={summary} title={t('s.stock.titleDesk')} actions={<Button icon="add" className="px-xl" onClick={() => go('/add')}>{t('s.stock.addBatch')}</Button>} />
    </>
  )

  const filterChips = (
    <div className="flex items-center gap-xs overflow-x-auto no-scrollbar pb-xs lg:pb-0 lg:flex-wrap">
      {chips.map(([id, label, tone]) => (
        <Chip key={id} active={filter === id} tone={tone} onClick={() => setFilter(id)} className="lg:min-h-[40px]">{label}</Chip>
      ))}
    </div>
  )

  const categoryStrip = (
    <div className="flex items-center gap-sm overflow-x-auto no-scrollbar pb-xs">
      {CATEGORIES.map((c) => {
        const on = category === c
        return (
          <button
            key={c}
            type="button"
            aria-pressed={on}
            onClick={() => setCategory(on ? null : c)}
            className={cx('flex flex-col items-center gap-xs p-sm rounded-lg bg-surface-container-lowest border shrink-0 w-[72px]', on ? 'border-primary' : 'border-outline-variant')}
          >
            <CatImg category={c} className="w-9 h-9" round />
            <span className={cx('font-label text-label-sm truncate max-w-full', on ? 'text-primary font-semibold' : 'text-on-surface-variant')}>{t('catShort.' + c)}</span>
          </button>
        )
      })}
    </div>
  )

  const qtyCls = (it) => (isLow(it) ? 'text-warning' : 'text-on-surface')
  const qtyText = (it) => (isLow(it) ? t('s.stock.lowQty', { pcs: pcs(it.qty) }) : pcs(it.qty))
  const empty = <Empty title={t('stock.emptyT')} body={t('stock.emptyB')} icon="search_off" />

  return (
    <Page header={header}>
      {/* phone */}
      <div className="flex flex-col gap-lg lg:hidden">
        <SearchInput value={q} onChange={setQ} placeholder={t('s.stock.search')} />
        {filterChips}
        {categoryStrip}
        {rows.length ? (
          <div className="bg-surface-container-lowest border border-outline-variant rounded-lg divide-y divide-outline-variant overflow-hidden">
            {rows.map((it) => (
              <button key={it.id} onClick={() => go(`/item/${it.id}`)} className="w-full flex items-center gap-md px-lg py-md hover:bg-surface-container-low text-start">
                <CatImg category={it.category} />
                <div className="flex-1 min-w-0">
                  <p className="font-title text-title-md text-on-surface truncate"><Name>{it.name}</Name></p>
                  <p className="text-body-md text-on-surface-variant tabular-nums">
                    {shelf(it.shelf)} · <strong className={qtyCls(it)}>{qtyText(it)}</strong> · {rs(it.discount ? it.salePrice : it.price)}
                  </p>
                </div>
                <Stamp expiry={it.expiry} />
              </button>
            ))}
          </div>
        ) : empty}
      </div>

      {/* laptop */}
      <div className="hidden lg:flex flex-col gap-lg">
        <div className="flex items-center justify-between gap-md">
          {filterChips}
          <SearchInput value={q} onChange={setQ} placeholder={t('s.stock.searchDesk')} className="w-72 shrink-0" />
        </div>
        {categoryStrip}
        {rows.length ? (
          <div className="bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden">
            <table className="w-full text-start border-collapse">
              <thead className="bg-surface-container-low border-b border-outline-variant">
                <tr>
                  {['s.stock.colProduct', 's.stock.colCat', 's.stock.colQty', 's.stock.colPrice', 's.stock.colExpiry'].map((k) => (
                    <th key={k} className="px-lg py-md font-label text-label-md text-on-surface-variant text-start">{t(k)}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {rows.map((it) => (
                  <tr key={it.id} onClick={() => go(`/item/${it.id}`)} className="hover:bg-surface-container-low cursor-pointer">
                    <td className="px-lg py-md">
                      <span className="flex items-center gap-md">
                        <CatImg category={it.category} className="w-9 h-9 rounded-md" />
                        <a href={`#/item/${it.id}`} onClick={(e) => e.stopPropagation()} className="font-title text-title-md text-on-surface hover:underline"><Name>{it.name}</Name></a>
                      </span>
                    </td>
                    <td className="px-lg py-md text-body-md text-on-surface-variant">{cat(it.category)} · {shelf(it.shelf)}</td>
                    <td className={cx('px-lg py-md font-title text-title-md tabular-nums', qtyCls(it))}>{qtyText(it)}</td>
                    <td className="px-lg py-md font-title text-title-md tabular-nums">
                      {it.discount ? <><s className="text-on-surface-variant font-normal text-body-md">{rs(it.price)}</s> {rs(it.salePrice)}</> : rs(it.price)}
                    </td>
                    <td className="px-lg py-md"><Stamp expiry={it.expiry} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : empty}
      </div>
    </Page>
  )
}

import { useState } from 'react'
import { useStore } from '../store'
import { daysLeft, rs, fmtDate, suggestDiscount, canReturn, returnDeadline, SUPPLIERS } from '../data'
import { t, cat, shelf, supplier, pcs } from '../i18n'
import { Page, PageHeader, Icon, Button, Stamp, Tag, CatImg, Stepper, Empty, Name, back, go } from '../components/ui'
import { productKey } from '../billing/catalog'

export default function Item({ id }) {
  const { state, dispatch, notify } = useStore()
  const it = state.items.find((x) => x.id === id)
  const [sellQty, setSellQty] = useState(1)

  if (!it) {
    return (
      <Page header={<PageHeader onBack={() => back('/stock')} title={t('item.title')} />}>
        <Empty title={t('item.notFound')} icon="search_off" />
      </Page>
    )
  }

  const d = daysLeft(it.expiry)
  const sug = suggestDiscount(it)
  const price = it.discount ? it.salePrice : it.price
  const rd = returnDeadline(it)
  const sup = SUPPLIERS[it.supplier]
  const gone = it.qty === 0
  const returnable = !gone && canReturn(it)

  const sell = () => {
    const q = Math.min(sellQty, it.qty)
    dispatch({ type: 'sell', id: it.id, qty: q })
    notify(t('toast.sold', { q, name: it.name, rs: rs(q * price) }))
    setSellQty(1)
  }

  const addToBill = () => {
    const key = productKey(it.name)
    const inCart = state.cart.lines.find((l) => l.key === key)?.qty || 0
    const available = state.items.filter((x) => productKey(x.name) === key && x.qty > 0 && daysLeft(x.expiry) >= 0).reduce((s, x) => s + x.qty, 0)
    if (inCart >= available) { notify(t('bill.r.noStock', { name: it.name })); return }
    dispatch({ type: 'cartAdd', key, qty: 1, via: 'manual' })
    go('/bill')
  }

  const returnNote = returnable
    ? (rd > 0 ? t('item.returnIn', { d: rd }) : t('item.returnLast'))
    : sup?.returnDays ? t('s.item.returnClosed') : t('s.item.noReturns')

  return (
    <Page
      header={
        <PageHeader
          onBack={() => back('/stock')}
          sub={`${cat(it.category)} · ${shelf(it.shelf)}`}
          title={<Name>{it.name}</Name>}
          actions={
            <button onClick={() => go(`/add?edit=${it.id}`)} aria-label={t('s.item.edit')} className="w-[44px] h-[44px] rounded grid place-items-center text-on-surface-variant hover:bg-surface-container">
              <Icon name="edit" size={20} />
            </button>
          }
        />
      }
      bodyClass="lg:grid lg:grid-cols-2 lg:items-start lg:gap-lg"
    >
      <div className="flex flex-col gap-lg">
        <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-xl flex flex-col gap-lg">
          <div className="flex items-start justify-between gap-md">
            <div className="flex items-center gap-md min-w-0">
              <CatImg category={it.category} className="w-14 h-14 rounded-lg" />
              <div className="min-w-0">
                <Stamp expiry={it.expiry} suffix={fmtDate(it.expiry)} className="inline-block" />
                <p className="font-headline text-display-lg-mobile text-on-surface tabular-nums mt-xs">{pcs(it.qty)}</p>
              </div>
            </div>
            <div className="text-end shrink-0">
              <span className="font-label text-label-md text-on-surface-variant block">{t('item.price')}</span>
              {it.discount > 0 && <s className="text-body-md text-on-surface-variant tabular-nums block">{rs(it.price)}</s>}
              <span className="font-headline text-headline-md text-on-surface tabular-nums">{rs(price)}</span>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-sm pt-md border-t border-outline-variant">
            <div>
              <span className="font-label text-label-md text-on-surface-variant block">{t('s.item.costPc')}</span>
              <span className="font-title text-title-md text-on-surface tabular-nums">{rs(it.cost)}</span>
            </div>
            <div>
              <span className="font-label text-label-md text-on-surface-variant block">{t('s.item.batchValue')}</span>
              <span className="font-title text-title-md text-on-surface tabular-nums">{rs(it.cost * it.qty)}</span>
            </div>
            <div>
              <span className="font-label text-label-md text-on-surface-variant block">{t('s.item.minAlert')}</span>
              <span className="font-title text-title-md text-on-surface tabular-nums">{it.minQty ? pcs(it.minQty) : '—'}</span>
            </div>
          </div>
        </section>

        {!gone && sug && !it.discount && (
          <section className="bg-warning-container/60 border border-warning/25 rounded-lg p-xl flex flex-col gap-md">
            <div className="flex items-start justify-between gap-md">
              <div>
                <p className="font-label text-label-md text-on-warning-container">{t('s.item.suggested')}</p>
                <h2 className="font-headline text-headline-md text-on-surface mt-xs">{t('s.item.markTo', { rs: rs(sug.newPrice), p: sug.pct })}</h2>
                <p className="text-body-md text-on-surface-variant mt-xs">{t('s.item.recoverText', { rec: rs(sug.recover), loss: rs(sug.loss) })}</p>
              </div>
              <div className="px-md py-sm rounded-md bg-sticker text-on-sticker text-center shrink-0">
                <span className="font-mono text-mono-sm block font-semibold" dir="ltr">-{sug.pct}%</span>
                <span className="font-title text-title-lg tabular-nums block">{rs(sug.newPrice)}</span>
              </div>
            </div>
            <Button
              className="w-full"
              onClick={() => {
                dispatch({ type: 'discount', id: it.id, pct: sug.pct, price: sug.newPrice })
                notify(t('toast.priceChanged', { rs: rs(sug.newPrice) }))
              }}
            >
              {t('s.item.applySticker', { rs: rs(sug.newPrice) })}
            </Button>
          </section>
        )}

        {!gone && it.discount > 0 && (
          <section className="bg-secondary-container text-on-secondary-container rounded-lg p-lg flex items-center gap-md">
            <Icon name="sell" size={24} fill />
            <p className="text-body-md">{t('item.marked', { p: it.discount, price: rs(it.salePrice) })}</p>
          </section>
        )}

        {gone && <Empty title={t('item.goneT')} body={t('item.goneB')} icon="inventory" />}
      </div>

      {!gone && (
        <div className="flex flex-col gap-lg">
          {d >= 0 && (
            <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-xl flex flex-col gap-md">
              <h2 className="font-title text-title-md text-on-surface">{t('item.sale')}</h2>
              <div className="flex items-center gap-md">
                <Stepper value={sellQty} onMinus={() => setSellQty((q) => Math.max(1, q - 1))} onPlus={() => setSellQty((q) => Math.min(it.qty, q + 1))} plusDisabled={sellQty >= it.qty} />
                <Button kind="quiet" className="flex-1" onClick={sell}>{t('item.soldFor', { rs: rs(sellQty * price) })}</Button>
              </div>
            </section>
          )}

          <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-xl flex flex-col gap-md">
            <div className="flex items-center justify-between gap-md">
              <div className="min-w-0">
                <h2 className="font-title text-title-md text-on-surface">{supplier(it.supplier)}</h2>
                <p className="text-body-md text-on-surface-variant">
                  {sup?.returnDays ? t('s.item.returnsUpTo', { d: sup.returnDays }) : t('s.item.noReturns')}
                </p>
              </div>
              <Tag className="tabular-nums">{it.barcode}</Tag>
            </div>
            <div className="grid grid-cols-1 gap-sm pt-sm">
              {d >= 0 && <Button kind="secondary" icon="point_of_sale" className="w-full" onClick={addToBill}>{t('s.item.addToBill')}</Button>}
              <Button
                kind="quiet"
                icon="assignment_return"
                className="w-full"
                disabled={!returnable}
                onClick={() => {
                  dispatch({ type: 'return', id: it.id })
                  notify(t('toast.returned', { pcs: pcs(it.qty), supplier: supplier(it.supplier) }))
                  back('/stock')
                }}
              >
                {t('s.item.returnBatch')}
              </Button>
              <p className="text-label-md font-label text-on-surface-variant text-center -mt-xs">{returnNote}</p>
              <Button
                kind="danger"
                icon="delete"
                className="w-full"
                disabled={d >= 0}
                onClick={() => {
                  dispatch({ type: 'writeoff', id: it.id })
                  notify(t('toast.writeoff', { rs: rs(it.cost * it.qty) }))
                  back('/stock')
                }}
              >
                {t('s.item.writeOff')}
              </Button>
              {d >= 0 && <p className="text-label-md font-label text-on-surface-variant text-center -mt-xs">{t('s.item.writeOffLater')}</p>}
            </div>
          </section>
        </div>
      )}
    </Page>
  )
}

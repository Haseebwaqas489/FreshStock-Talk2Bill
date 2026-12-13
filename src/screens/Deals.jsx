import { useStore } from '../store'
import { daysLeft, rs, suggestDiscount } from '../data'
import { t, pcs, shelf } from '../i18n'
import { Page, PageHeader, Icon, Button, Stamp, CatImg, Empty, Name, go } from '../components/ui'

function expiryText(it) {
  const d = daysLeft(it.expiry)
  if (d === 0) return t('s.deals.expToday')
  if (d === 1) return t('stamp.tomorrow')
  return t('s.deals.daysLeft', { n: d })
}

export default function Deals() {
  const { state, dispatch, notify } = useStore()
  const live = state.items.filter((it) => it.qty > 0 && daysLeft(it.expiry) >= 0)
  const suggested = live.filter((it) => !it.discount && suggestDiscount(it)).sort((a, b) => daysLeft(a.expiry) - daysLeft(b.expiry))
  const active = live.filter((it) => it.discount > 0)
  const totalRecover = suggested.reduce((s, it) => s + suggestDiscount(it).recover, 0)

  const applyAll = () => {
    suggested.forEach((it) => {
      const sug = suggestDiscount(it)
      dispatch({ type: 'discount', id: it.id, pct: sug.pct, price: sug.newPrice })
    })
    notify(t('toast.appliedAll', { n: suggested.length }))
  }

  const shareHref = () => {
    const list = active.length ? active : suggested.map((it) => ({ ...it, discount: suggestDiscount(it).pct, salePrice: suggestDiscount(it).newPrice }))
    const lines = list.map((it) => t('wa.line', { name: it.name, now: rs(it.salePrice), was: rs(it.price), p: it.discount }))
    const text = `${t('wa.head', { shop: state.shop.name })}\n\n${lines.join('\n')}\n\n${t('wa.foot')}`
    return `https://wa.me/?text=${encodeURIComponent(text)}`
  }
  const canShare = active.length > 0 || suggested.length > 0

  return (
    <Page
      header={
        <PageHeader
          sub={totalRecover ? t('s.deals.sub', { rs: rs(totalRecover) }) : t('deals.sub')}
          title={t('s.deals.title')}
          actions={
            canShare && (
              <a href={shareHref()} target="_blank" rel="noopener noreferrer" className="min-h-[40px] px-md rounded bg-secondary-container text-on-secondary-container font-label text-label-md inline-flex items-center gap-xs hover:bg-surface-container-high">
                <Icon name="share" size={18} />
                <span>WhatsApp</span>
              </a>
            )
          }
        />
      }
    >
      {suggested.length > 0 && (
        <section className="bg-sticker text-on-sticker rounded-lg p-lg flex items-center justify-between gap-md">
          <div>
            <p className="font-title text-title-md text-on-sticker">{t('s.deals.ready', { n: suggested.length })}</p>
            <p className="text-body-md text-on-sticker/85">{t('s.deals.rounded')}</p>
          </div>
          <button onClick={applyAll} className="min-h-[40px] px-md rounded bg-on-sticker text-sticker font-label text-label-md shrink-0 hover:opacity-90">{t('s.deals.applyAll')}</button>
        </section>
      )}

      {suggested.length > 0 && (
        <div className="flex flex-col gap-lg lg:grid lg:grid-cols-2 xl:grid-cols-3">
          {suggested.map((it) => {
            const sug = suggestDiscount(it)
            return (
              <article key={it.id} className="bg-surface-container-lowest border border-outline-variant rounded-lg p-xl flex flex-col gap-md animate-enter">
                <div className="flex items-start justify-between gap-md">
                  <button onClick={() => go(`/item/${it.id}`)} className="flex items-center gap-md min-w-0 text-start">
                    <CatImg category={it.category} className="w-12 h-12 rounded-md" />
                    <div className="min-w-0">
                      <h2 className="font-title text-title-md text-on-surface truncate"><Name>{it.name}</Name></h2>
                      <p className="text-body-md text-on-surface-variant tabular-nums">{pcs(it.qty)} · {expiryText(it)}</p>
                    </div>
                  </button>
                  <div className="px-md py-xs rounded-md bg-sticker text-on-sticker text-center shrink-0">
                    <span className="font-mono text-mono-sm font-semibold block" dir="ltr">-{sug.pct}%</span>
                    <span className="font-title text-title-md tabular-nums block">{rs(sug.newPrice)}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-md text-body-md text-on-surface-variant pt-sm border-t border-outline-variant mt-auto">
                  <span className="tabular-nums">{t('s.deals.was', { was: rs(it.price), rec: rs(sug.recover) })}</span>
                  <Button
                    size="sm"
                    className="px-lg shrink-0"
                    onClick={() => {
                      dispatch({ type: 'discount', id: it.id, pct: sug.pct, price: sug.newPrice })
                      notify(t('toast.nowPrice', { name: it.name, rs: rs(sug.newPrice) }))
                    }}
                  >
                    {t('deals.apply')}
                  </Button>
                </div>
              </article>
            )
          })}
        </div>
      )}

      <section className="flex flex-col gap-sm">
        <h2 className="font-title text-title-md text-on-surface px-xs">{t('deals.onOffer')}</h2>
        {active.length ? (
          <div className="bg-surface-container-lowest border border-outline-variant rounded-lg divide-y divide-outline-variant overflow-hidden lg:grid lg:grid-cols-2 lg:divide-y-0 lg:gap-px lg:bg-outline-variant">
            {active.map((it) => (
              <button key={it.id} onClick={() => go(`/item/${it.id}`)} className="w-full flex items-center gap-md px-lg py-md bg-surface-container-lowest hover:bg-surface-container-low text-start">
                <CatImg category={it.category} />
                <div className="flex-1 min-w-0">
                  <p className="font-title text-title-md text-on-surface truncate"><Name>{it.name}</Name></p>
                  <p className="text-body-md text-on-surface-variant tabular-nums">
                    <s>{rs(it.price)}</s> <strong className="text-on-surface">{rs(it.salePrice)}</strong> · {shelf(it.shelf)} · {pcs(it.qty)}
                  </p>
                </div>
                <Stamp expiry={it.expiry} />
              </button>
            ))}
          </div>
        ) : (
          !suggested.length && <Empty title={t('deals.emptyT')} body={t('deals.emptyB')} icon="sell" />
        )}
        {!active.length && suggested.length > 0 && <p className="text-body-md text-on-surface-variant px-xs">{t('s.deals.noneActive')}</p>}
      </section>
    </Page>
  )
}

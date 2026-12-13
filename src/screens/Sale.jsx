import { useEffect } from 'react'
import { useStore } from '../store'
import { t } from '../i18n'
import { Page, PageHeader, Icon, Empty, back, go } from '../components/ui'
import { Receipt, ReceiptActions } from '../components/Receipt'

export default function Sale({ id, query }) {
  const { state } = useStore()
  const sale = state.sales.find((x) => x.id === id)
  const fresh = query.get('new') === '1'
  const print = query.get('print') === '1'

  // laptop "Confirm sale & print receipt" opens the print dialog once the receipt is on screen
  useEffect(() => {
    if (!sale || !print) return
    const tm = setTimeout(() => window.print(), 400)
    window.history.replaceState(null, '', `#/sale/${id}?new=1`)
    return () => clearTimeout(tm)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (!sale) {
    return (
      <Page header={<PageHeader onBack={() => back('/sales')} title={t('rc.receipt')} />}>
        <Empty title={t('rc.notFound')} icon="receipt_long" />
      </Page>
    )
  }

  return (
    <Page
      header={
        <PageHeader
          onBack={() => (fresh ? go('/bill') : back('/sales'))}
          sub={t('rc.receipt')}
          title={<span dir="ltr">{sale.no}</span>}
          mono
          actions={<button onClick={() => go('/bill')} className="min-h-[40px] px-md rounded bg-secondary-container text-on-secondary-container font-label text-label-md inline-flex items-center hover:bg-surface-container-high">{t('home.newBill')}</button>}
        />
      }
      bodyClass="lg:grid lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)] lg:items-start lg:gap-xl"
    >
      {fresh && (
        <section className="bg-primary text-on-primary rounded-lg p-lg flex items-center gap-md lg:col-span-2 animate-enter">
          <Icon name="check_circle" size={28} fill />
          <div>
            <h2 className="font-title text-title-md">{t('rc.saleDone')}</h2>
            <p className="text-body-md text-on-primary/85">{t('s.rc.doneSub')}</p>
          </div>
        </section>
      )}
      {sale.sample && <p className="rounded-lg bg-surface-container-low px-lg py-md text-body-md text-on-surface-variant lg:col-span-2">{t('rc.sample')}</p>}
      <Receipt sale={sale} shop={state.shop} />
      <ReceiptActions sale={sale} />
    </Page>
  )
}

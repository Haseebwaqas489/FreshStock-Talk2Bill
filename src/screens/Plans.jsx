import { useState } from 'react'
import { useStore } from '../store'
import { rs } from '../data'
import { t } from '../i18n'
import { Page, PageHeader, Tabs, back, cx } from '../components/ui'

export const PLANS = [
  { id: 'free', monthly: 0 },
  { id: 'dukaan', monthly: 1499 },
  { id: 'superstore', monthly: 4999 },
]

export const planName = (id) => t('plan.' + id)

export default function Plans() {
  const { state, dispatch, notify } = useStore()
  const [yearly, setYearly] = useState(false)
  const price = (p) => (yearly ? p.monthly * 10 : p.monthly)

  return (
    <Page header={<PageHeader onBack={() => back('/settings')} sub={t('s.plans.sub')} title={t('s.plans.title')} />}>
      <Tabs value={yearly ? 'y' : 'm'} onChange={(v) => setYearly(v === 'y')} options={[['m', t('plans.monthly')], ['y', t('plans.yearly')]]} className="lg:max-w-md" />

      <div className="flex flex-col gap-lg lg:grid lg:grid-cols-3 lg:items-stretch">
        {PLANS.map((p) => {
          const current = state.plan === p.id
          const name = planName(p.id)
          const choose = () => { dispatch({ type: 'plan', plan: p.id }); notify(t('toast.plan', { name })) }
          return (
            <article key={p.id} className={cx('bg-surface-container-lowest rounded-lg p-xl flex flex-col gap-md', current ? 'border-2 border-primary' : 'border border-outline-variant')}>
              {(current || p.id === 'dukaan') && (
                <div className="flex items-center justify-between gap-sm">
                  {current ? <span className="px-sm py-xs rounded-sm bg-secondary-container text-on-secondary-container font-label text-label-md">{t('plans.current')}</span> : <span />}
                  {p.monthly > 0 && <span className="font-label text-label-sm text-primary">{t('s.plans.free2')}</span>}
                </div>
              )}
              <div className="flex items-baseline justify-between gap-md">
                <h2 className="font-title text-title-lg text-on-surface">{name}</h2>
                <span className={cx('font-headline text-headline-md tabular-nums', current && p.monthly ? 'text-primary' : 'text-on-surface')}>
                  {p.monthly ? <>{rs(price(p))}<span className="text-body-md text-on-surface-variant font-normal">{yearly ? t('s.plans.perYr') : t('s.plans.perMo')}</span></> : t('plans.free')}
                </span>
              </div>
              <p className="text-body-md text-on-surface-variant flex-1">{t(`s.plans.${p.id}`)}</p>
              {current ? (
                <button disabled className="w-full min-h-[44px] rounded bg-primary text-on-primary font-label text-label-lg">{t('s.plans.active', { shop: state.shop.name })}</button>
              ) : (
                <button onClick={choose} className="w-full min-h-[44px] rounded bg-secondary-container text-on-secondary-container font-label text-label-lg hover:bg-surface-container-high">
                  {p.monthly ? t('s.plans.upgrade', { name }) : t('plans.toStarter')}
                </button>
              )}
            </article>
          )
        })}
      </div>
      <p className="font-label text-label-md text-on-surface-variant text-center">{t('plans.hint')}</p>
    </Page>
  )
}

import { useEffect, useState } from 'react'
import { useStore } from '../store'
import { buildAlerts, rs, daysLeft } from '../data'
import { t, shelf, supplier, pcs } from '../i18n'
import { Page, PageHeader, Icon, Empty, Name, cx, go } from '../components/ui'

const KIND = {
  expired: { border: 'border-error/40', tag: 'bg-error-container text-on-error-container' },
  urgent: { border: 'border-error/40', tag: 'bg-error-container text-on-error-container' },
  near: { border: 'border-warning/40', tag: 'bg-warning-container text-on-warning-container' },
  return: { border: 'border-warning/40', tag: 'bg-warning-container text-on-warning-container' },
  low: { border: 'border-outline-variant', tag: 'bg-warning-container text-on-warning-container' },
}

function vars(a) {
  const it = a.it
  return { name: it.name, pcs: pcs(it.qty), shelf: shelf(it.shelf), supplier: supplier(it.supplier), p: a.pct, d: a.d, rs: rs(it.qty * it.cost), n: it.qty, min: it.minQty }
}

function tagText(a) {
  const d = daysLeft(a.it.expiry)
  if (a.kind === 'expired') return d === -1 ? t('s.al.tagExpired1') : t('s.al.tagExpired', { n: -d })
  if (a.kind === 'urgent') return d === 0 ? t('s.al.tagToday') : t('s.al.tagTomorrow')
  if (a.kind === 'near') return t('s.al.tagNear', { n: d })
  if (a.kind === 'return') return a.title === 'al.returnToday.t' ? t('s.al.tagReturnToday') : t('s.al.tagReturnTomorrow')
  return t('s.al.tagLow', { pcs: pcs(a.it.qty) })
}

export default function Alerts() {
  const { state, dispatch, notify } = useStore()
  const alerts = buildAlerts(state.items, state.settings)
  const [unreadIds] = useState(() => alerts.filter((a) => !state.readAlerts.includes(a.id)).map((a) => a.id))
  const expired = alerts.filter((a) => a.kind === 'expired')

  // mark as read after a moment so the new markers can still be seen
  useEffect(() => {
    if (!unreadIds.length) return
    const tm = setTimeout(() => dispatch({ type: 'readAlerts', ids: unreadIds }), 1500)
    return () => clearTimeout(tm)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const writeOff = (a) => {
    dispatch({ type: 'writeoff', id: a.it.id })
    notify(t('toast.writeoff', { rs: rs(a.it.cost * a.it.qty) }))
  }

  const action = (a) => {
    if (a.kind === 'expired') return <button onClick={() => writeOff(a)} className="min-h-[40px] px-md rounded bg-error text-on-error font-label text-label-md inline-flex items-center shrink-0 hover:opacity-90">{t('s.al.writeOff')}</button>
    if (a.kind === 'low') return <button onClick={() => go(`/add?from=${a.it.id}`)} className="min-h-[40px] px-md rounded bg-secondary-container text-on-secondary-container font-label text-label-md inline-flex items-center shrink-0 hover:bg-surface-container-high">{t('s.al.restock')}</button>
    return <button onClick={() => go(`/item/${a.it.id}`)} className="min-h-[40px] px-md rounded bg-primary text-on-primary font-label text-label-md inline-flex items-center shrink-0 hover:bg-primary-container">{t('s.al.actNow')}</button>
  }

  return (
    <Page
      header={
        <PageHeader
          sub={t('s.al.active', { n: alerts.length })}
          subClass={alerts.length ? 'text-error font-semibold' : 'text-on-surface-variant'}
          title={t('alerts.title')}
          actions={
            alerts.length > 0 && (
              <button
                onClick={() => { dispatch({ type: 'readAlerts', ids: alerts.map((a) => a.id) }); notify(t('s.al.allRead')) }}
                className="min-h-[40px] px-md rounded bg-surface-container-low text-primary font-label text-label-md hover:bg-surface-container"
              >
                {t('s.al.markRead')}
              </button>
            )
          }
        />
      }
    >
      {expired.length > 0 && (
        <section className="bg-error-container text-on-error-container rounded-lg p-lg flex items-center gap-md">
          <Icon name="error" size={28} fill />
          <div className="flex-1">
            <p className="font-title text-title-md">{t('s.al.expiredBanner', { n: expired.length })}</p>
            <p className="text-body-md">{t('s.al.blocked')}</p>
          </div>
        </section>
      )}

      {alerts.length ? (
        <div className="flex flex-col gap-sm lg:grid lg:grid-cols-2 lg:gap-md">
          {alerts.map((a) => {
            const k = KIND[a.kind]
            const v = vars(a)
            const isNew = unreadIds.includes(a.id)
            return (
              <article key={a.id} className={cx('bg-surface-container-lowest border rounded-lg p-lg flex flex-col gap-md', k.border)}>
                <div className="flex items-start justify-between gap-md">
                  <button onClick={() => go(`/item/${a.it.id}`)} className="text-start min-w-0">
                    <span className="flex items-center gap-sm mb-xs flex-wrap">
                      <span className={cx('px-sm py-xs rounded-sm font-mono text-mono-sm inline-block uppercase', k.tag)}>{tagText(a)}</span>
                      {isNew && <span className="w-2 h-2 rounded-full bg-sticker" aria-label={t('alerts.new')} />}
                    </span>
                    <h2 className="font-title text-title-md text-on-surface"><Name>{a.it.name}</Name></h2>
                    <p className="text-body-md text-on-surface-variant">{t(a.body, v)}</p>
                  </button>
                  {action(a)}
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <Empty title={t('alerts.emptyT')} body={t('alerts.emptyB')} icon="notifications_off" />
      )}

      <p className="text-body-md text-on-surface-variant bg-surface-container-low rounded-lg px-lg py-md flex items-center gap-sm">
        <Icon name="chat" size={18} />
        {state.plan === 'free' ? t('alerts.summaryFree') : t('alerts.summary', { time: state.settings.summaryTime })}
      </p>
    </Page>
  )
}

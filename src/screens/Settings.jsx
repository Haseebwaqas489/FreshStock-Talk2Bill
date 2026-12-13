import { useStore } from '../store'
import { rs } from '../data'
import { t } from '../i18n'
import { Page, PageHeader, Icon, Toggle, Switch, Stepper, LangToggle, inputCls, back, go, cx } from '../components/ui'
import { PLANS, planName } from './Plans'

function Row({ title, sub, children, stack }) {
  return (
    <div className={cx('p-lg flex gap-md', stack ? 'flex-col items-start' : 'items-center justify-between')}>
      <div className="min-w-0">
        <p className="font-title text-title-md text-on-surface">{title}</p>
        {sub && <p className="text-body-md text-on-surface-variant">{sub}</p>}
      </div>
      {children}
    </div>
  )
}

export default function Settings() {
  const { state, dispatch, notify } = useStore()
  const { settings, shop } = state
  const set = (s) => dispatch({ type: 'settings', settings: s })
  const plan = PLANS.find((p) => p.id === state.plan)
  const box = 'bg-surface-container-lowest border border-outline-variant rounded-lg divide-y divide-outline-variant overflow-hidden'

  return (
    <Page header={<PageHeader onBack={() => back('/home')} sub={shop.name} title={t('settings')} />} bodyClass="lg:max-w-3xl">
      <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-xl flex flex-col gap-lg">
        <h2 className="font-title text-title-md text-on-surface">{t('s.set.shopLang')}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
          <label className="flex flex-col gap-xs">
            <span className="font-label text-label-md text-on-surface">{t('welcome.shop')}</span>
            <input type="text" value={shop.name} onChange={(e) => dispatch({ type: 'shop', shop: { name: e.target.value } })} className={cx(inputCls(), 'text-body-md')} />
          </label>
          <label className="flex flex-col gap-xs">
            <span className="font-label text-label-md text-on-surface">{t('s.welcome.city')}</span>
            <input type="text" value={shop.city} onChange={(e) => dispatch({ type: 'shop', shop: { city: e.target.value } })} className={cx(inputCls(), 'text-body-md')} />
          </label>
        </div>
        <div className="flex items-center justify-between gap-md">
          <div>
            <p className="text-body-lg text-on-surface">{t('s.set.appLang')}</p>
            <p className="text-body-md text-on-surface-variant">{t('s.set.rtl')}</p>
          </div>
          <LangToggle />
        </div>
      </section>

      <section className={box}>
        <Row title={t('set.urgent')} sub={t('set.urgentSub')}>
          <Stepper
            value={t('set.days', { n: settings.urgentDays })}
            onMinus={() => set({ urgentDays: Math.max(1, settings.urgentDays - 1) })}
            onPlus={() => set({ urgentDays: Math.min(settings.nearDays - 1, settings.urgentDays + 1) })}
            plusDisabled={settings.urgentDays >= settings.nearDays - 1}
          />
        </Row>
        <Row title={t('s.set.nearTitle')} sub={t('s.set.nearSub', { n: settings.nearDays })}>
          <Stepper
            value={t('set.days', { n: settings.nearDays })}
            onMinus={() => set({ nearDays: Math.max(settings.urgentDays + 1, settings.nearDays - 1) })}
            onPlus={() => set({ nearDays: Math.min(30, settings.nearDays + 1) })}
            plusDisabled={settings.nearDays >= 30}
          />
        </Row>
        <Row title={t('s.set.waTitle')} sub={t('s.set.waSub', { time: settings.summaryTime })}>
          <Switch checked={settings.whatsappSummary} onChange={(v) => set({ whatsappSummary: v })} label={t('s.set.waTitle')} />
        </Row>
        <Row title={t('set.time')}>
          <input type="time" value={settings.summaryTime} onChange={(e) => set({ summaryTime: e.target.value })} aria-label={t('set.time')} className="min-h-[40px] px-md rounded bg-surface-container-low border border-outline-variant font-mono text-mono-md focus:border-primary focus:ring-2 focus:ring-primary/20" dir="ltr" />
        </Row>
        <Row title={t('bill.voiceLang')} sub={t('set.voiceSub')} stack>
          <Toggle
            label={t('bill.voiceLang')}
            value={settings.voiceLang === 'ur-PK' ? 'ur-PK' : 'en-IN'}
            onChange={(v) => set({ voiceLang: v })}
            options={[['en-IN', t('bill.vEn')], ['ur-PK', 'اردو', true]]}
          />
        </Row>
      </section>

      <section className={box}>
        <button onClick={() => go('/plans')} className="w-full p-lg flex items-center justify-between gap-md hover:bg-surface-container-low text-start">
          <div>
            <p className="font-title text-title-md text-on-surface">{t('s.set.plan')}</p>
            <p className="text-body-md text-primary font-medium">
              {plan.monthly ? t('s.set.planLine', { name: planName(plan.id), rs: rs(plan.monthly) }) : planName(plan.id)}
            </p>
          </div>
          <Icon name="chevron_right" size={20} className="text-on-surface-variant flip-rtl" />
        </button>
        <button onClick={() => go('/sales')} className="w-full p-lg flex items-center justify-between gap-md hover:bg-surface-container-low text-start">
          <p className="font-title text-title-md text-on-surface">{t('set.salesLink')}</p>
          <Icon name="chevron_right" size={20} className="text-on-surface-variant flip-rtl" />
        </button>
        <button onClick={() => go('/reports')} className="w-full p-lg flex items-center justify-between gap-md hover:bg-surface-container-low text-start">
          <p className="font-title text-title-md text-on-surface">{t('home.reports')}</p>
          <Icon name="chevron_right" size={20} className="text-on-surface-variant flip-rtl" />
        </button>
        <button
          onClick={() => { dispatch({ type: 'reset' }); notify(t('toast.reset')); go('/home') }}
          className="w-full p-lg flex items-center justify-between gap-md text-start hover:bg-error-container/30"
        >
          <div>
            <p className="font-title text-title-md text-error">{t('s.set.reset')}</p>
            <p className="text-body-md text-on-surface-variant">{t('s.set.resetSub')}</p>
          </div>
          <Icon name="restart_alt" size={20} className="text-error" />
        </button>
      </section>
    </Page>
  )
}

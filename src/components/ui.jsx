import { useEffect, useRef, useState } from 'react'
import { daysLeft, stamp } from '../data'
import { t } from '../i18n'
import { useStore } from '../store'
import { CAT_IMG, CAT_ICON } from '../catImages'

export const go = (path) => {
  window.location.hash = path
}

export const back = (fallback = '/home') => {
  if (window.history.length > 1) window.history.back()
  else go(fallback)
}

export const cx = (...c) => c.filter(Boolean).join(' ')

export const Name = ({ children }) => <bdi>{children}</bdi>

// Material Symbols, as used by every Stitch page
export function Icon({ name, size = 20, fill, className = '' }) {
  return (
    <span aria-hidden="true" className={cx('material-symbols-outlined', fill && 'fill-1', className)} style={{ fontSize: size }}>
      {name}
    </span>
  )
}

export function Logo({ sub, size = 36 }) {
  return (
    <div className="flex items-center gap-sm">
      <div className="rounded-md bg-primary text-on-primary grid place-items-center shrink-0" style={{ width: size, height: size }}>
        <Icon name="eco" size={size >= 40 ? 22 : 20} fill />
      </div>
      <div className="min-w-0">
        <span className={cx('font-title text-on-surface block leading-tight', size >= 40 ? 'text-title-lg' : 'text-title-md')}>FreshStock</span>
        {sub && <span className={cx('font-label text-on-surface-variant block truncate', size >= 40 ? 'text-label-md' : 'text-label-sm')}>{sub}</span>}
      </div>
    </div>
  )
}

// expiry date stamp: red for expired / today / tomorrow, amber up to 7 days, neutral after
const TONE = {
  danger: 'bg-error-container text-on-error-container',
  warn: 'bg-warning-container text-on-warning-container',
  ok: 'bg-surface-container text-on-surface-variant',
}
export const stampTone = (expiry) => stamp(daysLeft(expiry)).tone

export function Stamp({ expiry, suffix, className = '' }) {
  const s = stamp(daysLeft(expiry))
  return (
    <span className={cx('px-sm py-xs rounded-sm font-mono text-mono-sm shrink-0 whitespace-nowrap', TONE[s.tone], className)}>
      {s.label}{suffix ? ` · ${suffix}` : ''}
    </span>
  )
}

export function Tag({ tone = 'ok', children, className = '' }) {
  return <span className={cx('px-sm py-xs rounded-sm font-mono text-mono-sm shrink-0', TONE[tone], className)}>{children}</span>
}

// category picture with an icon fallback
export function CatImg({ category, className = 'w-10 h-10 rounded-md', round }) {
  const src = CAT_IMG[category]
  const [broken, setBroken] = useState(false)
  if (src && !broken) {
    return <img src={src} alt={category} loading="lazy" onError={() => setBroken(true)} className={cx(className, 'object-cover shrink-0 bg-surface-container', round && 'rounded-full')} />
  }
  return (
    <span aria-hidden="true" className={cx(className, 'grid place-items-center shrink-0 bg-secondary-container text-on-secondary-container', round && 'rounded-full')}>
      <Icon name={CAT_ICON[category] || 'inventory_2'} size={20} />
    </span>
  )
}

// page header: sticky top bar on phones, Stitch desktop header on laptops
export function PageHeader({ sub, subClass = 'text-on-surface-variant', title, titleClass, onBack, actions, mono, className }) {
  return (
    <header
      className={cx(
        'sticky top-0 z-20 bg-surface border-b border-outline-variant/60 py-md flex items-center gap-sm',
        onBack ? 'px-sm' : 'px-lg justify-between gap-md',
        'lg:static lg:z-auto lg:bg-transparent lg:border-0 lg:p-0 lg:gap-lg',
        className
      )}
    >
      {onBack && (
        <button onClick={onBack} aria-label={t('back')} className="w-[44px] h-[44px] rounded grid place-items-center text-on-surface-variant hover:bg-surface-container shrink-0 lg:-ms-sm">
          <Icon name="chevron_left" size={22} className="flip-rtl" />
        </button>
      )}
      <div className="flex-1 min-w-0">
        {sub != null && <p className={cx('font-label text-label-md truncate', subClass)}>{sub}</p>}
        <h1
          className={cx(
            'text-on-surface truncate',
            mono ? 'font-mono text-mono-md lg:text-title-lg' : onBack ? 'font-title text-title-lg lg:font-headline lg:text-headline-lg' : 'font-headline text-headline-md lg:text-headline-lg',
            titleClass
          )}
        >
          {title}
        </h1>
      </div>
      {actions && <div className="flex items-center gap-xs lg:gap-md shrink-0">{actions}</div>}
    </header>
  )
}

// every screen: header + body. On laptops the body sits in the Stitch 1280px workspace.
export function Page({ header, children, className = '', bodyClass = '' }) {
  return (
    <div className={cx('w-full lg:p-2xl lg:max-w-[1280px] flex flex-col lg:gap-xl', className)}>
      {header}
      <div className={cx('px-lg py-lg lg:p-0 flex flex-col gap-lg', bodyClass)}>{children}</div>
    </div>
  )
}

export function IconButton({ icon, label, onClick, className = '' }) {
  return (
    <button onClick={onClick} aria-label={label} className={cx('w-[44px] h-[44px] rounded bg-surface-container-low grid place-items-center text-on-surface-variant hover:bg-surface-container shrink-0', className)}>
      <Icon name={icon} size={20} />
    </button>
  )
}

const BTN = {
  primary: 'bg-primary text-on-primary hover:bg-primary-container',
  secondary: 'bg-secondary-container text-on-secondary-container hover:bg-surface-container-high',
  outline: 'bg-surface-container-lowest border border-outline-variant text-on-surface hover:bg-surface-container',
  quiet: 'bg-surface-container-low border border-outline-variant text-on-surface hover:bg-surface-container',
  danger: 'bg-error-container text-on-error-container hover:bg-error hover:text-on-error',
  error: 'bg-error text-on-error hover:opacity-90',
}

export function Button({ kind = 'primary', icon, children, className = '', size = 'md', ...rest }) {
  const sz = size === 'sm' ? 'min-h-[40px] px-md text-label-md' : size === 'lg' ? 'min-h-[48px] px-xl text-label-lg' : 'min-h-[44px] px-lg text-label-lg'
  return (
    <button
      className={cx('rounded font-label inline-flex items-center justify-center gap-sm transition-colors duration-tap disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none', sz, BTN[kind], className)}
      {...rest}
    >
      {icon && <Icon name={icon} size={size === 'sm' ? 18 : 20} />}
      {children}
    </button>
  )
}

export function Card({ as: As = 'section', className = '', children, ...rest }) {
  return (
    <As className={cx('bg-surface-container-lowest border border-outline-variant rounded-lg', className)} {...rest}>
      {children}
    </As>
  )
}

export function Chip({ active, tone, children, className = '', ...rest }) {
  const base = active
    ? 'bg-primary text-on-primary'
    : tone === 'danger' ? 'bg-error-container text-on-error-container'
    : tone === 'warn' ? 'bg-warning-container text-on-warning-container'
    : 'bg-surface-container text-on-surface hover:bg-surface-container-high'
  return (
    <button type="button" aria-pressed={!!active} className={cx('min-h-[36px] px-md rounded-full font-label text-label-md shrink-0 transition-colors duration-tap', base, className)} {...rest}>
      {children}
    </button>
  )
}

// pill toggle used for language switches (Stitch welcome / settings)
export function Toggle({ options, value, onChange, label, className = '' }) {
  return (
    <div className={cx('inline-flex bg-surface-container p-xs rounded border border-outline-variant', className)} role="group" aria-label={label}>
      {options.map(([id, text, ur]) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          className={cx(
            'min-h-[36px] px-md rounded-sm flex items-center',
            ur ? 'font-urdu text-urdu-md' : 'font-label text-label-md',
            value === id ? 'bg-surface-container-lowest text-on-surface' : 'text-on-surface-variant'
          )}
          lang={ur ? 'ur' : undefined}
        >
          {text}
        </button>
      ))}
    </div>
  )
}

// segmented tabs (Stitch reports)
export function Tabs({ options, value, onChange, className = '' }) {
  return (
    <div className={cx('grid bg-surface-container p-xs rounded-md border border-outline-variant', className)} style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }} role="tablist">
      {options.map(([id, text]) => (
        <button
          key={id}
          role="tab"
          aria-selected={value === id}
          onClick={() => onChange(id)}
          className={cx('min-h-[40px] px-lg rounded-sm font-label text-label-md', value === id ? 'bg-surface-container-lowest text-on-surface shadow-sm' : 'text-on-surface-variant')}
        >
          {text}
        </button>
      ))}
    </div>
  )
}

export function LangToggle({ className }) {
  const { state, dispatch } = useStore()
  return (
    <Toggle
      className={className}
      label={t('lang')}
      value={state.settings.lang || 'en'}
      onChange={(l) => dispatch({ type: 'settings', settings: { lang: l } })}
      options={[['en', 'English'], ['ur', 'اردو', true]]}
    />
  )
}

export function Field({ label, error, children, className = '' }) {
  return (
    <label className={cx('flex flex-col gap-xs min-w-0', className)}>
      <span className="font-label text-label-md text-on-surface">{label}</span>
      {children}
      {error && <span className="font-label text-label-md text-error">{error}</span>}
    </label>
  )
}

export const inputCls = (invalid) =>
  cx('min-h-[44px] px-md rounded bg-surface-container-low border text-body-lg text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 w-full', invalid ? 'border-error' : 'border-outline-variant')

export function SearchInput({ value, onChange, placeholder, inputRef, className = '', ...rest }) {
  return (
    <div className={cx('relative', className)}>
      <Icon name="search" size={20} className="text-on-surface-variant absolute start-md top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        ref={inputRef}
        type="search"
        dir="auto"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full min-h-[44px] ps-3xl pe-md rounded bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/20"
        {...rest}
      />
    </div>
  )
}

export function Stepper({ value, onMinus, onPlus, plusDisabled, size = 'md' }) {
  const b = size === 'sm' ? 'w-9 h-9' : 'w-[40px] h-[36px]'
  return (
    <div className="inline-flex items-center border border-outline-variant rounded bg-surface-container-low shrink-0">
      <button type="button" aria-label={t('item.fewer')} onClick={onMinus} className={cx(b, 'grid place-items-center text-on-surface hover:bg-surface-container rounded-s')}>
        <Icon name="remove" size={18} />
      </button>
      <span className="px-md font-title text-title-md tabular-nums min-w-[2.5rem] text-center" aria-live="polite">{value}</span>
      <button type="button" aria-label={t('item.more')} onClick={onPlus} disabled={plusDisabled} className={cx(b, 'grid place-items-center text-on-surface hover:bg-surface-container rounded-e disabled:opacity-30')}>
        <Icon name="add" size={18} />
      </button>
    </div>
  )
}

export function Switch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cx('w-11 h-6 rounded-full p-0.5 flex items-center shrink-0 transition-colors duration-tap', checked ? 'bg-primary justify-end' : 'bg-outline-variant justify-start')}
    >
      <span className={cx('w-5 h-5 rounded-full', checked ? 'bg-on-primary' : 'bg-surface-container-lowest')} />
    </button>
  )
}

export function SectionHead({ title, action, onAction }) {
  return (
    <div className="flex items-center justify-between px-xs">
      <h2 className="font-title text-title-md text-on-surface">{title}</h2>
      {action && (
        <button onClick={onAction} className="inline-flex items-center gap-xs text-primary font-label text-label-lg">
          <span>{action}</span>
          <Icon name="chevron_right" size={18} className="flip-rtl" />
        </button>
      )}
    </div>
  )
}

export function Empty({ title, body, icon = 'inventory_2' }) {
  return (
    <div className="border border-dashed border-outline-variant rounded-lg p-xl flex flex-col items-center text-center gap-xs">
      <Icon name={icon} size={28} className="text-on-surface-variant" />
      <p className="font-title text-title-md text-on-surface">{title}</p>
      {body && <p className="text-body-md text-on-surface-variant">{body}</p>}
    </div>
  )
}

// bottom sheet on phones, centred dialog on laptops
export function Sheet({ onClose, labelledBy, children }) {
  const ref = useRef(null)
  useEffect(() => {
    ref.current?.focus()
    const key = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', key)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', key)
      document.body.style.overflow = prev
    }
  }, [onClose])
  return (
    <div className="fixed inset-0 z-50 flex items-end lg:items-center justify-center bg-inverse-surface/50" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className="w-full max-w-2xl lg:max-w-lg max-h-[92vh] overflow-y-auto bg-surface-container-lowest rounded-t-xl lg:rounded-xl shadow-2xl p-xl safe-bottom flex flex-col gap-lg outline-none animate-sheet"
      >
        <div className="w-10 h-1 rounded-full bg-outline-variant mx-auto -mt-sm lg:hidden" aria-hidden="true" />
        {children}
      </div>
    </div>
  )
}

const NAV = [
  { path: '/home', icon: 'home', mobile: 'nav.home', desk: 's.nav.dashboard' },
  { path: '/bill', icon: 'mic', mobile: 'nav.bill', desk: 's.nav.pos', bill: true },
  { path: '/stock', icon: 'inventory_2', mobile: 'nav.stock', desk: 's.nav.inventory' },
  { path: '/deals', icon: 'sell', mobile: 'nav.deals', desk: 's.nav.deals' },
  { path: '/alerts', icon: 'notifications', mobile: 'nav.alerts', desk: 'nav.alerts', alerts: true },
  { path: '/sales', icon: 'receipt_long', desk: 's.nav.sales', also: '/sale/' },
  { path: '/reports', icon: 'bar_chart', desk: 'home.reports' },
]
const isActive = (route, n) => route.startsWith(n.path) || (n.also && route.startsWith(n.also)) || (n.path === '/stock' && (route.startsWith('/item') || route.startsWith('/add')))

// laptop: persistent left rail (240px)
export function SideRail({ route, unread, inBill, shop }) {
  return (
    <aside className="hidden lg:flex w-[240px] shrink-0 h-screen sticky top-0 bg-surface-container-low border-e border-outline-variant p-lg flex-col justify-between overflow-y-auto">
      <div className="flex flex-col gap-xl">
        <div className="px-sm"><Logo sub={shop} /></div>
        <nav aria-label={t('nav.main')} className="flex flex-col gap-xs">
          {NAV.map((n) => {
            const active = isActive(route, n)
            const badge = n.bill ? inBill : n.alerts ? unread : 0
            return (
              <button
                key={n.path}
                onClick={() => go(n.path)}
                aria-current={active ? 'page' : undefined}
                className={cx(
                  'min-h-[44px] px-md rounded font-label text-label-lg flex items-center justify-between gap-md text-start',
                  active ? 'bg-secondary-container text-on-secondary-container' : 'text-on-surface-variant hover:bg-surface-container'
                )}
              >
                <span className="flex items-center gap-md min-w-0">
                  <Icon name={n.icon} size={20} fill={active} />
                  <span className="truncate">{t(n.desk)}</span>
                </span>
                {badge > 0 && (
                  <span className={cx('px-sm py-xs rounded-full font-mono text-mono-sm tabular-nums', n.alerts ? 'bg-error text-on-error' : 'bg-primary text-on-primary')}>{badge > 99 ? '99+' : badge}</span>
                )}
              </button>
            )
          })}
        </nav>
      </div>
      <div className="flex flex-col gap-xs pt-lg border-t border-outline-variant">
        <button
          onClick={() => go('/settings')}
          aria-current={route.startsWith('/settings') || route.startsWith('/plans') ? 'page' : undefined}
          className={cx(
            'min-h-[44px] px-md rounded font-label text-label-lg flex items-center gap-md text-start',
            route.startsWith('/settings') || route.startsWith('/plans') ? 'bg-secondary-container text-on-secondary-container' : 'text-on-surface-variant hover:bg-surface-container'
          )}
        >
          <Icon name="settings" size={20} />
          <span>{t('settings')}</span>
        </button>
      </div>
    </aside>
  )
}

// phone: 5-tab dock with the raised Talk2Bill mic in the centre
export function BottomDock({ route, unread, inBill }) {
  const tab = (n) => {
    const active = isActive(route, n)
    return (
      <button
        key={n.path}
        onClick={() => go(n.path)}
        aria-current={active ? 'page' : undefined}
        className={cx('relative flex flex-col items-center justify-center gap-xs py-xs min-h-[52px]', active ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface')}
      >
        <Icon name={n.icon} size={22} fill={active} />
        {n.alerts && unread > 0 && (
          <span className="absolute top-0 end-3 min-w-[20px] h-[20px] px-xs rounded-full bg-error text-on-error font-mono text-mono-sm grid place-items-center tabular-nums">{unread > 9 ? '9+' : unread}</span>
        )}
        <span className={cx('font-label text-label-sm', active && 'font-semibold')}>{t(n.mobile)}</span>
      </button>
    )
  }
  const billActive = route.startsWith('/bill')
  return (
    <nav aria-label={t('nav.main')} className="lg:hidden fixed bottom-0 inset-x-0 z-30 max-w-2xl mx-auto bg-surface-container-lowest border-t border-outline-variant px-sm pt-xs safe-bottom grid grid-cols-5 items-center">
      {tab(NAV[0])}
      {tab(NAV[2])}
      <button
        onClick={() => go('/bill')}
        aria-label={t('s.nav.pos')}
        aria-current={billActive ? 'page' : undefined}
        className={cx('relative -mt-xl mx-auto w-[56px] h-[56px] rounded-full text-on-primary-container grid place-items-center shadow-lg border-4 border-surface', billActive ? 'bg-primary' : 'bg-primary-container hover:bg-primary')}
      >
        <Icon name="mic" size={26} fill={billActive} />
        {inBill > 0 && (
          <span className="absolute -top-1 -end-1 min-w-[20px] h-[20px] px-xs rounded-full bg-inverse-surface text-inverse-on-surface font-mono text-mono-sm grid place-items-center tabular-nums">{inBill > 99 ? '99+' : inBill}</span>
        )}
      </button>
      {tab(NAV[3])}
      {tab(NAV[4])}
    </nav>
  )
}

export function Toast() {
  const { toast } = useStore()
  if (!toast) return null
  return (
    <div
      role="status"
      key={toast.id}
      className="fixed z-[60] inset-x-lg bottom-[calc(96px+env(safe-area-inset-bottom))] lg:bottom-xl lg:start-auto lg:end-xl lg:w-[420px] max-w-2xl mx-auto px-lg py-md rounded-md bg-inverse-surface text-inverse-on-surface text-body-md shadow-lg animate-enter"
    >
      {toast.msg}
    </div>
  )
}

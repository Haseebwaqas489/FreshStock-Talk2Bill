import { useMemo, useRef, useState } from 'react'
import { useStore } from '../store'
import { rs, daysLeft } from '../data'
import { t, pcs } from '../i18n'
import { Page, PageHeader, Icon, IconButton, Button, Stepper, Stamp, SearchInput, Sheet, Name, cx, go } from '../components/ui'
import Scanner from '../components/Scanner'
import { payLabel, partsNote } from '../components/Receipt'
import { parseCommand } from '../billing/parser'
import { buildProducts, matchProduct, searchProducts, findByBarcode, cartTotals, buildSale } from '../billing/catalog'
import { useSpeech } from '../billing/useSpeech'

const SAMPLES = ['Do Pepsi, teen bread aur aik milk', '2 juice aur ek anda', 'دو پیپسی اور ایک دودھ']
const METHODS = ['cash', 'jazzcash', 'easypaisa', 'card']

// how many items in a command we can resolve; picks the best speech alternative
function resolvable(text, products) {
  return parseCommand(text).items.reduce((s, i) => {
    const r = matchProduct(i.terms, products).status
    return s + (r === 'matched' ? 1 : r === 'ambiguous' || r === 'unavailable' ? 0.5 : 0)
  }, 0)
}

function LangPill({ value, onChange }) {
  return (
    <div className="inline-flex bg-on-primary/15 p-xs rounded-full" role="group" aria-label={t('bill.voiceLang')}>
      <button type="button" aria-pressed={value === 'en-IN'} onClick={() => onChange('en-IN')} className={cx('min-h-[32px] px-md rounded-full font-label text-label-md', value === 'en-IN' ? 'bg-surface-container-lowest text-primary' : 'text-on-primary')}>
        {t('bill.vEn')}
      </button>
      <button type="button" aria-pressed={value === 'ur-PK'} onClick={() => onChange('ur-PK')} lang="ur" className={cx('min-h-[32px] px-md rounded-full font-urdu text-urdu-md flex items-center', value === 'ur-PK' ? 'bg-surface-container-lowest text-primary' : 'text-on-primary')}>
        اردو
      </button>
    </div>
  )
}

function Res({ tone, icon, children, action }) {
  const cls = { ok: 'bg-success-container text-on-success-container', warn: 'bg-warning-container text-on-warning-container', bad: 'bg-error-container text-on-error-container' }[tone]
  return (
    <div className={cx('flex items-center gap-sm px-md py-xs rounded font-label text-label-md', cls)}>
      <Icon name={icon} size={16} />
      <span className="flex-1 min-w-0">{children}</span>
      {action}
    </div>
  )
}

function Heard({ heard, onChoose, onSkip, onDismiss, onSearch, desktop }) {
  return (
    <div className="w-full bg-surface-container-lowest text-on-surface rounded-lg p-lg text-start flex flex-col gap-sm" aria-live="polite">
      <div className="flex items-center justify-between gap-sm">
        <span className="font-label text-label-md text-on-surface-variant">
          {desktop ? t('s.bill.parsed') : heard.via === 'voice' ? t('s.bill.heardNow') : t('bill.typed')}
        </span>
        <button type="button" aria-label={t('bill.dismiss')} onClick={onDismiss} className="text-on-surface-variant hover:text-on-surface">
          <Icon name="close" size={18} />
        </button>
      </div>
      <p className="font-title text-title-md text-on-surface" dir="auto">“{heard.text}”</p>
      <div className="flex flex-col gap-xs pt-xs">
        {heard.results.length === 0 && <Res tone="warn" icon="help">{t('bill.r.nothing')}</Res>}
        {heard.results.map((r, i) => {
          const name = r.product ? <Name>{r.product.name}</Name> : null
          switch (r.kind) {
            case 'added': return <Res key={i} tone="ok" icon="check">{t('bill.r.added', { q: r.qty, name })}</Res>
            case 'partial': return <Res key={i} tone="warn" icon="error">{t('bill.r.partial', { n: r.qty, name })}</Res>
            case 'noStock': return <Res key={i} tone="warn" icon="error">{t('bill.r.noStock', { name })}</Res>
            case 'removed': return <Res key={i} tone="ok" icon="check">{t('bill.r.removed', { name })}</Res>
            case 'reduced': return <Res key={i} tone="ok" icon="check">{t('bill.r.reduced', { name, q: r.qty })}</Res>
            case 'notInCart': return <Res key={i} tone="warn" icon="help">{t('bill.r.notInCart', { phrase: <bdi>{r.phrase}</bdi> })}</Res>
            case 'unavailable': return <Res key={i} tone="bad" icon="block">{t(r.reason === 'expired' ? 'bill.r.expired' : 'bill.r.soldout', { name })}</Res>
            case 'notFound':
              return (
                <Res key={i} tone="bad" icon="help" action={<button className="underline font-semibold shrink-0" onClick={() => onSearch(r.phrase)}>{t('bill.r.search')}</button>}>
                  {t('bill.r.notFound', { phrase: <bdi>{r.phrase}</bdi> })}
                </Res>
              )
            case 'choose':
              return (
                <div key={i} className="rounded bg-warning-container text-on-warning-container p-sm flex flex-col gap-xs">
                  <div className="flex items-center gap-sm px-xs font-label text-label-md">
                    <Icon name="help" size={16} />
                    <span className="flex-1">{t('bill.r.choose', { phrase: <bdi>{r.phrase}</bdi>, q: r.qty })}</span>
                    <button className="underline font-semibold" onClick={() => onSkip(i)}>{t('bill.r.skip')}</button>
                  </div>
                  {r.candidates.map((p) => (
                    <button key={p.key} onClick={() => onChoose(i, p)} className="flex items-center justify-between gap-sm px-md py-sm rounded bg-surface-container-lowest text-on-surface border border-outline-variant hover:border-primary text-start">
                      <span className="font-title text-title-md truncate"><Name>{p.name}</Name></span>
                      <span className="font-label text-label-md text-on-surface-variant tabular-nums shrink-0">{rs(p.price)} · {t('bill.left', { n: p.available })}</span>
                    </button>
                  ))}
                </div>
              )
            default: return null
          }
        })}
      </div>
    </div>
  )
}

// the green Talk2Bill hero with the yellow mic orb
function VoiceHero({ speech, voiceLang, setVoiceLang, onMic, heard, heardProps, desktop }) {
  const listening = speech.status === 'listening'
  let title = desktop ? t('s.bill.assistant') : t('s.bill.tapSpeak')
  let sub = desktop ? `“${SAMPLES[0]} add karo”` : t('s.bill.try', { s: `${SAMPLES[0]} add karo` })
  if (listening) { title = t('bill.listening'); sub = speech.interim || '…' }
  if (!speech.supported) sub = t('bill.unsupported')
  const orb = desktop ? ['w-[108px] h-[108px]', 'w-[84px] h-[84px]', 38] : ['w-[104px] h-[104px]', 'w-[80px] h-[80px]', 36]
  return (
    <section className="bg-primary text-on-primary rounded-xl p-xl flex flex-col items-center text-center gap-md">
      <LangPill value={voiceLang} onChange={setVoiceLang} />
      <div className={cx('relative rounded-full bg-on-primary/15 grid place-items-center', desktop ? 'my-sm' : 'my-xs', orb[0])}>
        {listening && <><span className="absolute inset-0 rounded-full bg-error/60 mic-pulse" /><span className="absolute inset-0 rounded-full bg-error/60 mic-pulse mic-pulse-2" /></>}
        <button
          type="button"
          onClick={onMic}
          disabled={!speech.supported}
          aria-pressed={listening}
          aria-label={listening ? t('bill.micStop') : t('bill.micStart')}
          className={cx(
            'relative rounded-full grid place-items-center shadow-lg hover:scale-105 active:scale-95 transition-transform duration-tap disabled:opacity-50 disabled:hover:scale-100',
            orb[1],
            listening ? 'bg-error text-on-error' : 'bg-sticker text-on-sticker'
          )}
        >
          <Icon name={listening ? 'stop' : 'mic'} size={orb[2]} fill />
        </button>
      </div>
      <div className="flex flex-col gap-xs" aria-live="polite">
        {desktop ? <h1 className="font-headline text-headline-md text-on-primary">{title}</h1> : <h2 className="font-title text-title-lg text-on-primary">{title}</h2>}
        <p className={cx('text-body-md', listening && speech.interim ? 'text-on-primary font-semibold' : 'text-on-primary/85')} dir="auto">{sub}</p>
      </div>
      {speech.status === 'error' && (
        <div role="alert" className="w-full rounded-lg bg-error-container text-on-error-container px-lg py-md text-body-md text-start flex items-start gap-sm">
          <Icon name="error" size={20} />
          <span>{t('bill.err.' + speech.error)}</span>
        </div>
      )}
      {heard && <Heard heard={heard} desktop={desktop} {...heardProps} />}
    </section>
  )
}

function PayMethods({ value, onChange, tall }) {
  return (
    <div className={cx('grid grid-cols-4', tall ? 'gap-sm' : 'gap-xs')} role="radiogroup" aria-label={t('pay.method')}>
      {METHODS.map((m) => (
        <button
          key={m}
          type="button"
          role="radio"
          aria-checked={value === m}
          onClick={() => onChange(m)}
          className={cx(
            'rounded border font-label text-label-md px-xs',
            tall ? 'min-h-[44px]' : 'min-h-[40px]',
            value === m ? 'bg-secondary-container text-on-secondary-container border-primary' : 'bg-surface-container-low text-on-surface-variant border-outline-variant hover:bg-surface-container'
          )}
        >
          {payLabel(m)}
        </button>
      ))}
    </div>
  )
}

function Discount({ discount, dispatch, open, setOpen, amount }) {
  const set = (d) => dispatch({ type: 'cartDiscount', discount: { ...discount, ...d } })
  return (
    <div className="flex flex-col gap-sm">
      <div className="flex items-center justify-between gap-md">
        <span className="text-body-md text-on-surface-variant">{t('s.bill.billDiscount')}</span>
        {open ? (
          <span className="font-title text-title-md tabular-nums text-primary">{amount ? `-${rs(amount)}` : rs(0)}</span>
        ) : (
          <button type="button" onClick={() => setOpen(true)} className="text-primary font-label text-label-lg">{t('s.bill.addDiscount')}</button>
        )}
      </div>
      {open && (
        <div className="flex items-center gap-sm animate-enter">
          <div className="inline-flex bg-surface-container p-xs rounded border border-outline-variant shrink-0" role="group" aria-label={t('bill.discount')}>
            {[['pct', '%'], ['amt', 'Rs']].map(([id, l]) => (
              <button key={id} type="button" aria-pressed={discount.type === id} onClick={() => set({ type: id })} className={cx('min-h-[32px] px-md rounded-sm font-label text-label-md', discount.type === id ? 'bg-surface-container-lowest text-on-surface' : 'text-on-surface-variant')}>{l}</button>
            ))}
          </div>
          <input
            type="number"
            inputMode="numeric"
            min="0"
            max={discount.type === 'pct' ? 100 : undefined}
            value={discount.value || ''}
            placeholder="0"
            onChange={(e) => set({ value: Math.max(0, Number(e.target.value) || 0) })}
            aria-label={t('bill.discountAria')}
            className="flex-1 min-w-0 min-h-[40px] px-md rounded bg-surface-container-low border border-outline-variant text-body-md tabular-nums focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
          <button type="button" onClick={() => { set({ value: 0 }); setOpen(false) }} aria-label={t('pay.cancel')} className="w-9 h-9 grid place-items-center rounded text-on-surface-variant hover:bg-surface-container">
            <Icon name="close" size={18} />
          </button>
        </div>
      )}
    </div>
  )
}

function ConfirmSheet({ totals, method, setMethod, onCancel, onConfirm, printAfter }) {
  const [received, setReceived] = useState('')
  const recv = Number(received) || 0
  const total = totals.total
  const quick = Array.from(new Set([total, Math.ceil(total / 100) * 100, Math.ceil(total / 500) * 500, Math.ceil(total / 1000) * 1000, 5000].filter((v) => v >= total))).slice(0, 4)
  const batches = totals.lines.reduce((s, l) => s + l.parts.length, 0)
  const short = method === 'cash' && recv > 0 && recv < total
  return (
    <Sheet onClose={onCancel} labelledBy="pay-title">
      <div className="flex items-baseline justify-between gap-md">
        <h2 id="pay-title" className="font-headline text-headline-md text-on-surface">{t('pay.title')}</h2>
        <span className="font-headline text-headline-lg text-on-surface tabular-nums">{rs(total)}</span>
      </div>
      <ul className="bg-surface-container-low border border-outline-variant rounded-lg px-lg py-md flex flex-col gap-xs text-body-md">
        {totals.lines.map((l) => (
          <li key={l.key} className="flex gap-sm">
            <span className="tabular-nums text-on-surface-variant shrink-0">{l.sold} ×</span>
            <span className="flex-1 min-w-0 truncate"><Name>{l.name}</Name></span>
            <span className="tabular-nums shrink-0">{rs(l.total)}</span>
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-sm">
        <span className="font-label text-label-md text-on-surface-variant">{t('pay.method')}</span>
        <PayMethods value={method} onChange={setMethod} />
      </div>
      {method === 'cash' ? (
        <div className="flex flex-col gap-sm">
          <span className="font-label text-label-md text-on-surface-variant">{t('pay.received')}</span>
          <div className="flex items-center gap-md">
            <input
              type="number"
              inputMode="numeric"
              min="0"
              value={received}
              placeholder={String(total)}
              onChange={(e) => setReceived(e.target.value)}
              aria-label={t('pay.received')}
              className="flex-1 min-w-0 min-h-[44px] px-md rounded bg-surface-container-low border border-outline-variant text-body-lg tabular-nums focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
            <div className="text-end shrink-0 min-w-[96px]">
              <span className={cx('font-label text-label-md block', short ? 'text-error' : 'text-on-surface-variant')}>{short ? t('pay.tooLittle') : t('pay.change')}</span>
              <span className={cx('font-title text-title-lg tabular-nums', short && 'text-error')}>{rs(Math.max(0, recv - total))}</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-xs">
            {quick.map((v, i) => (
              <button key={v} type="button" onClick={() => setReceived(String(v))} className={cx('min-h-[36px] px-md rounded-full font-label text-label-md tabular-nums', recv === v ? 'bg-primary text-on-primary' : 'bg-surface-container text-on-surface hover:bg-surface-container-high')}>
                {i === 0 ? t('pay.exact') : rs(v)}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <p className="rounded-lg bg-surface-container-low px-lg py-md text-body-md text-on-surface-variant">{t('pay.digitalNote')}</p>
      )}
      <p className="text-body-md text-on-surface-variant">{t('pay.stockNote', { n: totals.units, b: batches })}</p>
      <div className="grid grid-cols-[1fr_1.6fr] gap-sm">
        <Button kind="outline" onClick={onCancel}>{t('pay.cancel')}</Button>
        <Button disabled={short} onClick={() => onConfirm({ method, received: method === 'cash' && recv >= total ? recv : null })} className="tabular-nums">
          {printAfter ? t('s.bill.confirmPrint', { rs: rs(total) }) : t('pay.confirm', { rs: rs(total) })}
        </Button>
      </div>
    </Sheet>
  )
}

export default function Bill() {
  const { state, dispatch, notify } = useStore()
  const products = useMemo(() => buildProducts(state.items), [state.items])
  const byKey = useMemo(() => Object.fromEntries(products.map((p) => [p.key, p])), [products])
  const totals = useMemo(() => {
    const tot = cartTotals(state.items, state.cart)
    tot.lines.forEach((l) => { l.name = byKey[l.key]?.name ?? l.key })
    return tot
  }, [state.items, state.cart, byKey])

  const [q, setQ] = useState('')
  const [heard, setHeard] = useState(null)
  const [scan, setScan] = useState(false)
  const [confirm, setConfirm] = useState(null) // null | 'mobile' | 'desktop'
  const [method, setMethod] = useState('cash')
  const [discOpen, setDiscOpen] = useState(state.cart.discount?.value > 0)
  const inputM = useRef(null)
  const inputD = useRef(null)
  // voice results arrive later, so read the latest state from a ref
  const live = useRef({ state, products })
  live.current = { state, products }

  const voiceLang = state.settings.voiceLang || 'en-IN'
  const setVoiceLang = (v) => dispatch({ type: 'settings', settings: { voiceLang: v } })

  const run = (text, via) => {
    const { state: st, products: ps } = live.current
    const inCart = Object.fromEntries(st.cart.lines.map((l) => [l.key, l.qty]))
    const results = []
    for (const item of parseCommand(text).items) {
      if (item.intent === 'remove') {
        const inBill = ps.filter((p) => inCart[p.key])
        const r = matchProduct(item.terms, inBill)
        const p = r.product || r.candidates?.[0]
        if (!p) { results.push({ kind: 'notInCart', phrase: item.phrase }); continue }
        if (item.qtyGiven && item.qty < inCart[p.key]) {
          inCart[p.key] -= item.qty
          dispatch({ type: 'cartSet', key: p.key, qty: inCart[p.key] })
          results.push({ kind: 'reduced', product: p, qty: inCart[p.key] })
        } else {
          delete inCart[p.key]
          dispatch({ type: 'cartRemove', key: p.key })
          results.push({ kind: 'removed', product: p })
        }
        continue
      }
      const r = matchProduct(item.terms, ps)
      if (r.status === 'matched') {
        const p = r.product
        const room = p.available - (inCart[p.key] || 0)
        if (room <= 0) { results.push({ kind: 'noStock', product: p }); continue }
        const qty = Math.min(item.qty, room)
        inCart[p.key] = (inCart[p.key] || 0) + qty
        dispatch({ type: 'cartAdd', key: p.key, qty, via })
        results.push({ kind: qty < item.qty ? 'partial' : 'added', product: p, qty })
      } else if (r.status === 'ambiguous') {
        results.push({ kind: 'choose', candidates: r.candidates, qty: item.qty, phrase: item.phrase, via })
      } else if (r.status === 'unavailable') {
        results.push({ kind: 'unavailable', product: r.product, reason: r.reason })
      } else {
        results.push({ kind: 'notFound', phrase: item.phrase })
      }
    }
    setHeard({ text, via, results })
  }

  const speech = useSpeech({
    lang: voiceLang,
    onResult: (alts) => {
      const ps = live.current.products
      const best = alts.reduce((a, b) => (resolvable(b, ps) > resolvable(a, ps) ? b : a), alts[0])
      run(best, 'voice')
    },
  })
  const onMic = () => (speech.status === 'listening' ? speech.stop() : speech.start())

  const addOne = (p, via = 'manual') => {
    const room = p.available - (state.cart.lines.find((l) => l.key === p.key)?.qty || 0)
    if (room <= 0) { notify(t('bill.r.noStock', { name: p.name })); return }
    dispatch({ type: 'cartAdd', key: p.key, qty: 1, via })
  }

  const choose = (i, p) => {
    const r = heard.results[i]
    const room = p.available - (state.cart.lines.find((l) => l.key === p.key)?.qty || 0)
    const qty = Math.min(r.qty, room)
    const results = heard.results.slice()
    if (qty <= 0) results[i] = { kind: 'noStock', product: p }
    else {
      dispatch({ type: 'cartAdd', key: p.key, qty, via: r.via })
      results[i] = { kind: qty < r.qty ? 'partial' : 'added', product: p, qty }
    }
    setHeard({ ...heard, results })
  }
  const skip = (i) => setHeard({ ...heard, results: heard.results.filter((_, j) => j !== i) })

  const submit = (e) => {
    e.preventDefault()
    if (!q.trim()) return
    run(q.trim(), 'typed')
    setQ('')
  }

  const onScan = (code) => {
    setScan(false)
    const p = findByBarcode(code, products)
    if (!p) { notify(t('bill.notFoundBarcode', { code })); return }
    if (p.status !== 'ok') { setHeard({ text: p.name, via: 'scan', results: [{ kind: 'unavailable', product: p, reason: p.status }] }); return }
    addOne(p, 'scan')
    notify(t('bill.scanned', { name: p.name }))
  }

  const confirmSale = (payment) => {
    const at = Date.now()
    const vias = state.cart.lines.map((l) => l.via)
    const source = vias.every((v) => v === 'voice') ? 'voice' : vias.some((v) => v === 'voice') ? 'mixed' : 'manual'
    const check = buildSale(state.items, state.cart, { seq: state.saleSeq, payment, source, at: new Date(at) })
    const printAfter = confirm === 'desktop'
    setConfirm(null)
    if (check.error) { notify(t('pay.stockChanged')); return }
    dispatch({ type: 'checkout', payment, source, at })
    go(`/sale/s${at}?new=1${printAfter ? '&print=1' : ''}`)
  }

  const clearBill = () => {
    dispatch({ type: 'cartClear' })
    setHeard(null)
    setDiscOpen(false)
    notify(t('bill.cleared'))
  }

  const results = q.trim() ? searchProducts(q, products).slice(0, 6) : []
  const sellFirst = products.filter((p) => p.status === 'ok' && p.discount > 0).slice(0, 8)
  const empty = !totals.lines.length
  const heardProps = { onChoose: choose, onSkip: skip, onDismiss: () => setHeard(null), onSearch: (phrase) => { setQ(phrase); setHeard(null); (inputD.current?.offsetParent ? inputD : inputM).current?.focus() } }

  const searchBar = (ref) => (
    <form onSubmit={submit} className="flex items-center gap-sm">
      <SearchInput inputRef={ref} value={q} onChange={setQ} placeholder={t('s.bill.searchPh')} className="flex-1" enterKeyHint="go" />
      {q.trim() ? (
        <button type="submit" aria-label={t('bill.run')} className="w-[44px] h-[44px] rounded bg-primary text-on-primary grid place-items-center shrink-0 hover:bg-primary-container">
          <Icon name="keyboard_return" size={20} className="flip-rtl" />
        </button>
      ) : (
        <button type="button" onClick={() => setScan(true)} aria-label={t('bill.scan')} className="w-[44px] h-[44px] rounded bg-surface-container-lowest border border-outline-variant grid place-items-center text-on-surface hover:bg-surface-container shrink-0">
          <Icon name="qr_code_scanner" size={20} />
        </button>
      )}
    </form>
  )

  const searchResults = q.trim() !== '' && (
    <div className="bg-surface-container-lowest border border-outline-variant rounded-lg divide-y divide-outline-variant overflow-hidden">
      {results.length ? results.map((p) => (
        <button key={p.key} disabled={p.status !== 'ok'} onClick={() => { addOne(p); setQ('') }} className="w-full flex items-center gap-md px-lg py-md hover:bg-surface-container-low text-start disabled:opacity-50">
          <div className="flex-1 min-w-0">
            <p className="font-title text-title-md text-on-surface truncate"><Name>{p.name}</Name></p>
            <p className="text-body-md text-on-surface-variant tabular-nums">{rs(p.price)} · {p.status === 'ok' ? pcs(p.available) : t(p.status === 'expired' ? 'bill.expiredTag' : 'bill.soldoutTag')}</p>
          </div>
          <Icon name={p.status === 'ok' ? 'add_circle' : 'block'} size={22} className={p.status === 'ok' ? 'text-primary' : 'text-on-surface-variant'} />
        </button>
      )) : <p className="px-lg py-md text-body-md text-on-surface-variant">{t('bill.noResults', { q: <bdi>{q}</bdi> })}</p>}
    </div>
  )

  const extras = (
    <>
      {empty && !heard && !q && (
        <div className="flex flex-col gap-sm">
          <span className="font-label text-label-md text-on-surface-variant inline-flex items-center gap-xs px-xs"><Icon name="auto_awesome" size={16} /> {t('bill.tryIt')}</span>
          <div className="flex flex-wrap gap-xs">
            {SAMPLES.map((s) => (
              <button key={s} dir="auto" onClick={() => run(s, 'typed')} className="min-h-[36px] px-md py-xs rounded-full bg-surface-container text-on-surface font-label text-label-md hover:bg-surface-container-high text-start">{s}</button>
            ))}
          </div>
        </div>
      )}
      {sellFirst.length > 0 && (
        <div className="flex flex-col gap-sm">
          <span className="font-label text-label-md text-on-surface-variant px-xs">{t('bill.sellFirst')}</span>
          <div className="flex gap-xs overflow-x-auto no-scrollbar pb-xs">
            {sellFirst.map((p) => (
              <button key={p.key} onClick={() => addOne(p)} className="min-h-[36px] px-md rounded-full bg-sticker text-on-sticker font-label text-label-md shrink-0 inline-flex items-center gap-xs hover:opacity-90">
                <Icon name="add" size={16} /><Name>{p.name}</Name> <span className="tabular-nums font-semibold">{rs(p.price)}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  )

  const lineMeta = (l, desktop) => {
    const first = l.parts[0]
    const unit = first?.unit ?? byKey[l.key]?.price ?? 0
    const each = t('bill.each', { rs: rs(unit) })
    if (l.mixed) return partsNote({ ...l, qty: l.sold })
    if (first?.discountPct) return <><s>{rs(first.list)}</s> {each} · <span dir="ltr">-{first.discountPct}%</span></>
    if (desktop && first) {
      const tone = daysLeft(first.expiry) <= 1 ? '!text-error' : daysLeft(first.expiry) <= 7 ? '!text-warning' : '!text-on-surface-variant'
      return <>{each} · <Stamp expiry={first.expiry} className={cx('!bg-transparent !p-0', tone)} /></>
    }
    return l.parts.length > 1 ? `${each} · ${t('s.bill.oldestFirst')}` : each
  }

  const stepper = (l, size) => (
    <Stepper
      size={size}
      value={l.qty}
      onMinus={() => dispatch({ type: 'cartSet', key: l.key, qty: l.qty - 1 })}
      onPlus={() => dispatch({ type: 'cartSet', key: l.key, qty: l.qty + 1 })}
      plusDisabled={l.qty >= (byKey[l.key]?.available ?? l.qty)}
    />
  )

  const removeBtn = (l) => (
    <button onClick={() => dispatch({ type: 'cartRemove', key: l.key })} aria-label={t('bill.removeLine', { name: l.name })} className="w-9 h-9 grid place-items-center rounded text-on-surface-variant hover:text-error hover:bg-error-container shrink-0">
      <Icon name="delete" size={18} />
    </button>
  )

  const emptyBill = (
    <div className="border border-dashed border-outline-variant rounded-lg p-xl text-center flex flex-col gap-xs">
      <p className="font-title text-title-md text-on-surface">{t('bill.emptyT')}</p>
      <p className="text-body-md text-on-surface-variant">{t('bill.emptyB')}</p>
    </div>
  )

  const summaryRows = totals.markdown > 0 && (
    <div className="flex flex-col gap-xs text-body-md">
      <div className="flex justify-between text-on-surface-variant"><span>{t('bill.mrp')}</span><span className="tabular-nums">{rs(totals.listTotal)}</span></div>
      <div className="flex justify-between text-primary"><span>{t('bill.markdown')}</span><span className="tabular-nums">-{rs(totals.markdown)}</span></div>
    </div>
  )

  const problems = totals.problems.length > 0

  return (
    <>
      <Page
        header={
          <PageHeader
            className="lg:hidden"
            sub={t('s.bill.pos')}
            subClass="text-primary font-semibold"
            title={t('bill.title')}
            actions={<IconButton icon="history" label={t('bill.history')} onClick={() => go('/sales')} />}
          />
        }
        className="lg:pb-2xl"
      >
        {/* phone */}
        <div className="flex flex-col gap-lg lg:hidden">
          <VoiceHero speech={speech} voiceLang={voiceLang} setVoiceLang={setVoiceLang} onMic={onMic} heard={heard} heardProps={heardProps} />
          {searchBar(inputM)}
          {searchResults}
          {extras}
          <section className="flex flex-col gap-sm">
            <div className="flex items-center justify-between px-xs">
              <h2 className="font-title text-title-md text-on-surface">{t('s.bill.billCount', { pcs: pcs(totals.units) })}</h2>
              {!empty && <button onClick={clearBill} className="text-primary font-label text-label-lg">{t('bill.clear')}</button>}
            </div>
            {empty ? emptyBill : (
              <div className="flex flex-col gap-sm">
                {totals.lines.map((l) => (
                  <article key={l.key} className={cx('border rounded-lg p-lg flex flex-col gap-md animate-enter', l.short ? 'bg-error-container/40 border-error/40' : 'bg-surface-container-lowest border-outline-variant')}>
                    <div className="flex items-start justify-between gap-md">
                      <div className="min-w-0">
                        <h3 className="font-title text-title-md text-on-surface truncate"><Name>{l.name}</Name></h3>
                        <p className="text-body-md text-on-surface-variant tabular-nums">{lineMeta(l)}</p>
                      </div>
                      <span className="font-title text-title-lg text-on-surface tabular-nums shrink-0">{rs(l.total)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-sm">
                      {stepper(l)}
                      <div className="flex items-center gap-sm min-w-0">
                        {l.parts[0] && <Stamp expiry={l.parts[0].expiry} />}
                        <span className="font-label text-label-md text-on-surface-variant tabular-nums whitespace-nowrap">{t('s.bill.inStock', { n: byKey[l.key]?.available ?? 0 })}</span>
                        {removeBtn(l)}
                      </div>
                    </div>
                    {l.short > 0 && <p className="font-label text-label-md text-error">{t('bill.short', { n: l.sold })}</p>}
                  </article>
                ))}
              </div>
            )}
          </section>
          {!empty && (
            <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-lg flex flex-col gap-md">
              {summaryRows}
              <Discount discount={state.cart.discount} dispatch={dispatch} open={discOpen} setOpen={setDiscOpen} amount={totals.discount} />
              <div className="pt-sm border-t border-outline-variant flex flex-col gap-sm">
                <span className="font-label text-label-md text-on-surface-variant">{t('pay.method')}</span>
                <PayMethods value={method} onChange={setMethod} />
              </div>
            </section>
          )}
        </div>

        {/* laptop */}
        <div className="hidden lg:grid grid-cols-1 xl:grid-cols-12 gap-xl items-start">
          <section className="xl:col-span-5 flex flex-col gap-lg">
            <VoiceHero desktop speech={speech} voiceLang={voiceLang} setVoiceLang={setVoiceLang} onMic={onMic} heard={heard} heardProps={heardProps} />
            {searchBar(inputD)}
            {searchResults}
            {extras}
          </section>
          <section className="xl:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-xl p-xl flex flex-col gap-lg">
            <div className="flex items-center justify-between pb-md border-b border-outline-variant gap-md">
              <div>
                <h2 className="font-headline text-headline-md text-on-surface">{t('s.bill.current', { pcs: pcs(totals.units) })}</h2>
                <p className="text-body-md text-on-surface-variant">{t('s.bill.deducts')}</p>
              </div>
              <div className="flex items-center gap-md">
                <button onClick={() => go('/sales')} className="text-on-surface-variant font-label text-label-lg inline-flex items-center gap-xs hover:text-on-surface"><Icon name="history" size={18} />{t('bill.history')}</button>
                {!empty && <button onClick={clearBill} className="text-primary font-label text-label-lg">{t('s.bill.clearBill')}</button>}
              </div>
            </div>
            {empty ? emptyBill : (
              <div className="divide-y divide-outline-variant">
                {totals.lines.map((l) => (
                  <div key={l.key} className={cx('py-md flex items-center justify-between gap-md', l.short && 'bg-error-container/40 -mx-sm px-sm rounded')}>
                    <div className="min-w-0">
                      <p className="font-title text-title-md text-on-surface truncate"><Name>{l.name}</Name></p>
                      <p className="text-body-md text-on-surface-variant tabular-nums">{lineMeta(l, true)}</p>
                      {l.short > 0 && <p className="font-label text-label-md text-error">{t('bill.short', { n: l.sold })}</p>}
                    </div>
                    <div className="flex items-center gap-lg shrink-0">
                      {stepper(l, 'sm')}
                      <span className="font-title text-title-lg tabular-nums w-24 text-end">{rs(l.total)}</span>
                      {removeBtn(l)}
                    </div>
                  </div>
                ))}
              </div>
            )}
            {!empty && (
              <>
                <div className="flex flex-col gap-md pt-md border-t border-outline-variant">
                  {summaryRows}
                  <Discount discount={state.cart.discount} dispatch={dispatch} open={discOpen} setOpen={setDiscOpen} amount={totals.discount} />
                </div>
                <div className="pt-md border-t border-outline-variant">
                  <PayMethods value={method} onChange={setMethod} tall />
                </div>
              </>
            )}
            <div className="pt-lg border-t border-outline-variant flex items-center justify-between gap-md">
              <div>
                <span className="font-label text-label-md text-on-surface-variant block">{t('s.bill.totalPcs', { pcs: pcs(totals.units) })}</span>
                <span className="font-headline text-display-lg text-on-surface tabular-nums whitespace-nowrap">{rs(totals.total)}</span>
              </div>
              <button
                disabled={empty || problems}
                onClick={() => setConfirm('desktop')}
                className="min-h-[52px] px-2xl rounded bg-primary text-on-primary font-label text-label-lg inline-flex items-center justify-center hover:bg-primary-container disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {t('s.bill.confirmPrintBtn')}
              </button>
            </div>
          </section>
        </div>
      </Page>

      {/* phone: sticky total bar above the dock */}
      {!empty && (
        <div className="lg:hidden fixed bottom-dock inset-x-0 z-20 max-w-2xl mx-auto bg-surface-container-lowest border-t border-outline-variant px-lg py-md flex items-center justify-between gap-md shadow-[0_-4px_16px_rgba(24,29,25,0.06)]">
          <div className="min-w-0">
            <span className="font-label text-label-md text-on-surface-variant block">{t('s.bill.totalPcs', { pcs: pcs(totals.units) })}</span>
            <span className="font-headline text-display-lg-mobile text-on-surface tabular-nums leading-none">{rs(totals.total)}</span>
          </div>
          <button disabled={problems} onClick={() => setConfirm('mobile')} className="min-h-[48px] px-xl rounded bg-primary text-on-primary font-label text-label-lg inline-flex items-center justify-center hover:bg-primary-container shrink-0 disabled:opacity-40">
            {t('bill.review')}
          </button>
        </div>
      )}

      {confirm && <ConfirmSheet totals={totals} method={method} setMethod={setMethod} onCancel={() => setConfirm(null)} onConfirm={confirmSale} printAfter={confirm === 'desktop'} />}
      {scan && (
        <Scanner
          onResult={onScan}
          onClose={() => setScan(false)}
          demoCodes={products.filter((p) => p.status === 'ok' && p.barcodes.length).map((p) => p.barcodes[0])}
        />
      )}
    </>
  )
}

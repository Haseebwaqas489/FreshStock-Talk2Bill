import { useState } from 'react'
import { useStore } from '../store'
import { CATALOG, CATEGORIES, SUPPLIERS, isoFromOffset } from '../data'
import { t, cat, supplier } from '../i18n'
import { Page, PageHeader, Icon, Field, Chip, inputCls, back, go, cx } from '../components/ui'
import Scanner from '../components/Scanner'

const QUICK = [3, 7, 12, 30]

const fromItem = (it) => ({
  name: it.name, category: it.category, qty: String(it.qty), cost: String(it.cost), price: String(it.price),
  expiry: it.expiry, shelf: it.shelf === 'Unassigned' ? '' : it.shelf, supplier: it.supplier,
  barcode: it.barcode === '—' ? '' : it.barcode, minQty: it.minQty ? String(it.minQty) : '',
})

export default function Add({ query }) {
  const { state, dispatch, notify } = useStore()
  const editId = query.get('edit')
  const editing = editId && state.items.find((x) => x.id === editId)
  const restockFrom = query.get('from') && state.items.find((x) => x.id === query.get('from'))

  const [scan, setScan] = useState(query.get('scan') === '1')
  const [f, setF] = useState(() => {
    if (editing) return fromItem(editing)
    if (restockFrom) return { ...fromItem(restockFrom), qty: String(Math.max(restockFrom.minQty * 2, 12)), expiry: isoFromOffset(7) }
    return { name: '', category: 'Dairy', qty: '12', cost: '', price: '', expiry: isoFromOffset(7), shelf: '', supplier: 'Local wholesale', barcode: '', minQty: '' }
  })
  const [errors, setErrors] = useState({})
  const [found, setFound] = useState(null)

  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target ? e.target.value : e }))

  const onScan = (code) => {
    setScan(false)
    const hit = CATALOG.find((c) => c.barcode === code) || state.items.find((c) => c.barcode === code)
    if (hit) {
      setF((p) => ({ ...p, barcode: code, name: hit.name, category: hit.category, cost: String(hit.cost), price: String(hit.price), supplier: hit.supplier, expiry: isoFromOffset(hit.shelfLife ?? 7) }))
      setFound(hit.name)
    } else {
      setF((p) => ({ ...p, barcode: code }))
      setFound('')
    }
  }

  const save = (e) => {
    e.preventDefault()
    const err = {}
    if (!f.name.trim()) err.name = 'err.name'
    if (!(Number(f.qty) > 0) && !editing) err.qty = 'err.qty'
    if (!(Number(f.price) > 0)) err.price = 'err.price'
    if (Number(f.cost) > Number(f.price)) err.cost = 'err.cost'
    if (!f.expiry) err.expiry = 'err.expiry'
    setErrors(err)
    if (Object.keys(err).length) return
    const item = {
      name: f.name.trim(),
      category: f.category,
      qty: Math.max(0, Number(f.qty) || 0),
      cost: Number(f.cost) || Number(f.price) * 0.85,
      price: Number(f.price),
      expiry: f.expiry,
      shelf: f.shelf.trim() || 'Unassigned',
      supplier: f.supplier,
      barcode: f.barcode || '—',
      minQty: Number(f.minQty) || 0,
    }
    if (editing) {
      dispatch({ type: 'edit', id: editing.id, item })
      notify(t('s.add.updated', { name: item.name }))
      go(`/item/${editing.id}`)
    } else {
      dispatch({ type: 'add', item })
      notify(t('toast.added', { name: item.name }))
      go('/stock')
    }
  }

  const e = (k) => (errors[k] ? t(errors[k]) : null)

  return (
    <Page
      header={<PageHeader onBack={() => back('/stock')} sub={editing ? editing.name : restockFrom ? t('s.add.restock') : t('s.add.sub')} title={editing ? t('s.add.editTitle') : t('s.add.title')} />}
      bodyClass="lg:max-w-3xl"
    >
      <section className="bg-secondary-container rounded-lg p-lg flex items-center justify-between gap-md">
        <div className="flex items-center gap-md min-w-0">
          <div className="w-11 h-11 rounded-md bg-primary text-on-primary grid place-items-center shrink-0">
            <Icon name="qr_code_scanner" size={24} />
          </div>
          <div className="min-w-0">
            <h2 className="font-title text-title-md text-on-secondary-container">{t('add.scan')}</h2>
            <p className="text-body-md text-on-secondary-container/80">{t('s.add.scanSub')}</p>
          </div>
        </div>
        <button type="button" onClick={() => setScan(true)} className="min-h-[40px] px-md rounded bg-primary text-on-primary font-label text-label-md shrink-0 hover:bg-primary-container">{t('s.add.scanBtn')}</button>
      </section>

      {found !== null && (
        <div className="rounded-lg px-lg py-md bg-success-container text-on-success-container text-body-md flex items-center gap-sm" role="status">
          <Icon name={found ? 'check_circle' : 'info'} size={20} />
          {found ? t('add.found', { name: found }) : t('add.new', { code: f.barcode })}
        </div>
      )}

      <form onSubmit={save} noValidate className="bg-surface-container-lowest border border-outline-variant rounded-lg p-xl flex flex-col gap-lg">
        <Field label={t('add.name')} error={e('name')}>
          <input type="text" value={f.name} onChange={set('name')} placeholder={t('add.namePh')} className={inputCls(errors.name)} />
        </Field>
        <div className="grid grid-cols-2 gap-md">
          <Field label={t('add.category')}>
            <select value={f.category} onChange={set('category')} className={cx(inputCls(), 'text-body-md')}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{cat(c)}</option>)}
            </select>
          </Field>
          <Field label={t('s.add.shelf')}>
            <input type="text" value={f.shelf} onChange={set('shelf')} placeholder={t('add.shelfPh')} className={cx(inputCls(), 'text-body-md')} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-md">
          <Field label={t('s.add.qty')} error={e('qty')}>
            <input type="number" inputMode="numeric" min="0" value={f.qty} onChange={set('qty')} className={cx(inputCls(errors.qty), 'tabular-nums')} />
          </Field>
          <Field label={t('s.add.minQty')}>
            <input type="number" inputMode="numeric" min="0" value={f.minQty} onChange={set('minQty')} placeholder="0" className={cx(inputCls(), 'tabular-nums')} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-md">
          <Field label={t('s.add.cost')} error={e('cost')}>
            <input type="number" inputMode="numeric" min="0" value={f.cost} onChange={set('cost')} className={cx(inputCls(errors.cost), 'tabular-nums')} />
          </Field>
          <Field label={t('s.add.price')} error={e('price')}>
            <input type="number" inputMode="numeric" min="0" value={f.price} onChange={set('price')} className={cx(inputCls(errors.price), 'tabular-nums')} />
          </Field>
        </div>
        <div className="flex flex-col gap-sm">
          <span className="font-label text-label-md text-on-surface">{t('add.expiry')}</span>
          <div className="flex flex-wrap gap-xs">
            {QUICK.map((d) => (
              <Chip key={d} active={f.expiry === isoFromOffset(d)} onClick={() => setF((p) => ({ ...p, expiry: isoFromOffset(d) }))}>
                {d === 30 ? t('s.add.plusMonth') : t('s.add.plusDays', { n: d })}
              </Chip>
            ))}
          </div>
          <input type="date" value={f.expiry} onChange={set('expiry')} aria-label={t('add.expiry')} className={cx(inputCls(errors.expiry), 'text-body-md font-mono')} />
          {e('expiry') && <span className="font-label text-label-md text-error">{e('expiry')}</span>}
        </div>
        <Field label={t('s.add.supplier')}>
          <select value={f.supplier} onChange={set('supplier')} className={cx(inputCls(), 'text-body-md')}>
            {Object.entries(SUPPLIERS).map(([name, s]) => (
              <option key={name} value={name}>{s.returnDays ? t('s.add.supplierOpt', { name: supplier(name), d: s.returnDays }) : supplier(name)}</option>
            ))}
          </select>
        </Field>
        <button type="submit" className="w-full min-h-[48px] rounded bg-primary text-on-primary font-label text-label-lg flex items-center justify-center hover:bg-primary-container">
          {editing ? t('s.add.saveEdit') : t('s.add.save')}
        </button>
      </form>

      {scan && <Scanner onResult={onScan} onClose={() => setScan(false)} demoCodes={CATALOG.map((c) => c.barcode)} />}
    </Page>
  )
}

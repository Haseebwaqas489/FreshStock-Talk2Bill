import { useState } from 'react'
import { useStore } from '../store'
import { t } from '../i18n'
import { Icon, Logo, LangToggle, CatImg, inputCls } from '../components/ui'

export default function Welcome() {
  const { state, dispatch } = useStore()
  const [name, setName] = useState(state.shop.name)
  const [city, setCity] = useState(state.shop.city)
  const products = state.items.length

  const submit = (e) => {
    e.preventDefault()
    dispatch({ type: 'onboard', shop: { name: name.trim() || t('welcome.myShop'), city: city.trim() } })
    window.location.hash = '/home'
  }

  return (
    <form onSubmit={submit} className="min-h-screen flex flex-col justify-between max-w-md mx-auto px-lg py-xl gap-xl">
      <header className="flex items-center justify-between gap-md">
        <Logo size={40} sub={t('s.welcome.os')} />
        <LangToggle />
      </header>

      <main className="flex flex-col gap-xl flex-1 justify-center">
        <section className="flex flex-col gap-md">
          <div className="inline-flex items-center gap-xs self-start px-md py-xs rounded-full bg-secondary-container text-on-secondary-container">
            <Icon name="storefront" size={16} />
            <span className="font-label text-label-md">{t('s.welcome.badge')}</span>
          </div>
          <h1 className="font-headline text-display-lg-mobile text-on-surface text-balance">{t('s.welcome.title')}</h1>
          <p className="text-body-md text-on-surface-variant text-pretty">{t('s.welcome.lead')}</p>
        </section>

        <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-xl flex flex-col gap-lg">
          <h2 className="font-title text-title-lg text-on-surface">{t('s.welcome.setup')}</h2>
          <label className="flex flex-col gap-xs">
            <span className="font-label text-label-md text-on-surface">{t('welcome.shop')}</span>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder={t('s.welcome.shopPh')} className={inputCls()} />
          </label>
          <label className="flex flex-col gap-xs">
            <span className="font-label text-label-md text-on-surface">{t('s.welcome.city')}</span>
            <input type="text" value={city} onChange={(e) => setCity(e.target.value)} placeholder={t('s.welcome.cityPh')} className={inputCls()} />
          </label>
          <div className="grid grid-cols-3 gap-sm pt-xs">
            {[['Dairy', 's.welcome.f1'], ['Beverages', 's.welcome.f2'], ['Bakery', 's.welcome.f3']].map(([c, k]) => (
              <div key={k} className="bg-surface-container-low rounded-md p-md flex flex-col gap-xs items-center text-center">
                <CatImg category={c} className="w-10 h-10" round />
                <span className="font-label text-label-md text-on-surface">{t(k)}</span>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="flex flex-col gap-sm">
        <button type="submit" className="w-full min-h-[48px] px-xl py-md rounded bg-primary text-on-primary font-label text-label-lg flex items-center justify-center gap-sm hover:bg-primary-container transition-colors duration-tap">
          <span>{t('s.welcome.cta', { n: products })}</span>
          <Icon name="arrow_forward" size={20} className="flip-rtl" />
        </button>
        <p className="font-label text-label-md text-on-surface-variant text-center">{t('s.welcome.foot')}</p>
      </footer>
    </form>
  )
}

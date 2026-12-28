import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Check, Loader2, Lock, MapPin, Store } from 'lucide-react'
import { useCart, cartSubtotal } from '../store/cart'
import { useSettings } from '../lib/settings'
import { listProducts, placeOrder } from '../lib/api'
import type { Product } from '../lib/types'
import { usePoints } from '../lib/points'
import { codeOff, type RewardCode } from '../lib/rewards'
import { checkPromo, offerPromo, promoOff, type PromoCheck } from '../lib/promo'
import { CheckoutRewards } from '../components/CheckoutRewards'
import { BANK_NAME, CUSTOM_NOTE, PAYMENT_METHODS, PICKUP_NOTE, READY_TIME, colorName } from '../lib/constants'
import { cx, money } from '../lib/format'
import { Button, Card, Empty, Field, Input, Select, Textarea } from '../components/ui'
import { ItemThumb } from '../components/ItemThumb'
import { toast } from '../components/Toast'
import { Tick, useProgress } from '../components/Feedback'
import { CheckoutPhoneSummary } from '../components/phone/CheckoutPhoneSummary'
import { CheckoutPhoneBar } from '../components/phone/CheckoutPhoneBar'
import { usePhone } from '../lib/usePhone'
import { nudge, sfx } from '../lib/feedback'
import { gaItem, track } from '../lib/analytics'
import { markOrdered } from '../lib/push'

export default function Checkout() {
  const { items, clear } = useCart()
  const { settings } = useSettings()
  const nav = useNavigate()
  const [f, setF] = useState({ customer_name: '', email: '', phone: '', fulfillment: 'delivery' as 'delivery' | 'pickup', address: '', notes: '', payment_method: PAYMENT_METHODS[0] })
  const [busy, setBusy] = useState(false)
  const [products, setProducts] = useState<Product[]>([])
  const [credit, setCredit] = useState(false)
  const [rewardCode, setRewardCode] = useState<RewardCode | null>(null)
  const [promoText, setPromoText] = useState('')
  const [promo, setPromo] = useState<PromoCheck | null>(null)
  const [promoBusy, setPromoBusy] = useState(false)
  // A code on offer to the next buyer of something in this bag (e.g. FIRST1 on 11/11 FRTB).
  const [offer, setOffer] = useState<PromoCheck | null>(null)
  const bagProducts = items.filter((i) => i.kind === 'catalog' && i.product_id).map((i) => i.product_id!).sort().join(',')
  useEffect(() => { offerPromo(bagProducts ? bagProducts.split(',') : []).then(setOffer).catch(() => setOffer(null)) }, [bagProducts])
  const applyPromo = async () => {
    if (!promoText.trim()) return
    setPromoBusy(true)
    try {
      const r = await checkPromo(promoText)
      if (!r.ok) { setPromo(null); return toast.error(r.reason ?? 'That promo code isn’t valid') }
      if (!promoOff(r, items)) { setPromo(null); return toast.error(`${r.code} is for ${r.product_name ?? 'a different tee'}: add it to your bag first.`) }
      setPromo(r); sfx('success')
    } catch (e) { toast.error((e as Error).message) } finally { setPromoBusy(false) }
  }
  const rules = usePoints((s) => s.rules)
  const refreshPoints = usePoints((s) => s.refresh)
  useEffect(() => { listProducts().then(setProducts).catch(() => {}) }, [])
  // Once per visit to checkout, with what is in the bag at that moment.
  useEffect(() => {
    if (items.length) track('begin_checkout', { currency: 'TTD', value: cartSubtotal(items), items: items.map((i) => gaItem({ id: i.product_id ?? i.kind, name: i.name, price: i.unit_price, qty: i.qty, variant: `${i.color} · ${i.size}` })) })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useProgress(busy)
  // Phones (under 768px) get a short summary on top and the Place order button pinned in thumb reach.
  const phone = usePhone()
  // The pinned button steps aside while the keyboard is up (a text field has focus), so it never covers the field.
  const [typing, setTyping] = useState(false)
  const isTextField = (el: EventTarget | null) => el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && !['checkbox', 'radio', 'button', 'submit'].includes(el.type))
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })

  const sub = cartSubtotal(items)
  const shipping = f.fulfillment === 'pickup' || (settings.free_shipping_over > 0 && sub >= settings.free_shipping_over) ? 0 : settings.shipping_fee
  const credited = credit ? Math.min(rules.credit_ttd, sub) : 0
  const codeTaken = codeOff(rewardCode, items)
  const promoTaken = promoOff(promo, items)
  const total = sub + shipping - credited - codeTaken - promoTaken

  // How far through the form they are, shown as steps above it.
  // Payment only ticks once the two sections above it are filled in, so an empty form never reads as part-done.
  const contactDone = !!(f.customer_name.trim() && /\S+@\S+\.\S+/.test(f.email) && f.phone.trim())
  const deliveryDone = f.fulfillment === 'pickup' || !!f.address.trim()
  const steps = [
    { name: 'Contact', done: contactDone },
    { name: 'Delivery', done: deliveryDone },
    { name: 'Payment', done: contactDone && deliveryDone && !!f.payment_method },
  ]
  const deposit = Math.ceil(total / 2)
  const toFree = settings.free_shipping_over > 0 && f.fulfillment === 'delivery' ? settings.free_shipping_over - sub : 0
  const ready = steps.filter((s) => s.done).length

  if (!items.length) return <div className="mx-auto max-w-xl px-4 py-20"><Empty title="Your bag is empty"><Link to="/shop" className="text-acid">Go shopping</Link></Empty></div>

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (f.fulfillment === 'delivery' && !f.address.trim()) { nudge(document.getElementById('checkout-address')); return toast.error('Please add a delivery address.') }
    setBusy(true)
    try {
      const placed = items.map((i) => gaItem({ id: i.product_id ?? i.kind, name: i.name, price: i.unit_price, qty: i.qty, variant: `${i.color} · ${i.size}` }))
      const { code } = await placeOrder({ ...f, email: f.email.trim().toLowerCase(), items, use_credit: credit, reward_code: rewardCode?.code, promo_code: promoTaken ? promo?.code : undefined }, settings)
      markOrdered()
      track('purchase', { transaction_id: code, currency: 'TTD', value: total, shipping, payment_type: f.payment_method, items: placed })
      sfx('success')
      clear()
      refreshPoints()
      try { localStorage.removeItem('sp.designer.draft') } catch { /* ignore */ }
      nav(`/order/${code}?email=${encodeURIComponent(f.email.trim().toLowerCase())}&new=1`)
    } catch (err) {
      toast.error((err as Error).message || 'Could not place the order.')
    } finally { setBusy(false) }
  }

  // On phones, text fields use 16px type so iPhones don't zoom in on tap.
  const phoneText = 'max-md:text-base'

  return (
    <form id="checkout-form" onSubmit={submit} onInvalidCapture={(e) => { sfx('error'); nudge(e.target, false) }}
      onFocusCapture={(e) => { if (phone && isTextField(e.target)) setTyping(true) }}
      onBlurCapture={(e) => { if (phone && !isTextField(e.relatedTarget)) setTyping(false) }}
      className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-12 max-md:gap-5 max-md:pb-40 max-md:pt-6 lg:grid-cols-[minmax(0,1fr)_400px]">
      <div className="min-w-0 space-y-6 max-md:space-y-4">
        <h1 className="font-poster text-5xl max-md:text-3xl max-md:uppercase max-md:leading-none">Checkout</h1>
        <ol className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider" aria-label={`${ready} of ${steps.length} sections complete`}>
          {steps.map((s, i) => (
            <li key={s.name} className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2">
              <span className={cx('grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 transition duration-300', s.done ? 'border-acid bg-acid text-white' : 'border-ink-700 text-ink-400')}>
                {s.done ? <Check size={13} strokeWidth={3} className="animate-pop-check" /> : i + 1}
              </span>
              <span className={cx('truncate tracking-normal transition-colors sm:tracking-wider', s.done ? 'text-black' : 'text-ink-400')}>{s.name}</span>
              {i < steps.length - 1 && <span className="h-0.5 min-w-2 flex-1 overflow-hidden rounded-full bg-ink-800"><span className={cx('block h-full origin-left bg-acid transition-transform duration-500', s.done ? 'scale-x-100' : 'scale-x-0')} /></span>}
            </li>
          ))}
        </ol>
        {phone && <CheckoutPhoneSummary items={items} total={total} />}
        <Card className="space-y-4 max-md:p-4">
          <h2 className="font-display text-lg font-bold">Contact</h2>
          <Field label="Full name"><Input required value={f.customer_name} onChange={set('customer_name')} autoComplete="name" className={phoneText} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Email" hint="We use this to look up your order."><Input required type="email" value={f.email} onChange={set('email')} autoComplete="email" inputMode="email" className={phoneText} /></Field>
            <Field label="Phone / WhatsApp"><Input required value={f.phone} onChange={set('phone')} autoComplete="tel" inputMode="tel" className={phoneText} /></Field>
          </div>
        </Card>
        <Card className="space-y-4 max-md:p-4">
          <h2 className="font-display text-lg font-bold">Delivery</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {([['delivery', MapPin, 'Deliver to me', `${money(settings.shipping_fee)}${settings.free_shipping_over > 0 ? `, free over ${money(settings.free_shipping_over)}` : ''}`], ['pickup', Store, 'I will collect', 'Free']] as const).map(([v, Icon, t, d]) => (
              <button type="button" key={v} aria-pressed={f.fulfillment === v} onClick={() => { if (f.fulfillment !== v) sfx('select'); setF({ ...f, fulfillment: v }) }} className={cx('flex items-center gap-3 rounded-xl border p-4 text-left transition active:scale-[.98]', f.fulfillment === v ? 'border-acid bg-acid/10' : 'border-ink-700 hover:border-ink-400')}>
                <Icon className={f.fulfillment === v ? 'text-acid' : 'text-ink-400'} />
                <span><b className="block text-sm">{t}</b><span className="text-xs text-ink-400">{d}</span></span>
              </button>
            ))}
          </div>
          {f.fulfillment === 'pickup' && <p className="text-sm text-ink-400">{PICKUP_NOTE}</p>}
          {toFree > 0 && <p className="text-sm text-ink-400">Add {money(toFree)} more for free delivery.</p>}
          {f.fulfillment === 'delivery' && <Field label="Delivery address"><Textarea id="checkout-address" value={f.address} onChange={set('address')} autoComplete="street-address" className={phoneText} /></Field>}
          <Field label="Notes (optional)"><Textarea value={f.notes} onChange={set('notes')} placeholder="Deadline, event date, special requests…" className={phoneText} /></Field>
        </Card>
        {/* The wrapper only tightens the rewards card's padding on phones, to match the cards around it. */}
        <div className="max-md:[&>div]:p-4"><CheckoutRewards items={items} products={products} credit={credit} setCredit={setCredit} code={rewardCode} setCode={setRewardCode} /></div>
        <Card className="space-y-4 max-md:p-4">
          <h2 className="font-display text-lg font-bold">Payment</h2>
          <Field label="How would you like to pay?">
            <Select value={f.payment_method} onChange={set('payment_method')} className={phoneText}>{PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}</Select>
          </Field>
          <div className="space-y-1.5 rounded-xl border border-ink-700 bg-white p-3 text-sm">
            <p className="font-semibold">Pay by bank transfer to {BANK_NAME}.</p>
            <p>{f.payment_method === PAYMENT_METHODS[0] ? <>Amount to pay now: <b>{money(total)}</b>.</> : <>Deposit to pay now: <b>{money(deposit)}</b>, balance of {money(total - deposit)} before {f.fulfillment === 'pickup' ? 'collection' : 'delivery'}.</>}</p>
            <p className="text-ink-400">Our account details and your order code, to use as the payment reference, show on the next screen. We start once your payment reflects, and orders are {READY_TIME}.</p>
            {items.some((i) => i.kind === 'custom') && <p className="text-ink-400">{CUSTOM_NOTE}</p>}
          </div>
        </Card>
      </div>

      {/* On phones this sits after the form as the promo code and the full breakdown; the items are in the summary on top. */}
      <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
        <Card className="max-md:p-4">
          <h2 className="mb-4 font-display text-lg font-bold max-md:mb-0">{phone ? 'Your total' : 'Order summary'}</h2>
          <ul className="max-h-80 space-y-4 overflow-y-auto max-md:hidden">
            {items.map((it) => (
              <li key={it.id} className="flex gap-3">
                <ItemThumb item={it} className="h-16 w-14 shrink-0" />
                <div className="flex min-w-0 flex-1 flex-wrap justify-between gap-x-3">
                  <div className="min-w-0 grow basis-36 text-sm">
                    <p className="font-semibold">{it.name} <span className="text-ink-400">× {it.qty}</span></p>
                    <p className="text-xs text-ink-400">{colorName(it.color)} · {it.size}{it.reward && <span className="ml-1 font-semibold text-acid">· Reward</span>}</p>
                  </div>
                  <p className="text-sm font-semibold">{money(it.qty * it.unit_price)}</p>
                </div>
              </li>
            ))}
          </ul>
          {offer && promo?.code !== offer.code && (
            <div className="mt-5 rounded-xl border border-acid bg-acid/10 p-3 text-sm">
              <p className="font-semibold">You&rsquo;re early. {offer.percent}% off your {offer.product_name ?? 'tee'} with code <span className="font-mono">{offer.code}</span>.</p>
              <p className="mt-1 text-xs text-ink-400">Only for this checkout{offer.needs_account ? ', signed in' : ''}. The offer ends once this order is placed.</p>
              <Button type="button" size="sm" className="mt-2" onClick={() => { setPromoText(offer.code!); setPromo(promoOff(offer, items) ? offer : null); if (promoOff(offer, items)) sfx('success') }}>Use {offer.code}</Button>
            </div>
          )}
          <div className="mt-5 flex gap-2">
            <Input aria-label="Promo code" placeholder="Promo code" value={promoText} onChange={(e) => { setPromoText(e.target.value.toUpperCase()); setPromo(null) }}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); applyPromo() } }} className={cx('uppercase', phoneText)} />
            <Button type="button" variant="outline" onClick={applyPromo} disabled={promoBusy || !promoText.trim()}>{promoBusy ? <Loader2 size={14} className="animate-spin" /> : 'Apply'}</Button>
          </div>
          <div className="mt-5 space-y-2 border-t border-ink-800 pt-4 text-sm">
            <div className="flex flex-wrap justify-between gap-x-3"><span className="text-ink-400">Subtotal</span><span>{money(sub)}</span></div>
            <div className="flex flex-wrap justify-between gap-x-3"><span className="text-ink-400">Delivery</span><Tick value={shipping}>{shipping ? money(shipping) : 'Free'}</Tick></div>
            {credited > 0 && <div className="flex flex-wrap justify-between text-acid gap-x-3"><span>Paradise Points credit</span><span>-{money(credited)}</span></div>}
            {promoTaken > 0 && <div className="flex flex-wrap justify-between text-acid gap-x-3"><span>Promo {promo!.code} ({promo!.percent}%)</span><span>-{money(promoTaken)}</span></div>}
            {codeTaken > 0 && <div className="flex flex-wrap justify-between text-acid gap-x-3"><span>Code {rewardCode!.code}</span><span>-{money(codeTaken)}</span></div>}
            <div className="flex flex-wrap justify-between pt-2 text-lg font-bold gap-x-3"><span>Total</span><Tick value={total}>{money(total)}</Tick></div>
          </div>
          <Button size="lg" type="submit" className="mt-5 w-full max-md:hidden" disabled={busy}>{busy ? <><Loader2 size={16} className="animate-spin" /> Placing order…</> : <><Lock size={16} /> Place order</>}</Button>
        </Card>
      </aside>
      {phone && <CheckoutPhoneBar form="checkout-form" total={total} payNow={f.payment_method === PAYMENT_METHODS[0] ? total : deposit} busy={busy} hidden={typing} />}
    </form>
  )
}

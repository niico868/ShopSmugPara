// ---------------------------------------------------------------------------------------------------------------
// Visitor tracking (audit ticket 10, 27 Dec 2026; Google Tag Manager added 28 Dec 2026).
//
// Two ways it can run, never both:
//   1. Google Tag Manager (on by default). index.html loads the owner's container GTM-PRCB8WFB (vite.config.ts) and this
//      file pushes each step below into window.dataLayer in Google's GA4 shape. Tags inside Tag Manager (GA4, and later
//      Meta Pixel or others) decide where the steps go, so nothing here needs to change to add a new tool.
//   2. Plain GA4, only if Tag Manager is turned off (build variable VITE_GTM_ID=off) and VITE_GA_ID (G-XXXXXXXXXX) is set.
// It never runs in the admin app.
//
// The five buying steps it records (dataLayer event names = GA4 event names):
//   view_item       a product page opens
//   add_to_cart     something goes in the bag
//   begin_checkout  the checkout page opens with items in the bag
//   purchase        an order is placed (placed, not yet paid: payment is by bank transfer afterwards)
//   whatsapp_click  a tap on any WhatsApp link (chat or the community group)
// Plus virtual_page_view on every in-app page change (this is a single-page app). GA4 counts page changes by itself
// (enhanced measurement), so Tag Manager only needs this event for tools that don't.
// ---------------------------------------------------------------------------------------------------------------

type Params = Record<string, unknown>
declare global {
  interface Window { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void }
}
declare const __GTM_ID__: string

const GTM_ID = typeof __GTM_ID__ === 'string' ? __GTM_ID__ : ''
const GA_ID = GTM_ID ? '' : ((import.meta.env.VITE_GA_ID as string | undefined) ?? '').trim()
const isAdmin = () => typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')
let started = false

/** Starts tracking once. With Tag Manager the tag itself is already in index.html; plain GA4 loads after the page. */
export function initAnalytics() {
  if (started || (!GTM_ID && !GA_ID) || typeof window === 'undefined' || isAdmin()) return
  started = true
  window.dataLayer = window.dataLayer || []

  if (!GTM_ID) {
    window.gtag = function gtag() { window.dataLayer!.push(arguments) } // eslint-disable-line prefer-rest-params
    window.gtag('js', new Date())
    // Page views are sent by hand on each route change.
    window.gtag('config', GA_ID, { send_page_view: false })
    const load = () => {
      const s = document.createElement('script')
      s.async = true
      s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`
      document.head.appendChild(s)
    }
    if (document.readyState === 'complete') load()
    else window.addEventListener('load', load, { once: true })
  }

  // WhatsApp taps, wherever the link sits on the page.
  document.addEventListener('click', (e) => {
    const a = (e.target as Element | null)?.closest?.('a[href*="wa.me"], a[href*="chat.whatsapp.com"]') as HTMLAnchorElement | null
    if (a) track('whatsapp_click', { link_url: a.href.split('?')[0], page_path: window.location.pathname })
  }, { capture: true, passive: true })
}

const SHOP_KEYS = ['currency', 'value', 'items', 'transaction_id', 'shipping', 'payment_type', 'tax', 'coupon']

export function track(event: string, params: Params = {}) {
  if (!started || isAdmin()) return
  if (GTM_ID) {
    // Google's ecommerce shape: shop fields go under `ecommerce`, cleared first so one step's items never leak into the next.
    const shop: Params = {}
    const rest: Params = {}
    for (const [k, v] of Object.entries(params)) (SHOP_KEYS.includes(k) ? shop : rest)[k] = v
    const hasShop = Array.isArray(shop.items)
    if (hasShop) window.dataLayer!.push({ ecommerce: null })
    window.dataLayer!.push({ event, ...rest, ...(hasShop ? { ecommerce: shop } : shop) })
    return
  }
  window.gtag?.('event', event, params)
}

export function pageView(path: string) {
  const p = { page_path: path, page_location: window.location.href, page_title: document.title }
  if (GTM_ID) track('virtual_page_view', p)
  else track('page_view', p)
}

/** GA4's item shape for one product or bag line. */
export const gaItem = (x: { id?: string; name: string; price: number; qty?: number; variant?: string; category?: string }) => ({
  item_id: x.id, item_name: x.name, price: x.price, quantity: x.qty ?? 1, item_variant: x.variant, item_category: x.category,
})

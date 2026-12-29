// ---------------------------------------------------------------------------------------------------------------
// Visitor tracking (audit ticket 10, 27 Dec 2026; Google Tag Manager and the owner's GA4 ID added 28 Dec 2026).
//
// Two tools, each with one job, so nothing is counted twice:
//   - Google Analytics 4 (G-LRHY5JW50Q, the owner's). Loaded straight from this file, which sends GA4 the visits and the
//     buying steps below. Build variable VITE_GA_ID swaps the ID; VITE_GA_ID=off turns it off.
//     Page changes are counted by GA4 itself ("enhanced measurement", page changes based on browser history events),
//     so this file never sends page_view by hand. Every event carries send_to, so it reaches this ID only, even if a
//     GA4 tag is ever added inside Tag Manager.
//   - Google Tag Manager (GTM-PRCB8WFB), in index.html via vite.config.ts. It gets the same steps in window.dataLayer
//     (GA4's ecommerce shape) for other tools later, such as the Meta Pixel. Do NOT also add GA4 event tags for these
//     steps inside Tag Manager, or GA4 counts them twice.
// Neither runs when the visit starts in the admin app.
//
// The five buying steps (same names in GA4 and dataLayer):
//   view_item       a product page opens
//   add_to_cart     something goes in the bag
//   begin_checkout  the checkout page opens with items in the bag
//   purchase        an order is placed (placed, not yet paid: payment is by bank transfer afterwards)
//   whatsapp_click  a tap on any WhatsApp link (chat or the community group)
// Plus virtual_page_view in dataLayer on every in-app page change, for Tag Manager tools that need it.
// ---------------------------------------------------------------------------------------------------------------

type Params = Record<string, unknown>
declare global {
  interface Window { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void }
}
declare const __GTM_ID__: string

const DEFAULT_GA_ID = 'G-LRHY5JW50Q'
const GTM_ID = typeof __GTM_ID__ === 'string' ? __GTM_ID__ : ''
const GA_ID = (() => {
  const v = ((import.meta.env.VITE_GA_ID as string | undefined) ?? '').trim().replace(/^["']|["']$/g, '').trim()
  if (/^(off|none|false|0)$/i.test(v)) return ''
  return /^G-[A-Z0-9]+$/i.test(v) ? v.toUpperCase() : DEFAULT_GA_ID
})()
const isAdmin = () => typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')
let started = false

/** Starts tracking once. Tag Manager is already in index.html; GA4 loads after the page so it never slows shopping. */
export function initAnalytics() {
  if (started || (!GTM_ID && !GA_ID) || typeof window === 'undefined' || isAdmin()) return
  started = true
  window.dataLayer = window.dataLayer || []

  if (GA_ID) {
    window.gtag = function gtag() { window.dataLayer!.push(arguments) } // eslint-disable-line prefer-rest-params
    window.gtag('js', new Date())
    // Sends the first page view itself; later page changes are counted by GA4's enhanced measurement.
    window.gtag('config', GA_ID)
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
  }
  if (GA_ID && event !== 'virtual_page_view') window.gtag?.('event', event, { ...params, send_to: GA_ID })
}

/** In-app page change: for Tag Manager only (GA4 counts page changes itself). */
export function pageView(path: string) {
  track('virtual_page_view', { page_path: path, page_location: window.location.href, page_title: document.title })
}

/** GA4's item shape for one product or bag line. */
export const gaItem = (x: { id?: string; name: string; price: number; qty?: number; variant?: string; category?: string }) => ({
  item_id: x.id, item_name: x.name, price: x.price, quantity: x.qty ?? 1, item_variant: x.variant, item_category: x.category,
})

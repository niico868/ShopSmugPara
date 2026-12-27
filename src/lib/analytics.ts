// ---------------------------------------------------------------------------------------------------------------
// Visitor tracking with Google Analytics 4 (audit ticket 10, 27 Dec 2026).
// Off until the owner adds the build variable VITE_GA_ID (the GA4 "Measurement ID", G-XXXXXXXXXX) in Cloudflare.
// It never runs in the admin app, and never in demo mode builds without the variable.
//
// The five buying steps it records:
//   view_item       a product page opens
//   add_to_cart     something goes in the bag
//   begin_checkout  the checkout page opens with items in the bag
//   purchase        an order is placed (placed, not yet paid: payment is by bank transfer afterwards)
//   whatsapp_click  a tap on any WhatsApp link (chat or the community group)
// ---------------------------------------------------------------------------------------------------------------

type Params = Record<string, unknown>
declare global {
  interface Window { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void }
}

const GA_ID = ((import.meta.env.VITE_GA_ID as string | undefined) ?? '').trim()
const isAdmin = () => typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')
let started = false

/** Loads the GA4 tag once, after the page itself has loaded, so it never slows shopping down. */
export function initAnalytics() {
  if (started || !GA_ID || typeof window === 'undefined' || isAdmin()) return
  started = true
  window.dataLayer = window.dataLayer || []
  window.gtag = function gtag() { window.dataLayer!.push(arguments) } // eslint-disable-line prefer-rest-params
  window.gtag('js', new Date())
  // Page views are sent by hand on each route change (this is a single-page app).
  window.gtag('config', GA_ID, { send_page_view: false })
  const load = () => {
    const s = document.createElement('script')
    s.async = true
    s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`
    document.head.appendChild(s)
  }
  if (document.readyState === 'complete') load()
  else window.addEventListener('load', load, { once: true })

  // WhatsApp taps, wherever the link sits on the page.
  document.addEventListener('click', (e) => {
    const a = (e.target as Element | null)?.closest?.('a[href*="wa.me"], a[href*="chat.whatsapp.com"]') as HTMLAnchorElement | null
    if (a) track('whatsapp_click', { link_url: a.href.split('?')[0], page_path: window.location.pathname })
  }, { capture: true, passive: true })
}

export function track(event: string, params: Params = {}) {
  if (!started || !window.gtag || isAdmin()) return
  window.gtag('event', event, params)
}

export function pageView(path: string) {
  track('page_view', { page_path: path, page_location: window.location.href, page_title: document.title })
}

/** GA4's item shape for one product or bag line. */
export const gaItem = (x: { id?: string; name: string; price: number; qty?: number; variant?: string; category?: string }) => ({
  item_id: x.id, item_name: x.name, price: x.price, quantity: x.qty ?? 1, item_variant: x.variant, item_category: x.category,
})

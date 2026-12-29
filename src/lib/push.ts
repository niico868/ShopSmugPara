// ---------------------------------------------------------------------------------------------------------------
// Drop alerts (OneSignal web push), loaded later than before (audit ticket 12, 27 Dec 2026).
// It used to load in index.html on every first visit, and OneSignal's own "Get notifications" box then covered the
// top of the page within seconds, even over the bag. Now the SDK, and so that box, only loads when:
//   - the visitor taps "Turn on alerts" in the Look out bubble (straight away), or
//   - they are on their third page this visit, or on a later visit, or after they place an order,
// and never on the checkout or while the bag is open. Existing subscribers keep their alerts: the service worker
// (public/OneSignalSDKWorker.js) is unchanged, and the SDK still loads on their later visits.
// ---------------------------------------------------------------------------------------------------------------

const APP_ID = '398346ed-c4a1-49fa-951a-7d62e4633658'
const SDK = 'https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js'
const VISITS = 'sp.visits'
const ORDERED = 'sp.ordered'
const SEEN = 'sp.visit.counted'

type OneSignalInit = { init: (o: { appId: string }) => Promise<void> }

let loaded = false
let pages = 0

const read = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const write = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* storage blocked */ } }

/** Counts this browser's visits (once per tab session). */
function visits(): number {
  let n = Number(read(VISITS) || 0)
  try {
    if (!sessionStorage.getItem(SEEN)) { sessionStorage.setItem(SEEN, '1'); n += 1; write(VISITS, String(n)) }
  } catch { /* storage blocked: treat as a first visit */ }
  return n
}

/** Loads the OneSignal SDK once. */
export function loadPush() {
  if (loaded || typeof window === 'undefined') return
  loaded = true
  // The queue is declared in components/LookOut.tsx; the init goes first so a queued permission request runs after it.
  const w = window as unknown as { OneSignalDeferred?: ((os: OneSignalInit) => Promise<void>)[] }
  w.OneSignalDeferred = w.OneSignalDeferred || []
  w.OneSignalDeferred.unshift(async (OneSignal) => {
    await OneSignal.init({ appId: APP_ID })
  })
  const s = document.createElement('script')
  s.src = SDK
  s.defer = true
  document.head.appendChild(s)
}

/** Remember that this browser placed an order, so alerts can be offered from now on. */
export function markOrdered() { write(ORDERED, '1') }

/** Called on every page change: loads alerts once the visitor has settled in, never mid-purchase. */
export function maybeLoadPush(path: string, bagOpen: boolean) {
  if (loaded) return
  pages += 1
  if (path.startsWith('/admin') || path.startsWith('/checkout') || path.startsWith('/order/') || bagOpen) return
  if (read(ORDERED) === '1' || visits() > 1 || pages >= 3) loadPush()
}

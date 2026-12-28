// Cloudflare Worker in front of the static site. It runs for every path except the build's hashed /assets/ files
// (run_worker_first in wrangler.jsonc): it sends other addresses to https://smugpara.com, then hands plain pages and
// files straight to ./dist.
// - Shared design links (/d/<id>): it looks the design up in Supabase and writes its name and
//   picture into the page's Open Graph tags, so WhatsApp, Facebook, Instagram DMs, iMessage and the
//   like unfurl the link into a tappable photo card. People still get the normal app; crawlers that
//   don't run JavaScript get the tags.
// - AI art (POST /api/ai-art): draws artwork from a customer's prompt with Workers AI (FLUX schnell).
//   Supabase's claim_ai_art() checks the customer is signed in and under the daily limit first.
// - Plain pages (/shop, /faq, /track ...): each gets its own title, description and share address from
//   src/lib/pageMeta.ts, instead of all sharing the home page's. They also get the brand's Organization data, and the
//   FAQ and policy pages their dates, Article data and (FAQ) question-and-answer data from src/lib/aeo.ts, so AI answer
//   engines that don't run JavaScript can still read and quote them.
// - Wrong addresses: the app still loads and shows its 404 screen, but the reply is marked 404 so Google
//   doesn't list it as a real page.

import { NOT_FOUND_META, OTHER_ROUTES, PAGE_META, SITEMAP_PATHS, cleanPath, type PageMeta } from '../src/lib/pageMeta'
import { PAGE_DATES, ldJson, pageLd } from '../src/lib/aeo'

interface Env {
  ASSETS: { fetch: (req: Request | string) => Promise<Response> }
  AI: { run: (model: string, input: Record<string, unknown>) => Promise<{ image?: string }> }
}

interface ShareConfig { url: string; key: string }
interface DesignRow { id: string; name: string; preview: string | null; share_image?: string | null; design?: { fit?: string } }

declare class HTMLRewriter {
  on(selector: string, handlers: { element?: (el: { remove(): void; append(html: string, o: { html: boolean }): void; setInnerContent(text: string): void }) => void }): HTMLRewriter
  transform(res: Response): Response
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

let config: Promise<ShareConfig | null> | null = null
// Written by the build (vite.config.ts) from the same Supabase settings the site uses.
const loadConfig = (env: Env, origin: string) =>
  (config ??= env.ASSETS.fetch(`${origin}/share-config.json`)
    .then((r) => (r.ok ? r.json() as Promise<ShareConfig> : null))
    .catch(() => null)
    .then((c) => { if (!c) config = null; return c })) // try again next time rather than remembering a miss

async function findDesign(cfg: ShareConfig, id: string): Promise<DesignRow | null> {
  const q = `${cfg.url}/rest/v1/saved_designs?id=eq.${id}&select=*`
  const res = await fetch(q, { headers: { apikey: cfg.key, Authorization: `Bearer ${cfg.key}` }, cf: { cacheTtl: 60 } } as RequestInit)
  if (!res.ok) return null
  const rows = await res.json() as DesignRow[]
  return rows[0] ?? null
}

interface ProductRow { slug: string; name: string; description: string; price: number; category: string; colors: string[]; sizes: string[]; image_url: string; images?: string[] | null; active: boolean; variants?: { images: string[] }[] | null; sale_ends_at?: string | null }

async function findProduct(cfg: ShareConfig, slug: string): Promise<ProductRow | null> {
  const q = `${cfg.url}/rest/v1/products?slug=eq.${encodeURIComponent(slug)}&active=eq.true&select=*`
  const res = await fetch(q, { headers: { apikey: cfg.key, Authorization: `Bearer ${cfg.key}` }, cf: { cacheTtl: 60 } } as RequestInit)
  if (!res.ok) return null
  const rows = await res.json() as ProductRow[]
  return rows[0] ?? null
}

/** Swaps the site-wide preview tags for the given ones and adds any extra head HTML (e.g. JSON-LD). */
function rewrite(page: Response, title: string, tags: string[], cache = 'public, max-age=300') {
  const out = new HTMLRewriter()
    .on('meta[property^="og:"]', { element: (el) => el.remove() })
    .on('meta[name^="twitter:"]', { element: (el) => el.remove() })
    .on('meta[name="description"]', { element: (el) => el.remove() })
    .on('link[rel="canonical"]', { element: (el) => el.remove() })
    .on('script[type="application/ld+json"]', { element: (el) => el.remove() })
    .on('title', { element: (el) => el.setInnerContent(title) })
    .on('head', { element: (el) => el.append(tags.join('\n    '), { html: true }) })
    .transform(page)
  const res = new Response(out.body, out)
  res.headers.set('Cache-Control', cache)
  return res
}

/** /shop/<slug>: the product's own title, description, photo and Google Product data, so search and shared links show the tee. */
async function productPage(page: Response, env: Env, url: URL, slug: string): Promise<Response> {
  const cfg = await loadConfig(env, url.origin)
  const p = cfg ? await findProduct(cfg, slug).catch(() => null) : null
  if (!p) return page
  const abs = (u: string) => new URL(u, url.origin).href
  const photos = [...new Set([p.image_url, ...(p.images ?? []), ...(p.variants ?? []).flatMap((v) => v.images ?? [])])].filter(Boolean).map(abs)
  const ended = !!p.sale_ends_at && Date.parse(p.sale_ends_at) <= Date.now()
  const canonical = `${url.origin}/shop/${p.slug}`
  const title = `${p.name} | Smug Para heavyweight tee`
  const blurb = (p.description || '').replace(/\s+/g, ' ').trim()
  const description = (blurb ? `${blurb} ` : '') + `TTD ${p.price.toFixed(2)}. Heavyweight streetwear from Trinidad and Tobago.`
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Product',
        name: p.name,
        description: blurb || description,
        image: photos,
        sku: p.slug,
        category: p.category,
        color: p.colors.join(', '),
        size: p.sizes.join(', '),
        brand: { '@type': 'Brand', name: 'Smug Para' },
        url: canonical,
        offers: {
          '@type': 'Offer',
          url: canonical,
          priceCurrency: 'TTD',
          price: p.price.toFixed(2),
          availability: ended ? 'https://schema.org/Discontinued' : 'https://schema.org/InStock',
          itemCondition: 'https://schema.org/NewCondition',
          seller: { '@type': 'Organization', name: 'Smug Para' },
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${url.origin}/` },
          { '@type': 'ListItem', position: 2, name: 'Shop', item: `${url.origin}/shop` },
          { '@type': 'ListItem', position: 3, name: p.name, item: canonical },
        ],
      },
    ],
  }
  const tags = [
    ['og:type', 'product'], ['og:site_name', 'Smug Para'], ['og:url', canonical],
    ['og:title', title], ['og:description', description],
    ['product:price:amount', p.price.toFixed(2)], ['product:price:currency', 'TTD'],
    ...(photos[0] ? [['og:image', photos[0]], ['og:image:alt', `${p.name} tee by Smug Para`]] : []),
  ].map(([k, c]) => `<meta property="${k}" content="${esc(c)}" />`)
  tags.push(
    `<meta name="description" content="${esc(description)}" />`,
    `<meta name="twitter:card" content="${photos[0] ? 'summary_large_image' : 'summary'}" />`,
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:description" content="${esc(description)}" />`,
    ...(photos[0] ? [`<meta name="twitter:image" content="${esc(photos[0])}" />`] : []),
    `<link rel="canonical" href="${esc(canonical)}" />`,
    `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`,
  )
  return rewrite(page, title, tags)
}

/** The app's page file, asked for fresh (no "only if changed" headers), so it can be rewritten or sent with another status. */
const appPage = (env: Env, origin: string) => env.ASSETS.fetch(new Request(`${origin}/`, { headers: { Accept: 'text/html' } }))

/** A plain page (/shop, /faq ...) with its own title, description and share address. */
function metaPage(page: Response, origin: string, path: string, m: PageMeta): Response {
  const canonical = `${origin}${path}`
  const logo = `${origin}/brand/logo.png`
  const tags = [
    ['og:type', 'website'], ['og:site_name', 'Smug Para'], ['og:url', canonical],
    ['og:title', m.title], ['og:description', m.description],
    ['og:image', logo], ['og:image:alt', "Smuggler's Paradise logo"],
  ].map(([k, c]) => `<meta property="${k}" content="${esc(c)}" />`)
  tags.push(
    `<meta name="description" content="${esc(m.description)}" />`,
    `<meta name="twitter:card" content="summary" />`,
    `<meta name="twitter:title" content="${esc(m.title)}" />`,
    `<meta name="twitter:description" content="${esc(m.description)}" />`,
    `<meta name="twitter:image" content="${esc(logo)}" />`,
    `<link rel="canonical" href="${esc(canonical)}" />`,
  )
  if (m.noindex) tags.push(`<meta name="robots" content="noindex" />`)
  const dates = PAGE_DATES[path]
  if (dates) tags.push(
    `<meta property="article:published_time" content="${dates.published}" />`,
    `<meta property="article:modified_time" content="${dates.modified}" />`,
  )
  if (!m.noindex) tags.push(`<script type="application/ld+json" id="ld-page">${ldJson(pageLd(path, m.title, m.description))}</script>`)
  return rewrite(page, m.title, tags)
}

/** A wrong address: the app (which shows its 404 screen) with a real 404 status, and kept out of search results. */
function notFoundPage(page: Response): Response {
  const out = rewrite(page, NOT_FOUND_META.title, [
    `<meta name="description" content="${esc(NOT_FOUND_META.description)}" />`,
    `<meta name="robots" content="noindex" />`,
  ], 'no-store')
  return new Response(out.body, { status: 404, headers: out.headers })
}

/** /sitemap.xml: the public pages plus every live product, so Google finds the https://smugpara.com addresses. */
async function sitemap(env: Env, origin: string): Promise<Response> {
  const cfg = await loadConfig(env, origin)
  let products: { slug: string; updated_at?: string | null }[] = []
  if (cfg) {
    const res = await fetch(`${cfg.url}/rest/v1/products?active=eq.true&select=*`, { headers: { apikey: cfg.key, Authorization: `Bearer ${cfg.key}` }, cf: { cacheTtl: 300 } } as RequestInit).catch(() => null)
    if (res?.ok) products = await res.json().catch(() => []) as typeof products
  }
  const urls = [
    ...SITEMAP_PATHS.map((p) => `  <url><loc>${HOME}${p === '/' ? '/' : p}</loc></url>`),
    ...products.map((p) => `  <url><loc>${HOME}/shop/${esc(p.slug)}</loc>${p.updated_at ? `<lastmod>${p.updated_at.slice(0, 10)}</lastmod>` : ''}</url>`),
  ]
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } })
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })

// Every drawing asks for the subject alone on plain white, which the designer then erases. The look is
// left to the customer's words, or to the style they tapped.
const BACKDROP = 'The subject alone, isolated on a plain pure white background. No t-shirt, no mockup, no frame, no border, no watermark.'
const ART_STYLES: Record<string, string> = {
  any: '',
  graphic: 'Bold t-shirt graphic, clean vector lines, flat colours.',
  illustration: 'Detailed digital illustration, rich colour and shading.',
  realistic: 'Photorealistic, highly detailed, studio lighting.',
  vintage: 'Vintage distressed screen-print style, retro colours.',
  lineart: 'Black ink line art, fine detailed linework, no colour fill.',
}

// Supabase error text from claim_ai_art(), and what to tell the customer.
const LIMITS: Record<string, [number, string]> = {
  sign_in: [401, 'Sign in to create AI art.'],
  empty_prompt: [400, 'Describe the art you want first.'],
  daily_limit: [429, 'You’ve used all 10 AI drawings for today. More tomorrow!'],
  site_limit: [429, 'AI art is very busy today. Please try again tomorrow.'],
}

async function aiArt(req: Request, env: Env, origin: string): Promise<Response> {
  const cfg = await loadConfig(env, origin)
  const auth = req.headers.get('Authorization')
  if (!cfg) return json({ error: 'AI art isn’t available on this site yet.' }, 503)
  if (!auth?.startsWith('Bearer ')) return json({ error: LIMITS.sign_in[1] }, 401)
  const body = await req.json().catch(() => null) as { prompt?: unknown; style?: unknown } | null
  const prompt = typeof body?.prompt === 'string' ? body.prompt.trim().slice(0, 500) : ''
  const style = typeof body?.style === 'string' && Object.hasOwn(ART_STYLES, body.style) ? ART_STYLES[body.style] : ''
  if (!prompt) return json({ error: LIMITS.empty_prompt[1] }, 400)

  // Called as the customer (their sign-in token), so Supabase knows who they are.
  const claim = await fetch(`${cfg.url}/rest/v1/rpc/claim_ai_art`, {
    method: 'POST',
    headers: { apikey: cfg.key, Authorization: auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_prompt: prompt }),
  })
  if (!claim.ok) {
    const err = await claim.json().catch(() => ({})) as { message?: string }
    const [status, error] = LIMITS[err.message ?? ''] ?? (claim.status === 401 ? LIMITS.sign_in : [502, 'AI art isn’t working right now. Please try again later.'])
    return json({ error }, status)
  }
  const left = await claim.json() as number

  try {
    const out = await env.AI.run('@cf/black-forest-labs/flux-1-schnell', { prompt: [`${prompt.replace(/[.\s]+$/, '')}.`, style, BACKDROP].filter(Boolean).join(' '), steps: 6 })
    if (!out.image) throw new Error('no image')
    return json({ image: `data:image/jpeg;base64,${out.image}`, left })
  } catch {
    return json({ error: 'The AI couldn’t draw that one. Try wording it differently.', left }, 502)
  }
}

// One address for the shop: https://smugpara.com. Every other way in (www.smugpara.com, plain http://, the old
// Cloudflare workers.dev address from old bookmarks, shared links and home-screen icons) is sent to the same page
// there, so sign-ins, saved bags and shared links all live on one domain. Preview builds use other workers.dev
// names and are left alone.
const OLD_HOST = 'shop-smug-para.neikoliaugustine.workers.dev'
const MAIN_HOST = 'smugpara.com'
const HOME = `https://${MAIN_HOST}`
const SEND_HOME = new Set([OLD_HOST, `www.${MAIN_HOST}`])

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url)
    const elsewhere = SEND_HOME.has(url.hostname) || (url.hostname === MAIN_HOST && url.protocol === 'http:')
    if (elsewhere) {
      // 301 for page visits; 308 keeps the method and body for anything else (e.g. a POST from an old open tab).
      return Response.redirect(`${HOME}${url.pathname}${url.search}`, req.method === 'GET' || req.method === 'HEAD' ? 301 : 308)
    }
    // The Main Character mockups moved from /products/spxgta/ (28 Dec 2026). Bags saved before then still point there.
    if (url.pathname.startsWith('/products/spxgta/')) {
      return Response.redirect(`${url.origin}/products/main-character/${url.pathname.slice('/products/spxgta/'.length)}`, 301)
    }
    if (url.pathname === '/api/ai-art') {
      return req.method === 'POST' ? aiArt(req, env, url.origin) : json({ error: 'Use POST.' }, 405)
    }
    if (url.pathname === '/sitemap.xml') return sitemap(env, url.origin)
    const special = /^\/(shop|d)\//.test(url.pathname)
    if (!special) {
      const path = cleanPath(url.pathname)
      // Page addresses have no file extension. Files (photos, fonts, scripts, .json) go straight through.
      const isPage = req.method === 'GET' && path !== '/' && !/\.[a-z0-9]+$/i.test(path)
      if (isPage) {
        const meta = Object.hasOwn(PAGE_META, path) ? PAGE_META[path] : null
        if (meta) return metaPage(await appPage(env, url.origin), url.origin, path, meta)
        if (!OTHER_ROUTES.test(path)) return notFoundPage(await appPage(env, url.origin))
      }
      const res = await env.ASSETS.fetch(req) // the home page, admin, order pages and every file, served as before
      // A file that doesn't exist (e.g. /old-sitemap.xml, /wp-login.php) would otherwise get the app's page with a 200,
      // which Google reads as a broken page. Send a plain 404 instead.
      const isMissingFile = /\.[a-z0-9]+$/i.test(path) && !/\.html?$/i.test(path) && (res.headers.get('Content-Type') ?? '').includes('text/html')
      return isMissingFile ? new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' } }) : res
    }
    const page = await env.ASSETS.fetch(new Request(`${url.origin}/`, req))
    const slug = url.pathname.match(/^\/shop\/([a-z0-9-]+)\/?$/i)?.[1]
    if (slug && req.method === 'GET') return productPage(page, env, url, slug)
    const id = url.pathname.match(/^\/d\/([0-9a-f-]{36})\/?$/i)?.[1]
    if (!id || req.method !== 'GET') return page

    const cfg = await loadConfig(env, url.origin)
    const d = cfg ? await findDesign(cfg, id).catch(() => null) : null
    if (!d) return page // deleted, private, or the site is in demo mode: plain site tags

    const image = d.share_image || d.preview
    const title = `${d.name} | Smug Para custom tee`
    const description = 'A custom tee designed on Smug Para. Tap to see it up close and design yours.'
    const tags = [
      ['og:type', 'website'], ['og:site_name', 'Smug Para'], ['og:url', url.href],
      ['og:title', title], ['og:description', description],
      ...(image ? [['og:image', image], ['og:image:secure_url', image], ['og:image:alt', `${d.name}, a custom Smug Para tee`]] : []),
      ...(d.share_image ? [['og:image:type', 'image/jpeg'], ['og:image:width', '1200'], ['og:image:height', '630']] : []),
    ].map(([p, c]) => `<meta property="${p}" content="${esc(c)}" />`)
    tags.push(
      `<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}" />`,
      `<meta name="twitter:title" content="${esc(title)}" />`,
      `<meta name="twitter:description" content="${esc(description)}" />`,
      ...(image ? [`<meta name="twitter:image" content="${esc(image)}" />`] : []),
      `<meta name="description" content="${esc(description)}" />`,
    )

    return rewrite(page, title, tags)
  },
}

// WEBSITE CONTROL: change what smugpara.com shows without touching code.
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ExternalLink, ImagePlus, Monitor, Smartphone, Star } from 'lucide-react'
import { getSettings, saveProduct, saveSettings, uploadMedia } from '../../../lib/api'
import { blankHero, loadHero, loadPhoneStrip, saveHero, savePhoneStrip, type HeroBanner } from '../../../lib/siteContent'
import { DEFAULT_STRIP, STRIP_KEYS, STRIP_NAMES, resolveStrip, type PhoneStrip, type StripKey } from '../../../lib/phoneStrip'
import { PhoneHeroStrip } from '../../../components/phone/PhoneHeroStrip'
import { HeroBannerView } from '../../../components/HeroBanner'
import type { Settings } from '../../../lib/types'
import { cx, money } from '../../../lib/format'
import { toast } from '../../../components/Toast'
import { useSettings } from '../../../lib/settings'
import { useCommand, refreshProducts, saleEnded } from './data'
import { Btn, Confirm, Field, In, NotConnected, PageHero, Panel, Pill, Sel, Skel, Toggle } from './ui'
import { ProductThumb } from './ItemThumb'

const SQL_LINK = 'https://github.com/niico868/ShopSmugPara/blob/main/supabase/2026-12-08-hero-banner.sql'
const STRIP_SQL_LINK = 'https://github.com/niico868/ShopSmugPara/blob/main/supabase/2026-12-28-phone-strip.sql'
const SQL_EDITOR = 'https://supabase.com/dashboard/project/lagtnvbimfbllcivwyxy/sql/new'

export default function Website() {
  const loc = useLocation()
  useEffect(() => { if (loc.hash) setTimeout(() => document.getElementById(loc.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }), 150) }, [loc.hash])
  return (
    <div className="space-y-5">
      <PageHero title="Website Control" sub="smugpara.com · storefront" image="/products/frtb-tee-white-front.jpg" imagePos="85% 40%">
        <a href="/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-[10px] border border-cmd-line bg-black/40 px-4 py-2.5 text-xs font-bold uppercase tracking-[.14em] text-cmd-ivory hover:border-cmd-grey">Open the live site <ExternalLink size={14} /></a>
      </PageHero>
      <Announcement />
      <Hero />
      <PhoneStripPanel />
      <Featured />
      <Panel className="p-4 sm:p-5">
        <h2 className="font-display text-lg font-bold">Header, footer & social links</h2>
        <p className="mt-1 text-sm text-cmd-ivory/75">The menu, footer, WhatsApp and social links are part of the site&rsquo;s code (so they load instantly and can&rsquo;t break). They change with a site update rather than here.</p>
        <div className="mt-3"><NotConnected title="Why this isn't editable here">Moving them into the database would make every page wait for it to load. Ask Claude in this project to change a link or label and it&rsquo;ll go live with the next update.</NotConnected></div>
      </Panel>
    </div>
  )
}

// ---------------------------------------------------------------------------
function Announcement() {
  const { reload } = useSettings()
  const [s, setS] = useState<Settings | null>(null)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { getSettings().then((x) => { setS(x); setText(x.announcement) }).catch((e) => toast.error(e.message)) }, [])
  const save = async () => {
    if (!s) return
    setBusy(true)
    try {
      await saveSettings({ ...s, announcement: text.trim() })
      const back = await getSettings()
      if (back.announcement !== text.trim()) throw new Error('Saved, but it did not read back. Refresh and try again.')
      setS(back); reload()
      toast.success(text.trim() ? 'Announcement is live on smugpara.com' : 'Announcement cleared: the bar shows the brand tagline')
    } catch (e) { toast.error((e as Error).message) } finally { setBusy(false) }
  }
  return (
    <Panel className="p-4 sm:p-5" as="section">
      <div className="flex items-center justify-between"><h2 className="font-display text-lg font-bold">Announcement bar</h2><Pill tone="green">Live</Pill></div>
      <p className="mb-3 text-sm text-cmd-grey">The moving line across the top of every page.</p>
      {!s ? <Skel className="h-11" /> : (
        <>
          <Field label="Text" hint="Leave empty to show the brand tagline instead"><In value={text} onChange={(e) => setText(e.target.value)} maxLength={140} placeholder="e.g. New cargo lands Wednesday at noon" /></Field>
          <div className="mt-3 overflow-hidden rounded-lg bg-black py-2 text-center text-xs font-medium text-white">✦ {text || 'Faith Rewards The Brave'}</div>
          <div className="mt-3 flex justify-end"><Btn busy={busy} disabled={text === s.announcement} onClick={save}>Publish announcement</Btn></div>
        </>
      )}
    </Panel>
  )
}

// ---------------------------------------------------------------------------
function Hero() {
  const [h, setH] = useState<HeroBanner | null>(null)
  const [saved, setSaved] = useState<HeroBanner | null>(null)
  const [ready, setReady] = useState(true)
  const [busy, setBusy] = useState(false)
  const [view, setView] = useState<'mobile' | 'desktop'>('mobile')
  const [ask, setAsk] = useState(false)
  const desk = useRef<HTMLInputElement>(null), mob = useRef<HTMLInputElement>(null)
  useEffect(() => { loadHero().then((r) => { setH(r.hero); setSaved(r.hero); setReady(r.ready) }).catch((e) => { toast.error(e.message); setH(blankHero()) }) }, [])

  const pick = (k: 'hero_image' | 'hero_image_mobile', f?: File) => {
    if (!f || !h) return
    const r = new FileReader()
    r.onload = () => setH({ ...h, [k]: r.result as string })
    r.readAsDataURL(f)
  }
  const publish = async () => {
    if (!h) return
    setBusy(true)
    try {
      const next = { ...h, hero_image: h.hero_image ? await uploadMedia(h.hero_image, 'products') : '', hero_image_mobile: h.hero_image_mobile ? await uploadMedia(h.hero_image_mobile, 'products') : '' }
      await saveHero(next)
      setH(next); setSaved(next); setAsk(false)
      toast.success(next.hero_enabled ? 'Hero banner is live on the smugpara.com home page' : 'Hero banner saved (switched off)')
    } catch (e) { toast.error((e as Error).message) } finally { setBusy(false) }
  }
  const dirty = JSON.stringify(h) !== JSON.stringify(saved)

  return (
    <Panel className="p-4 sm:p-5" as="section">
      <div id="hero" className="flex scroll-mt-24 items-center justify-between">
        <h2 className="font-display text-lg font-bold">Hero banner</h2>
        {h && (ready ? <Pill tone={saved?.hero_enabled ? 'green' : 'grey'}>{saved?.hero_enabled ? 'Showing' : 'Off'}</Pill> : <Pill tone="amber">Needs setup</Pill>)}
      </div>
      <p className="mb-3 text-sm text-cmd-grey">A full-width banner at the very top of the home page. The weekly drop hero carries on underneath it.</p>
      {!ready && (
        <div className="mb-4 rounded-xl border border-amber-400/40 bg-amber-400/10 p-3 text-sm">
          <p className="font-semibold text-amber-200">One-time setup</p>
          <p className="mt-1 text-cmd-ivory/80">The database needs the banner fields first. <a href={SQL_LINK} target="_blank" rel="noreferrer" className="text-cmd-blue underline">Open the SQL file</a>, copy all of it, paste it into the <a href={SQL_EDITOR} target="_blank" rel="noreferrer" className="text-cmd-blue underline">Supabase SQL editor</a> and press Run. Then refresh this page.</p>
        </div>
      )}
      {!h ? <Skel className="h-64" /> : (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-3">
            <Toggle on={h.hero_enabled} onChange={(v) => setH({ ...h, hero_enabled: v })} label="Show the banner" hint="Off keeps it saved but hidden" />
            <Field label="Main headline"><In value={h.hero_headline} onChange={(e) => setH({ ...h, hero_headline: e.target.value })} maxLength={60} placeholder="e.g. The Paradise Collection" /></Field>
            <Field label="Supporting text"><In value={h.hero_sub} onChange={(e) => setH({ ...h, hero_sub: e.target.value })} maxLength={160} placeholder="e.g. Ultra heavyweight tees. Leaves the dock Wednesday." /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Button label"><In value={h.hero_cta_label} onChange={(e) => setH({ ...h, hero_cta_label: e.target.value })} maxLength={24} /></Field>
              <Field label="Button goes to" hint="/shop, /shop/<tee>, /design or a full link"><In value={h.hero_cta_link} onChange={(e) => setH({ ...h, hero_cta_link: e.target.value.trim() })} className="font-mono" /></Field>
            </div>
            <Field label="Text position">
              <Sel value={h.hero_align} onChange={(e) => setH({ ...h, hero_align: e.target.value as HeroBanner['hero_align'] })}><option value="left">Left</option><option value="center">Centre</option></Sel>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              {([['hero_image', 'Desktop image', desk], ['hero_image_mobile', 'Phone image (optional)', mob]] as const).map(([k, label, ref]) => (
                <div key={k}>
                  <span className="cmd-label">{label}</span>
                  <button type="button" onClick={() => ref.current?.click()} className="grid aspect-video w-full place-items-center overflow-hidden rounded-[10px] border border-dashed border-cmd-line bg-black/30 text-xs text-cmd-grey hover:border-cmd-coral">
                    {h[k] ? <img src={h[k]} alt="" className="h-full w-full object-cover" /> : <span className="flex flex-col items-center gap-1"><ImagePlus size={18} /> Upload</span>}
                  </button>
                  {h[k] && <button type="button" onClick={() => setH({ ...h, [k]: '' })} className="mt-1 text-xs text-cmd-grey hover:text-cmd-coral">Remove</button>}
                  <input ref={ref} type="file" accept="image/*" hidden onChange={(e) => pick(k, e.target.files?.[0])} />
                </div>
              ))}
            </div>
          </div>
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="cmd-label !mb-0">Preview</span>
              <div className="flex rounded-lg border border-cmd-line p-0.5">
                <button onClick={() => setView('mobile')} className={cx('rounded-md p-1.5', view === 'mobile' ? 'bg-cmd-coral text-cmd-black' : 'text-cmd-grey')} aria-label="Phone preview"><Smartphone size={15} /></button>
                <button onClick={() => setView('desktop')} className={cx('rounded-md p-1.5', view === 'desktop' ? 'bg-cmd-coral text-cmd-black' : 'text-cmd-grey')} aria-label="Desktop preview"><Monitor size={15} /></button>
              </div>
            </div>
            <div className={cx('pointer-events-none mx-auto overflow-hidden rounded-xl border border-cmd-line', view === 'mobile' ? 'max-w-[300px]' : '')}>
              <div className={view === 'desktop' ? 'origin-top-left scale-[.6] w-[166.6%]' : ''}><HeroBannerView hero={h} preview={view} /></div>
            </div>
            {!h.hero_enabled && <p className="mt-2 text-center text-xs text-cmd-grey">Switched off: customers won&rsquo;t see this until you turn it on.</p>}
          </div>
        </div>
      )}
      <div className="mt-4 flex justify-end gap-2">
        {dirty && <Btn tone="ghost" onClick={() => setH(saved)}>Undo changes</Btn>}
        <Btn disabled={!dirty || !ready || !h} onClick={() => setAsk(true)}>Publish banner</Btn>
      </div>
      <Confirm open={ask} onClose={() => setAsk(false)} busy={busy} onConfirm={publish} confirmLabel="Publish to smugpara.com" title="Publish the hero banner?"
        body={h?.hero_enabled ? 'It goes live on the smugpara.com home page straight away.' : 'The banner is switched off, so customers won\'t see it. Your text and photos are saved for later.'} />
    </Panel>
  )
}

// ---------------------------------------------------------------------------
const SOON = '__soon'
const STRIP_HINTS: Record<StripKey, string> = {
  featured: 'Pick for me uses your first starred product.',
  model: 'Shows the product\'s model photo (a photo with "model" in its file name), or upload one here.',
  latest: 'The newest kind of piece. Not live yet? Choose Coming soon, then pick it here once its page is up.',
}

/** The three photos at the top of the phone home page (lib/phoneStrip). */
function PhoneStripPanel() {
  const { products } = useCommand()
  const { reload } = useSettings()
  const [strip, setStrip] = useState<PhoneStrip | null>(null)
  const [saved, setSaved] = useState<PhoneStrip | null>(null)
  const [ready, setReady] = useState(true)
  const [busy, setBusy] = useState(false)
  const files = useRef<Partial<Record<StripKey, HTMLInputElement | null>>>({})
  useEffect(() => { loadPhoneStrip().then((r) => { setStrip(r.strip); setSaved(r.strip); setReady(r.ready) }).catch((e) => { toast.error(e.message); setStrip(DEFAULT_STRIP) }) }, [])

  const live = (products ?? []).filter((p) => p.active && !saleEnded(p) && p.category !== 'Character')
  const set = (k: StripKey, patch: Partial<PhoneStrip[StripKey]>) => strip && setStrip({ ...strip, [k]: { ...strip[k], ...patch } })
  const pick = (k: StripKey, f?: File) => {
    if (!f) return
    const r = new FileReader()
    r.onload = () => set(k, { image: r.result as string })
    r.readAsDataURL(f)
  }
  const publish = async () => {
    if (!strip) return
    setBusy(true)
    try {
      const next = { ...strip }
      for (const k of STRIP_KEYS) if (next[k].image.startsWith('data:')) next[k] = { ...next[k], image: await uploadMedia(next[k].image, 'products') }
      await savePhoneStrip(next)
      setStrip(next); setSaved(next); reload()
      toast.success('Phone photo strip is live on smugpara.com')
    } catch (e) { toast.error((e as Error).message) } finally { setBusy(false) }
  }
  const dirty = JSON.stringify(strip) !== JSON.stringify(saved)
  const tiles = strip ? resolveStrip(strip, live) : []

  return (
    <Panel className="p-4 sm:p-5" as="section">
      <div id="phone-strip" className="flex scroll-mt-24 items-center justify-between">
        <h2 className="font-display text-lg font-bold">Phone photo strip</h2>
        {ready ? <Pill tone="green">Live</Pill> : <Pill tone="amber">Needs setup</Pill>}
      </div>
      <p className="mb-3 text-sm text-cmd-grey">Three photos across the top of the home page on phones. Each one opens its product.</p>
      {!ready && (
        <div className="mb-4 rounded-xl border border-amber-400/40 bg-amber-400/10 p-3 text-sm">
          <p className="font-semibold text-amber-200">One-time setup</p>
          <p className="mt-1 text-cmd-ivory/80">Phones already show the strip with its starting picks. To change them here, the database needs one field first. <a href={STRIP_SQL_LINK} target="_blank" rel="noreferrer" className="text-cmd-blue underline">Open the SQL file</a>, copy all of it, paste it into the <a href={SQL_EDITOR} target="_blank" rel="noreferrer" className="text-cmd-blue underline">Supabase SQL editor</a> and press Run. Then refresh this page.</p>
        </div>
      )}
      {!strip || !products ? <Skel className="h-64" /> : (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-4">
            {STRIP_KEYS.map((k, i) => {
              const tile = tiles.find((t) => t.key === k)
              return (
                <div key={k} className="grid grid-cols-[64px_1fr] gap-3 border-b border-cmd-line pb-4 last:border-0 last:pb-0">
                  <div>
                    <button type="button" onClick={() => files.current[k]?.click()} aria-label={`Photo for the ${STRIP_NAMES[k].toLowerCase()}`} className="grid aspect-[3/5] w-full place-items-center overflow-hidden rounded-[10px] border border-dashed border-cmd-line bg-white text-cmd-grey hover:border-cmd-coral">
                      {tile?.src ? <img src={tile.src} alt="" className={cx('h-full w-full', tile.worn ? 'object-cover' : 'object-contain')} /> : <span className="flex flex-col items-center gap-1 text-[10px]"><ImagePlus size={16} /> Upload</span>}
                    </button>
                    {strip[k].image && <button type="button" onClick={() => set(k, { image: '' })} className="mt-1 text-[11px] text-cmd-grey hover:text-cmd-coral">Use product photo</button>}
                    <input ref={(el) => { files.current[k] = el }} type="file" accept="image/*" hidden onChange={(e) => pick(k, e.target.files?.[0])} />
                  </div>
                  <div className="space-y-2">
                    <p className="text-xs font-bold uppercase tracking-[.14em] text-cmd-ivory">{i + 1}. {STRIP_NAMES[k]}</p>
                    <Field label="Opens this product" hint={STRIP_HINTS[k]}>
                      <Sel value={strip[k].product || (strip[k].title ? SOON : '')} onChange={(e) => {
                        const v = e.target.value
                        if (v === SOON) set(k, { product: '', title: strip[k].title || 'New piece', label: strip[k].label === DEFAULT_STRIP[k].label ? 'Coming soon' : strip[k].label })
                        else set(k, { product: v, title: '' })
                      }}>
                        <option value="">Pick for me</option>
                        <option value={SOON}>Coming soon (no product page yet)</option>
                        {live.map((p) => <option key={p.id} value={p.slug}>{p.name}</option>)}
                      </Sel>
                    </Field>
                    {!strip[k].product && strip[k].title && (
                      <Field label="Name shown" hint="Opens nothing until you pick its product above."><In value={strip[k].title} onChange={(e) => set(k, { title: e.target.value })} maxLength={24} /></Field>
                    )}
                    <Field label="Small word above the photo"><In value={strip[k].label} onChange={(e) => set(k, { label: e.target.value })} maxLength={18} placeholder={DEFAULT_STRIP[k].label} /></Field>
                  </div>
                </div>
              )
            })}
          </div>
          <div>
            <span className="cmd-label">Phone preview</span>
            <div className="pointer-events-none mx-auto max-w-[300px] overflow-hidden rounded-xl border border-cmd-line bg-white text-black"><PhoneHeroStrip strip={strip} products={live} /></div>
            <p className="mt-2 text-center text-xs text-cmd-grey">Upload a photo to use your own for a slot, or leave it to use the product&rsquo;s photo.</p>
          </div>
        </div>
      )}
      <div className="mt-4 flex justify-end gap-2">
        {dirty && <Btn tone="ghost" onClick={() => setStrip(saved)}>Undo changes</Btn>}
        <Btn busy={busy} disabled={!dirty || !ready || !strip} onClick={publish}>Publish strip</Btn>
      </div>
    </Panel>
  )
}

// ---------------------------------------------------------------------------
function Featured() {
  const { products } = useCommand()
  const [busy, setBusy] = useState('')
  const live = (products ?? []).filter((p) => p.active && !saleEnded(p))
  const toggle = async (id: string) => {
    const p = products?.find((x) => x.id === id)
    if (!p) return
    setBusy(id)
    try { await saveProduct({ ...p, featured: !p.featured }); await refreshProducts(); toast.success(p.featured ? `${p.name} removed from the home page` : `${p.name} featured on the home page`) }
    catch (e) { toast.error((e as Error).message) } finally { setBusy('') }
  }
  return (
    <Panel className="p-4 sm:p-5" as="section">
      <div className="flex items-center justify-between"><h2 className="font-display text-lg font-bold">Featured products</h2><Pill tone="green">Live</Pill></div>
      <p className="mb-3 text-sm text-cmd-grey">Starred tees fill the home page grid (up to 8, newest first) and the first one leads the hero when no drop is on. Tap to star or un-star.</p>
      {!products ? <Skel className="h-40" /> : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {live.map((p) => (
            <button key={p.id} onClick={() => toggle(p.id)} disabled={busy === p.id} className={cx('flex items-center gap-2 rounded-[10px] border p-2 text-left transition', p.featured ? 'border-cmd-coral bg-cmd-coral/10' : 'border-cmd-line hover:border-cmd-grey', busy === p.id && 'opacity-50')}>
              <ProductThumb src={p.image_url} className="h-12 w-12" />
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{p.name}</span><span className="text-xs text-cmd-grey">{money(p.price)}</span></span>
              <Star size={16} className={p.featured ? 'fill-cmd-coral text-cmd-coral' : 'text-cmd-grey'} />
            </button>
          ))}
        </div>
      )}
      <p className="mt-3 text-xs text-cmd-grey">Collections on the home page follow product type. Manage drops in <Link to="/admin/drops" className="text-cmd-blue">Collections & Drops</Link>.</p>
    </Panel>
  )
}

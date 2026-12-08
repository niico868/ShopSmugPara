// WEBSITE CONTROL: change what smugpara.com shows without touching code.
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ExternalLink, ImagePlus, Monitor, Smartphone, Star } from 'lucide-react'
import { getSettings, saveProduct, saveSettings, uploadMedia } from '../../../lib/api'
import { blankHero, loadHero, saveHero, type HeroBanner } from '../../../lib/siteContent'
import { HeroBannerView } from '../../../components/HeroBanner'
import type { Settings } from '../../../lib/types'
import { cx, money } from '../../../lib/format'
import { toast } from '../../../components/Toast'
import { useSettings } from '../../../lib/settings'
import { useCommand, refreshProducts, saleEnded } from './data'
import { Btn, Confirm, Field, In, NotConnected, PageHero, Panel, Pill, Sel, Skel, Toggle } from './ui'
import { ProductThumb } from './ItemThumb'

const SQL_LINK = 'https://github.com/niico868/ShopSmugPara/blob/main/supabase/2026-12-08-hero-banner.sql'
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

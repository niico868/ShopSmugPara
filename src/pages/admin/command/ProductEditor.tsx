// Product editor: create a new tee or change an existing one. Saves straight to the shop's products table,
// then reads the product back so the confirmation only shows once the database has the change.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowDown, ArrowLeft, ArrowUp, ExternalLink, ImagePlus, Star, Trash2, X } from 'lucide-react'
import { deleteProduct, saveProduct, uploadMedia } from '../../../lib/api'
import type { Product } from '../../../lib/types'
import { SIZES, TEE_COLORS } from '../../../lib/constants'
import { cx, money, slugify, uid } from '../../../lib/format'
import { toast } from '../../../components/Toast'
import { useCommand, refreshProducts, productPerf, saleEnded } from './data'
import { Area, Btn, Confirm, EmptyState, Field, In, Panel, Pill, Skel, Toggle, NotConnected } from './ui'
import { sku } from './Products'

const blank = (): Product => ({
  id: uid(), slug: '', name: '', description: '', price: 350, category: 'Oversized', colors: ['#111111'],
  sizes: ['S', 'M', 'L', 'XL', '2XL'], image_url: '', images: [], featured: false, active: false, premium: false,
  sale_ends_at: null, created_at: new Date().toISOString(),
})

/** Phone photos can be 5MB+: scale big ones down before upload so the shop stays quick. */
function readPhoto(f: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!f.type.startsWith('image/')) return reject(new Error(`${f.name} isn't an image`))
    const r = new FileReader()
    r.onerror = () => reject(new Error(`Couldn't read ${f.name}`))
    r.onload = () => {
      const src = r.result as string
      const img = new Image()
      img.onload = () => {
        const max = 1800
        if (Math.max(img.width, img.height) <= max) return resolve(src)
        const k = max / Math.max(img.width, img.height)
        const c = document.createElement('canvas')
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
        c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
        resolve(c.toDataURL(f.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.9))
      }
      img.onerror = () => resolve(src)
      img.src = src
    }
    r.readAsDataURL(f)
  })
}

const toLocal = (iso?: string | null) => {
  if (!iso) return ''
  const d = new Date(iso)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

export default function ProductEditor() {
  const { id } = useParams()
  const isNew = !id || id === 'new'
  const { products, orders } = useCommand()
  const nav = useNavigate()
  const existing = isNew ? null : products?.find((p) => p.id === id)
  const [p, setP] = useState<Product | null>(isNew ? blank() : null)
  const [photos, setPhotos] = useState<string[]>([])
  const [busy, setBusy] = useState<'' | 'draft' | 'save' | 'publish'>('')
  const [del, setDel] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const file = useRef<HTMLInputElement>(null)
  const perf = useMemo(() => (existing ? productPerf(orders).get(existing.id) : undefined), [orders, existing])

  useEffect(() => {
    if (existing && (!p || p.id !== existing.id)) {
      setP(existing)
      setPhotos([existing.image_url, ...(existing.images ?? [])].filter(Boolean))
    }
  }, [existing]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!isNew && products && !existing) return <EmptyState title="Product not found" action={<Link to="/admin/products" className="text-cmd-blue">Back to products</Link>} />
  if (!p) return <div className="space-y-3"><Skel className="h-10 w-48" /><Skel className="h-72" /><Skel className="h-48" /></div>

  const set = <K extends keyof Product>(k: K, v: Product[K]) => setP({ ...p, [k]: v })
  const toggleIn = (k: 'colors' | 'sizes', v: string) => set(k, p[k].includes(v) ? p[k].filter((x) => x !== v) : [...p[k], v])
  const move = (i: number, d: -1 | 1) => { const a = [...photos]; [a[i], a[i + d]] = [a[i + d], a[i]]; setPhotos(a) }

  const add = async (files: FileList | null) => {
    if (!files?.length) return
    try { const urls = await Promise.all([...files].map(readPhoto)); setPhotos((x) => [...x, ...urls]) } catch (e) { toast.error((e as Error).message) }
  }

  const validate = () => {
    const e: Record<string, string> = {}
    if (!p.name.trim()) e.name = 'Give the product a name'
    if (!(Number(p.price) >= 0) || p.price === ('' as unknown as number)) e.price = 'Enter a price'
    if (!photos.length) e.photos = 'Add at least one photo'
    if (!p.sizes.length) e.sizes = 'Pick at least one size'
    if (!p.colors.length) e.colors = 'Pick at least one colour'
    const slug = p.slug || slugify(p.name)
    if (products?.some((x) => x.slug === slug && x.id !== p.id)) e.slug = 'Another product already uses this web address'
    setErrors(e)
    return !Object.keys(e).length
  }

  const save = async (mode: 'draft' | 'save' | 'publish') => {
    if (!validate()) return toast.error('Check the highlighted fields')
    setBusy(mode)
    try {
      const uploaded = await Promise.all(photos.map((u) => uploadMedia(u, 'products')))
      const active = mode === 'draft' ? false : mode === 'publish' ? true : p.active
      const row: Product = { ...p, active, price: Number(p.price), slug: p.slug || slugify(p.name), image_url: uploaded[0], images: uploaded.slice(1), name: p.name.trim() }
      await saveProduct(row)
      await refreshProducts()
      setP(row); setPhotos(uploaded)
      toast.success(mode === 'publish' ? `${row.name} is live on smugpara.com at ${money(row.price)}` : mode === 'draft' ? `${row.name} saved as a draft (not in the shop)` : `Saved: ${row.name} now ${money(row.price)}${row.active ? ', live in the shop' : ', still a draft'}`)
      if (isNew) nav(`/admin/products/${row.id}`, { replace: true })
    } catch (e) {
      toast.error(`Not saved: ${(e as Error).message}`)
    } finally { setBusy('') }
  }

  const remove = async () => {
    setBusy('save')
    try { await deleteProduct(p.id); await refreshProducts(); toast.success(`${p.name} deleted`); nav('/admin/products') }
    catch (e) { toast.error((e as Error).message); setBusy('') }
  }

  const err = (k: string) => errors[k] && <span className="mt-1 block text-xs text-cmd-coral">{errors[k]}</span>

  return (
    <div className="pb-24 md:pb-0">
      <Link to="/admin/products" className="mb-3 inline-flex items-center gap-1.5 text-sm text-cmd-grey hover:text-cmd-ivory"><ArrowLeft size={16} /> Products</Link>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-poster text-3xl uppercase leading-none sm:text-4xl">{isNew ? 'New product' : p.name || 'Untitled'}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-cmd-grey">
            <span className="font-mono">{sku({ slug: p.slug || slugify(p.name) || 'new' })}</span>
            {p.active ? <Pill tone="green">Active</Pill> : <Pill tone="amber">Draft</Pill>}
            {saleEnded(p) && <Pill tone="grey">Sale ended</Pill>}
            {perf && <span>{perf.units} sold · {money(perf.revenue)}</span>}
          </p>
        </div>
        {!isNew && p.active && <a href={`/shop/${p.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm text-cmd-blue hover:underline">View in shop <ExternalLink size={14} /></a>}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          {/* MEDIA */}
          <Panel className="p-4 sm:p-5">
            <h2 className="cmd-label !text-cmd-ivory">Media</h2>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {photos.map((src, i) => (
                <div key={src.slice(-40) + i} className="group relative aspect-square overflow-hidden rounded-[10px] border border-cmd-line bg-white">
                  <img src={src} alt={`Photo ${i + 1}`} className="h-full w-full object-contain" />
                  {i === 0 && <span className="absolute left-1.5 top-1.5 rounded bg-cmd-coral px-1.5 py-0.5 text-[9px] font-bold uppercase text-cmd-black">Main</span>}
                  <div className="absolute inset-x-1 bottom-1 flex justify-between gap-1">
                    <span className="flex gap-1">
                      {i > 0 && <button type="button" onClick={() => move(i, -1)} aria-label="Move earlier" className="rounded bg-black/75 p-1 text-white"><ArrowUp size={13} className="-rotate-90" /></button>}
                      {i < photos.length - 1 && <button type="button" onClick={() => move(i, 1)} aria-label="Move later" className="rounded bg-black/75 p-1 text-white"><ArrowDown size={13} className="-rotate-90" /></button>}
                    </span>
                    <button type="button" onClick={() => setPhotos(photos.filter((_, j) => j !== i))} aria-label="Remove photo" className="rounded bg-black/75 p-1 text-cmd-coral"><X size={13} /></button>
                  </div>
                </div>
              ))}
              <button type="button" onClick={() => file.current?.click()} className={cx('grid aspect-square place-items-center rounded-[10px] border border-dashed bg-black/30 text-xs text-cmd-grey transition hover:border-cmd-coral hover:text-cmd-ivory', errors.photos ? 'border-cmd-coral' : 'border-cmd-line')}>
                <span className="flex flex-col items-center gap-1.5"><ImagePlus size={22} /> Add photos</span>
              </button>
            </div>
            <input ref={file} type="file" accept="image/*" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = '' }} />
            {err('photos')}
            <p className="mt-2 text-xs text-cmd-grey">First photo is the main shop image; the second shows on hover (usually the back). Square photos on white look best. Big photos are resized before upload.</p>
            {!!p.variants?.length && <div className="mt-3"><NotConnected title="This drop has looks">It has {p.variants.length} style/colour looks, each with its own photos. Those are kept as they are when you save here.</NotConnected></div>}
          </Panel>

          {/* PRODUCT INFORMATION */}
          <Panel className="space-y-4 p-4 sm:p-5">
            <h2 className="cmd-label !text-cmd-ivory">Product information</h2>
            <Field label="Name">
              <In value={p.name} onChange={(e) => setP({ ...p, name: e.target.value, slug: existing?.slug || slugify(e.target.value) })} placeholder="e.g. Faith Rewards The Brave" className={cx(errors.name && '!border-cmd-coral')} />
              {err('name')}
            </Field>
            <Field label="Description"><Area value={p.description} onChange={(e) => set('description', e.target.value)} placeholder="Fabric, fit, print, the story behind the design…" /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Product type / collection" hint="Groups tees in the shop filter">
                <In value={p.category} onChange={(e) => set('category', e.target.value)} list="cmd-cats" />
                <datalist id="cmd-cats">{[...new Set(['Oversized', 'Regular fit', 'Premium Tee', 'Hoodie', 'Long Sleeve', 'Limited', ...(products ?? []).map((x) => x.category)])].map((c) => <option key={c}>{c}</option>)}</datalist>
              </Field>
              <Field label="Web address" hint={<>smugpara.com/shop/<b>{p.slug || slugify(p.name) || '…'}</b></>}>
                <In value={p.slug} onChange={(e) => set('slug', slugify(e.target.value))} className={cx('font-mono', errors.slug && '!border-cmd-coral')} />
                {err('slug')}
              </Field>
            </div>
          </Panel>

          {/* PRICING */}
          <Panel className="space-y-3 p-4 sm:p-5">
            <h2 className="cmd-label !text-cmd-ivory">Pricing</h2>
            <Field label="Price (TTD)">
              <In type="number" min={0} step="5" inputMode="decimal" value={p.price} onChange={(e) => set('price', e.target.value === '' ? ('' as unknown as number) : Number(e.target.value))} className={cx('max-w-[200px] text-lg font-semibold', errors.price && '!border-cmd-coral')} />
              {err('price')}
            </Field>
            <NotConnected title="Not stored yet">Compare-at (was) price and cost per item aren&rsquo;t fields in the shop yet, so margins can&rsquo;t be shown. For a sale, make a promo code in <Link to="/admin/discounts" className="text-cmd-blue underline">Discounts</Link>.</NotConnected>
          </Panel>

          {/* SIZES + COLOURS */}
          <Panel className="space-y-4 p-4 sm:p-5">
            <h2 className="cmd-label !text-cmd-ivory">Sizes & colours</h2>
            <div>
              <div className="flex flex-wrap gap-2">
                {SIZES.map((s) => <button type="button" key={s} onClick={() => toggleIn('sizes', s)} className={cx('h-10 min-w-12 rounded-[10px] border px-3 text-sm font-bold transition', p.sizes.includes(s) ? 'border-cmd-coral bg-cmd-coral text-cmd-black' : 'border-cmd-line text-cmd-ivory/70 hover:border-cmd-grey')}>{s}</button>)}
              </div>
              {err('sizes')}
            </div>
            <div>
              <div className="flex flex-wrap gap-2.5">
                {TEE_COLORS.map((c) => (
                  <button type="button" key={c.hex} title={c.name} aria-label={c.name} aria-pressed={p.colors.includes(c.hex)} onClick={() => toggleIn('colors', c.hex)}
                    className={cx('h-9 w-9 rounded-full border-2 transition', p.colors.includes(c.hex) ? 'scale-110 border-cmd-coral ring-4 ring-cmd-coral/20' : 'border-cmd-line opacity-50 hover:opacity-100')} style={{ background: c.hex }} />
                ))}
              </div>
              {err('colors')}
            </div>
            <p className="text-xs text-cmd-grey">Smug Para prints to order, so there are no stock counts: a size is either offered or not. Untick a size to stop selling it.</p>
          </Panel>
        </div>

        {/* PUBLISHING + PREVIEW */}
        <div className="space-y-4">
          <Panel className="space-y-2.5 p-4">
            <h2 className="cmd-label !text-cmd-ivory">Publishing</h2>
            <Toggle on={p.active} onChange={(v) => set('active', v)} label={p.active ? 'Active: in the shop' : 'Draft: hidden from the shop'} hint="Drafts are saved but customers can't see them" />
            <Toggle on={p.featured} onChange={(v) => set('featured', v)} label="Featured on home page" hint="Featured tees lead the home page" />
            <Toggle on={!!p.premium} onChange={(v) => set('premium', v)} label="Premium drop" hint="Can't be claimed as a free reward tee" />
            <Field label="Limited drop: sale ends" hint={p.sale_ends_at ? 'After this the tee stays on show but can\'t be bought' : 'Leave empty for an always-available tee'}>
              <div className="flex gap-2">
                <In type="datetime-local" value={toLocal(p.sale_ends_at)} onChange={(e) => set('sale_ends_at', e.target.value ? new Date(e.target.value).toISOString() : null)} />
                {p.sale_ends_at && <Btn type="button" tone="ghost" size="sm" onClick={() => set('sale_ends_at', null)} aria-label="Clear end date"><X size={15} /></Btn>}
              </div>
            </Field>
          </Panel>

          <Panel className="p-4">
            <h2 className="cmd-label !text-cmd-ivory">Shop preview</h2>
            <div className="overflow-hidden rounded-xl bg-white text-black">
              <div className="aspect-square bg-[#f6f6f4]">{photos[0] ? <img src={photos[0]} alt="" className="h-full w-full object-contain" /> : <div className="grid h-full place-items-center text-xs text-neutral-400">No photo yet</div>}</div>
              <div className="p-3">
                <p className="text-[10px] uppercase tracking-widest text-neutral-500">{p.category}</p>
                <p className="font-semibold">{p.name || 'Product name'}</p>
                <p className="text-sm">{money(Number(p.price) || 0)}</p>
              </div>
            </div>
          </Panel>

          {!isNew && <Btn tone="danger" className="w-full" onClick={() => setDel(true)}><Trash2 size={15} /> Delete product</Btn>}
        </div>
      </div>

      {/* Save bar */}
      <div className="cmd-safe-bottom fixed inset-x-0 bottom-[64px] z-30 border-t border-cmd-line bg-cmd-black/95 px-4 py-3 backdrop-blur md:static md:mt-6 md:border-0 md:bg-transparent md:p-0">
        <div className="mx-auto flex max-w-6xl justify-end gap-2">
          {!p.active && <Btn tone="outline" busy={busy === 'draft'} disabled={!!busy} onClick={() => save('draft')}>Save draft</Btn>}
          {(p.active || !isNew) && <Btn tone={p.active ? 'coral' : 'outline'} busy={busy === 'save'} disabled={!!busy} onClick={() => save('save')}>Save changes</Btn>}
          {!p.active && <Btn busy={busy === 'publish'} disabled={!!busy} onClick={() => save('publish')}><Star size={15} /> Publish product</Btn>}
        </div>
      </div>

      <Confirm open={del} onClose={() => setDel(false)} danger busy={!!busy} confirmLabel="Delete for good" onConfirm={remove} title={`Delete ${p.name}?`}
        body={<>It disappears from the shop straight away. Past orders keep their details. To hide it for now instead, switch it to <b>Draft</b>.</>} />
    </div>
  )
}

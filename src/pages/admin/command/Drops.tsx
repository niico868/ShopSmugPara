// COLLECTIONS & DROPS: limited drops (products with a sale end time) and collections (product types).
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Anchor, ChevronRight, Clock, Pencil, Plus } from 'lucide-react'
import { saveProduct } from '../../../lib/api'
import { cargoNo, dropPhase } from '../../../lib/dropSchedule'
import { money } from '../../../lib/format'
import { toast } from '../../../components/Toast'
import { useCommand, productPerf, refreshProducts, saleEnded } from './data'
import { BtnLink, Btn, Confirm, EmptyState, Field, In, ListSkeleton, PageHero, Panel, Pill, SectionTitle } from './ui'
import { ProductThumb } from './ItemThumb'

const left = (iso: string) => {
  const ms = new Date(iso).getTime() - Date.now()
  if (ms <= 0) return 'Sale ended'
  const h = Math.floor(ms / 3_600_000)
  return h >= 48 ? `${Math.floor(h / 24)} days left` : h >= 1 ? `${h} h left` : `${Math.ceil(ms / 60000)} min left`
}

export default function Drops() {
  const { products, orders } = useCommand()
  const perf = useMemo(() => productPerf(orders), [orders])
  const dock = dropPhase()
  const drops = (products ?? []).filter((p) => p.sale_ends_at).sort((a, b) => b.sale_ends_at!.localeCompare(a.sale_ends_at!))
  const live = drops.filter((p) => !saleEnded(p))
  const past = drops.filter(saleEnded)

  return (
    <div className="space-y-6">
      <PageHero title="Drops" sub="Cargo · collections · releases" image="/products/frtb-vest-red-front.jpg" imagePos="85% 40%">
        <BtnLink to="/admin/products/new" size="lg"><Plus size={16} /> New drop</BtnLink>
      </PageHero>

      <Panel className="flex items-center gap-4 p-4">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-cmd-blue/50 bg-cmd-blue/10 text-cmd-blue"><Anchor size={22} /></span>
        <div className="text-sm">
          {dock.phase === 'live'
            ? <><p className="font-semibold">Cargo {cargoNo(dock.cargo)} is on the dock{dock.last ? ' (last run before Christmas)' : ''}</p><p className="text-cmd-grey">A new cargo lands every Wednesday at noon and each one leaves Wednesday 11:59pm (Trinidad time).</p></>
            : <><p className="font-semibold">The weekly cargo run is off</p><p className="text-cmd-grey">The 2026 run went from 11 Nov to Christmas Eve. The schedule is set in the site&rsquo;s code; ask Claude to plan the next run.</p></>}
        </div>
      </Panel>

      <section>
        <SectionTitle>On sale now</SectionTitle>
        {!products ? <ListSkeleton rows={2} /> : live.length === 0 ? (
          <EmptyState title="No live drops" action={<BtnLink to="/admin/products/new"><Plus size={15} /> Create a drop</BtnLink>}>A drop is a product with a <b>sale ends</b> time. Make one in the product editor under Publishing.</EmptyState>
        ) : <div className="grid gap-3 sm:grid-cols-2">{live.map((p) => <DropCard key={p.id} p={p} units={perf.get(p.id)?.units ?? 0} rev={perf.get(p.id)?.revenue ?? 0} />)}</div>}
      </section>

      <Collections />

      {past.length > 0 && (
        <section>
          <SectionTitle>Past drops</SectionTitle>
          <div className="space-y-2">
            {past.map((p) => (
              <Link key={p.id} to={`/admin/products/${p.id}`} className="cmd-panel flex items-center gap-3 p-2.5 pr-3 hover:border-cmd-grey">
                <ProductThumb src={p.image_url} className="h-14 w-14 grayscale" />
                <div className="min-w-0 flex-1"><p className="truncate font-semibold">{p.name}</p><p className="text-xs text-cmd-grey">Closed {new Date(p.sale_ends_at!).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })} · {perf.get(p.id)?.units ?? 0} sold · {money(perf.get(p.id)?.revenue ?? 0)}</p></div>
                <Pill>Archived</Pill><ChevronRight size={18} className="text-cmd-grey" />
              </Link>
            ))}
          </div>
          <p className="mt-2 text-xs text-cmd-grey">Past drops stay on show in the shop with caution tape and can&rsquo;t be bought.</p>
        </section>
      )}
    </div>
  )
}

function DropCard({ p, units, rev }: { p: import('../../../lib/types').Product; units: number; rev: number }) {
  const [edit, setEdit] = useState(false)
  const [when, setWhen] = useState('')
  const [busy, setBusy] = useState(false)
  const save = async (iso: string | null) => {
    setBusy(true)
    try { await saveProduct({ ...p, sale_ends_at: iso }); await refreshProducts(); toast.success(iso ? `${p.name} now closes ${new Date(iso).toLocaleString()}` : `${p.name} is no longer a limited drop`); setEdit(false) }
    catch (e) { toast.error((e as Error).message) } finally { setBusy(false) }
  }
  return (
    <Panel className="overflow-hidden">
      <div className="relative aspect-[16/10] bg-white">
        <img src={p.image_url} alt="" className="h-full w-full object-contain" />
        <span className="absolute left-3 top-3"><Pill tone="cyan" className="!bg-black/70">Live drop</Pill></span>
        {!p.active && <span className="absolute right-3 top-3"><Pill tone="amber" className="!bg-black/70">Draft</Pill></span>}
      </div>
      <div className="p-4">
        <p className="font-display text-lg font-bold">{p.name}</p>
        <p className="flex items-center gap-1.5 text-sm text-cmd-blue"><Clock size={14} /> {left(p.sale_ends_at!)} · closes {new Date(p.sale_ends_at!).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</p>
        <p className="mt-1 text-xs text-cmd-grey">{units} sold · {money(rev)} · {money(p.price)} each</p>
        <div className="mt-3 flex gap-2">
          <BtnLink to={`/admin/products/${p.id}`} tone="outline" size="sm"><Pencil size={13} /> Edit drop</BtnLink>
          <Btn tone="outline" size="sm" onClick={() => { setWhen(''); setEdit(true) }}><Clock size={13} /> Change close time</Btn>
        </div>
      </div>
      <Confirm open={edit} onClose={() => setEdit(false)} busy={busy} confirmLabel="Save close time" title={`When does ${p.name} close?`}
        onConfirm={() => when && save(new Date(when).toISOString())}
        body={<Field label="Sale ends" hint="Times are in your phone's time zone"><In type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} /></Field>} />
    </Panel>
  )
}

function Collections() {
  const { products } = useCommand()
  const [rename, setRename] = useState<{ from: string; to: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const groups = useMemo(() => {
    const m = new Map<string, { total: number; live: number; img: string }>()
    for (const p of products ?? []) {
      const g = m.get(p.category) ?? { total: 0, live: 0, img: p.image_url }
      g.total += 1; if (p.active && !saleEnded(p)) g.live += 1
      m.set(p.category, g)
    }
    return [...m.entries()].sort((a, b) => b[1].total - a[1].total)
  }, [products])
  const doRename = async () => {
    if (!rename || !rename.to.trim() || !products) return
    setBusy(true)
    try {
      for (const p of products.filter((x) => x.category === rename.from)) await saveProduct({ ...p, category: rename.to.trim() })
      await refreshProducts(); toast.success(`Collection renamed to ${rename.to.trim()}`); setRename(null)
    } catch (e) { toast.error((e as Error).message) } finally { setBusy(false) }
  }
  return (
    <section>
      <SectionTitle>Collections</SectionTitle>
      <p className="-mt-2 mb-3 text-sm text-cmd-grey">Each product type is a collection in the shop&rsquo;s filter. Set a product&rsquo;s type in its editor.</p>
      {!products ? <ListSkeleton rows={2} /> : (
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map(([name, g]) => (
            <Panel key={name} className="flex items-center gap-3 p-2.5">
              <ProductThumb src={g.img} className="h-12 w-12" />
              <div className="min-w-0 flex-1">
                <Link to={`/admin/products?c=${encodeURIComponent(name)}`} className="block truncate font-semibold hover:text-cmd-coral">{name}</Link>
                <p className="text-xs text-cmd-grey">{g.live} live · {g.total} total</p>
              </div>
              <button onClick={() => setRename({ from: name, to: name })} aria-label={`Rename ${name}`} className="rounded-lg p-1.5 text-cmd-grey hover:bg-white/5 hover:text-cmd-ivory"><Pencil size={14} /></button>
            </Panel>
          ))}
        </div>
      )}
      <Confirm open={!!rename} onClose={() => setRename(null)} busy={busy} confirmLabel="Rename" onConfirm={doRename} title="Rename collection"
        body={rename && <Field label="New name" hint={`Changes the type on every ${rename.from} product.`}><In value={rename.to} onChange={(e) => setRename({ ...rename, to: e.target.value })} /></Field>} />
    </section>
  )
}

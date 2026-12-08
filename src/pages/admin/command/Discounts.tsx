// DISCOUNTS & PROMOTIONS: the shop's real promo codes (promo_codes table), checked by checkout on the server.
import { useEffect, useState } from 'react'
import { BadgePercent, Copy, Plus } from 'lucide-react'
import { listPromos, savePromo, setPromoActive, setPromoOffer, type Promo } from '../../../lib/promo'
import { toast } from '../../../components/Toast'
import { useCommand } from './data'
import { Btn, EmptyState, Field, In, ListSkeleton, NotConnected, PageHero, Panel, Pill, Sel, Sheet, Toggle } from './ui'

const blank = { code: '', percent: 10, product_id: null as string | null, max_uses: 1, needs_account: true, active: true, note: '' }

export default function Discounts() {
  const { products } = useCommand()
  const [list, setList] = useState<Promo[] | null>(null)
  const [form, setForm] = useState<typeof blank | null>(null)
  const [busy, setBusy] = useState('')
  const load = () => listPromos().then(setList).catch((e) => { toast.error(e.message); setList([]) })
  useEffect(() => { load() }, [])
  const name = (id: string | null) => (id ? products?.find((p) => p.id === id)?.name ?? 'a removed product' : 'any shop tee')

  const create = async () => {
    if (!form) return
    if (list?.some((p) => p.code === form.code.trim().toUpperCase())) return toast.error('That code already exists')
    setBusy('new')
    try { await savePromo(form); toast.success(`${form.code.toUpperCase()} is ready to use at checkout`); setForm(null); load() }
    catch (e) { toast.error((e as Error).message) } finally { setBusy('') }
  }
  const flip = async (p: Promo, what: 'active' | 'offer') => {
    setBusy(p.code)
    try {
      if (what === 'active') await setPromoActive(p.code, !p.active); else await setPromoOffer(p.code, !p.auto_offer)
      toast.success(what === 'active' ? `${p.code} ${p.active ? 'switched off' : 'switched on'}` : p.auto_offer ? `${p.code} no longer offered automatically` : `${p.code} will be offered to the next buyer`)
      load()
    } catch (e) { toast.error((e as Error).message) } finally { setBusy('') }
  }

  return (
    <div className="space-y-5">
      <PageHero title="Discounts" sub="Codes · promotions" image="/products/frtb-tee-white2-front.jpg" imagePos="85% 40%">
        <Btn size="lg" onClick={() => setForm({ ...blank })}><Plus size={16} /> Create code</Btn>
      </PageHero>

      <NotConnected title="What checkout supports">Codes take a percentage off one tee: one product, or any shop tee. Use limits are first come, first served, and cancelling an order frees its use again. Fixed-amount, minimum-spend and scheduled codes aren&rsquo;t built into checkout yet; ask Claude if you need one.</NotConnected>

      {!list ? <ListSkeleton rows={3} /> : list.length === 0 ? (
        <EmptyState title="No promo codes yet" action={<Btn onClick={() => setForm({ ...blank })}><Plus size={15} /> Create your first code</Btn>}>Make a code like FIRST11 for 11% off the new drop.</EmptyState>
      ) : (
        <div className="space-y-2.5">
          {list.map((p) => {
            const left = Math.max(0, p.max_uses - (p.used ?? 0))
            const state = !p.active ? ['grey', 'Off'] : left === 0 ? ['amber', 'Used up'] : ['green', 'Active']
            return (
              <Panel key={p.code} className="flex flex-wrap items-center gap-3 p-3.5">
                <span className="grid h-11 w-11 place-items-center rounded-full border border-cmd-coral/40 bg-cmd-coral/10 text-cmd-coral"><BadgePercent size={20} /></span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <button onClick={() => { navigator.clipboard?.writeText(p.code); toast.success(`${p.code} copied`) }} className="flex items-center gap-1.5 font-mono text-base font-bold hover:text-cmd-coral">{p.code}<Copy size={13} className="text-cmd-grey" /></button>
                    <Pill tone={state[0]}>{state[1]}</Pill>
                    {p.auto_offer && <Pill tone="cyan">Auto-offered</Pill>}
                  </div>
                  <p className="text-sm text-cmd-ivory/80">{p.percent}% off {name(p.product_id)} · {p.used ?? 0}/{p.max_uses} used{p.needs_account ? ' · account needed' : ''}</p>
                  {p.note && <p className="text-xs text-cmd-grey">{p.note}</p>}
                </div>
                <div className="flex gap-2">
                  <Btn size="sm" tone="outline" busy={busy === p.code} onClick={() => flip(p, 'offer')} title="Shows the code at checkout to the next buyer of its product">{p.auto_offer ? 'Stop offering' : 'Offer to next buyer'}</Btn>
                  <Btn size="sm" tone={p.active ? 'danger' : 'coral'} busy={busy === p.code} onClick={() => flip(p, 'active')}>{p.active ? 'Switch off' : 'Switch on'}</Btn>
                </div>
              </Panel>
            )
          })}
        </div>
      )}

      <Sheet open={!!form} onClose={() => setForm(null)} title="Create promo code">
        {form && (
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); create() }}>
            <Field label="Code" hint="3–30 letters, numbers or dashes"><In required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, '') })} className="font-mono uppercase" placeholder="FIRST11" maxLength={30} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Percent off"><In required type="number" min={1} max={100} value={form.percent} onChange={(e) => setForm({ ...form, percent: Number(e.target.value) })} /></Field>
              <Field label="Number of uses"><In required type="number" min={1} value={form.max_uses} onChange={(e) => setForm({ ...form, max_uses: Math.max(1, Number(e.target.value)) })} /></Field>
            </div>
            <Field label="Applies to">
              <Sel value={form.product_id ?? ''} onChange={(e) => setForm({ ...form, product_id: e.target.value || null })}>
                <option value="">Any shop tee</option>
                {(products ?? []).filter((p) => p.active).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </Sel>
            </Field>
            <Toggle on={form.needs_account} onChange={(v) => setForm({ ...form, needs_account: v })} label="Signed-in customers only" hint="Stops one person using it many times as a guest" />
            <Field label="Private note"><In value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="e.g. Instagram giveaway, Dec" /></Field>
            <div className="flex justify-end gap-2 pt-1"><Btn type="button" tone="ghost" onClick={() => setForm(null)}>Cancel</Btn><Btn type="submit" busy={busy === 'new'} disabled={form.code.length < 3}>Create code</Btn></div>
          </form>
        )}
      </Sheet>
    </div>
  )
}

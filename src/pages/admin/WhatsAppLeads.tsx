import { useEffect, useState } from 'react'
import { Phone, Trash2 } from 'lucide-react'
import { Empty, Input, PageLoader } from '../../components/ui'
import { WhatsAppIcon } from '../../components/icons'
import { WA_GREEN } from '../../components/character/WhatsAppOrder'
import { toast } from '../../components/Toast'
import { cx, dateTime } from '../../lib/format'
import { LEAD_STATUSES, deleteLead, followUpLink, listLeads, subscribeLeads, updateLead, waNumber, whoLine, type Lead, type LeadStatus } from '../../lib/whatsappLeads'

/** Character Tee customers who chose "Order on WhatsApp": who they are, what they want, and where each one is up to. */
export default function WhatsAppLeads() {
  const [leads, setLeads] = useState<Lead[] | null>(null)
  const [err, setErr] = useState('')
  const [show, setShow] = useState<'open' | 'all'>('open')

  useEffect(() => {
    const load = () => listLeads().then((l) => { setLeads(l); setErr('') }).catch((e) => { setLeads([]); setErr((e as Error).message) })
    load()
    return subscribeLeads(() => load())
  }, [])

  if (!leads) return <PageLoader />
  const open = leads.filter((l) => l.status !== 'ordered' && l.status !== 'closed')
  const list = show === 'open' ? open : leads
  const fresh = leads.filter((l) => l.status === 'new').length

  const patch = async (l: Lead, p: Partial<Pick<Lead, 'status' | 'admin_note'>>) => {
    setLeads((all) => all!.map((x) => (x.id === l.id ? { ...x, ...p } : x)))
    try { await updateLead(l.id, p) } catch (e) { toast.error((e as Error).message) }
  }
  const remove = async (l: Lead) => {
    setLeads((all) => all!.filter((x) => x.id !== l.id))
    try { await deleteLead(l.id); toast.success(`Deleted ${l.ref}`) } catch (e) { toast.error((e as Error).message) }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-poster text-5xl">WhatsApp orders</h1>
        <p className="text-sm text-ink-400">Character Tee customers who chose to order on WhatsApp. Tap “Message” to open their chat with the photo checklist typed in, then move them along as you go.</p>
      </div>
      {err && <p className="rounded-xl bg-flame/10 p-3 text-sm text-flame">Couldn’t load leads: {err}. If this is new, run go-live SQL 20-whatsapp-leads.sql in Supabase.</p>}

      <div className="flex flex-wrap items-center gap-2">
        {(['open', 'all'] as const).map((k) => (
          <button key={k} onClick={() => setShow(k)} className={cx('rounded-full border px-3.5 py-1.5 text-sm font-medium', show === k ? 'border-black bg-black text-white' : 'border-ink-700')}>
            {k === 'open' ? `Open (${open.length})` : `All (${leads.length})`}
          </button>
        ))}
        {fresh > 0 && <span className="rounded-full bg-acid px-2.5 py-1 text-xs font-semibold text-white">{fresh} new</span>}
      </div>

      {list.length === 0 ? <Empty title={show === 'open' ? 'No open WhatsApp orders' : 'No WhatsApp orders yet'} /> : (
        <div className="grid gap-4 lg:grid-cols-2">
          {list.map((l) => (
            <article key={l.id} className={cx('min-w-0 rounded-2xl border p-4', l.status === 'new' ? 'border-acid/60' : 'border-ink-800')}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-semibold">{l.name}</h2>
                  <p className="text-xs text-ink-400"><span className="font-mono font-semibold text-black">{l.ref}</span> · {dateTime(l.created_at)}</p>
                </div>
                <button onClick={() => remove(l)} className="shrink-0 rounded-full p-2 text-ink-400 hover:bg-ink-800 hover:text-flame" aria-label={`Delete ${l.ref}`}><Trash2 size={16} /></button>
              </div>

              <dl className="mt-3 grid grid-cols-[6.5rem_1fr] gap-x-3 gap-y-1 text-sm">
                <dt className="text-ink-400">WhatsApp</dt><dd className="break-words">{l.phone}</dd>
                <dt className="text-ink-400">Who</dt><dd>{whoLine(l)}</dd>
                <dt className="text-ink-400">Tee</dt><dd>{l.color}{l.sizes && ` · ${l.sizes}`}</dd>
                {l.scene && <><dt className="text-ink-400">Scene</dt><dd className="break-words">{l.scene}</dd></>}
                {l.needed_by && <><dt className="text-ink-400">Needed by</dt><dd className="break-words">{l.needed_by}</dd></>}
                {l.note && <><dt className="text-ink-400">Notes</dt><dd className="whitespace-pre-line break-words">{l.note}</dd></>}
              </dl>

              <div className="mt-4 flex flex-wrap gap-2">
                <a href={followUpLink(l)} target="_blank" rel="noopener noreferrer" onClick={() => l.status === 'new' && patch(l, { status: 'contacted' })}
                  className={cx('flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold', WA_GREEN)}><WhatsAppIcon size={16} /> Message</a>
                <a href={`tel:+${waNumber(l.phone)}`} className="flex items-center gap-2 rounded-full border border-ink-700 px-4 py-2 text-sm font-semibold hover:border-black"><Phone size={15} /> Call</a>
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label="Status">
                {LEAD_STATUSES.map((s) => (
                  <button key={s.id} onClick={() => patch(l, { status: s.id as LeadStatus })} aria-pressed={l.status === s.id}
                    className={cx('rounded-full px-3 py-1 text-xs font-semibold transition', l.status === s.id ? s.cls : 'bg-ink-900 text-ink-400 hover:text-black')}>{s.label}</button>
                ))}
              </div>
              <Input defaultValue={l.admin_note} onBlur={(e) => e.target.value !== l.admin_note && patch(l, { admin_note: e.target.value })}
                placeholder="Your notes, e.g. photos in, quoted 1,400" className="mt-3 !py-2 text-sm" aria-label={`Notes for ${l.ref}`} />
            </article>
          ))}
        </div>
      )}
    </div>
  )
}

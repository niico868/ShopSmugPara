import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronLeft, Copy, Minus, Plus, X } from 'lucide-react'
import { Input, Textarea } from '../ui'
import { WhatsAppIcon } from '../icons'
import { cx, money } from '../../lib/format'
import { sfx } from '../../lib/feedback'
import { toast } from '../Toast'
import { PHONE } from '../../lib/brand'
import { ENVIRONMENTS, SIZES, TEAM_BIG_PEOPLE, TEAM_MAX_PEOPLE, TEAM_MIN_PEOPLE } from '../../lib/character'
import { brandWaLink, leadMessage, leadRef, saveLead, type LeadInput, type LeadWho } from '../../lib/whatsappLeads'

/** WhatsApp green, used only on WhatsApp buttons so the customer knows where the tap goes. */
export const WA_GREEN = 'bg-[#25D366] text-black hover:bg-[#1ebe5b]'

/**
 * "Order on WhatsApp": a short form, then a popup that forwards the details to the brand WhatsApp.
 * The details are saved first, so the owner sees the lead in Admin even if the customer never presses send.
 */
export function WhatsAppOrder({ soloPrice, teamPrice, bigPrice, onBack }: { soloPrice: number; teamPrice: number; bigPrice?: number; onBack: () => void }) {
  const [f, setF] = useState<LeadInput>({ name: '', phone: '', who: 'solo', people: 1, team_name: '', color: 'Black', sizes: '', scene: '', needed_by: '', note: '' })
  const [sceneId, setSceneId] = useState<string>('')
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState<{ ref: string; text: string } | null>(null)
  const set = (p: Partial<LeadInput>) => setF((x) => ({ ...x, ...p }))

  const team = f.who !== 'solo'
  const gaps = { name: !f.name.trim(), phone: f.phone.replace(/\D/g, '').length < 7 }
  const rate = f.who === 'squad' ? bigPrice ?? teamPrice : f.who === 'team' ? teamPrice : soloPrice

  const pickWho = (w: LeadWho) => {
    sfx('select')
    set({ who: w, people: w === 'squad' ? Math.max(f.people, TEAM_BIG_PEOPLE) : w === 'team' ? Math.min(Math.max(f.people, TEAM_MIN_PEOPLE), TEAM_BIG_PEOPLE - 1) : 1, sizes: '' })
  }
  const setPeople = (n: number) => {
    const next = Math.max(TEAM_MIN_PEOPLE, Math.min(TEAM_MAX_PEOPLE, n))
    set({ people: next, who: bigPrice != null && next >= TEAM_BIG_PEOPLE ? 'squad' : 'team' })
  }
  const pickScene = (id: string, label: string) => { sfx('select'); setSceneId(id); set({ scene: id === 'custom' ? '' : label }) }

  const submit = async () => {
    if (gaps.name || gaps.phone) { setTried(true); return }
    setBusy(true)
    const ref = leadRef()
    const lead = { ...f, scene: sceneId === 'custom' ? (f.scene.trim() ? `Own idea: ${f.scene.trim()}` : 'Own idea, will explain') : f.scene }
    // A failed save must not stop the customer: the WhatsApp message still reaches the owner.
    try { await saveLead(lead, ref) } catch { /* table not live yet or offline */ }
    setBusy(false); sfx('success')
    setSent({ ref, text: leadMessage(lead, ref) })
  }

  return (
    <div className="mt-2 animate-rise">
      <button onClick={onBack} className="-ml-1 flex items-center gap-1 text-sm text-ink-400 hover:text-black"><ChevronLeft size={16} /> Other ways to order</button>
      <div className="mt-4 flex items-center gap-3">
        <span className={cx('grid h-11 w-11 shrink-0 place-items-center rounded-full', WA_GREEN)}><WhatsAppIcon size={22} /></span>
        <div>
          <h2 className="font-poster text-xl uppercase leading-none tracking-wide">Order on WhatsApp</h2>
          <p className="mt-1 text-sm text-ink-400">A few details here, then we chat and collect your photos on WhatsApp.</p>
        </div>
      </div>

      <div className="mt-6 space-y-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">Your name</span>
            <Input value={f.name} onChange={(e) => set({ name: e.target.value })} placeholder="First and last name" maxLength={80} autoComplete="name"
              className={cx(tried && gaps.name && '!border-acid')} aria-invalid={tried && gaps.name} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">WhatsApp number</span>
            <Input value={f.phone} onChange={(e) => set({ phone: e.target.value })} placeholder="e.g. 868 123 4567" maxLength={30} inputMode="tel" autoComplete="tel"
              className={cx(tried && gaps.phone && '!border-acid')} aria-invalid={tried && gaps.phone} />
          </label>
        </div>

        <Group label="Who's on it?">
          <Chip on={f.who === 'solo'} onClick={() => pickWho('solo')}>Just me</Chip>
          <Chip on={f.who === 'team'} onClick={() => pickWho('team')}>Team (3 to 5)</Chip>
          {bigPrice != null && <Chip on={f.who === 'squad'} onClick={() => pickWho('squad')}>Squad ({TEAM_BIG_PEOPLE}+)</Chip>}
        </Group>

        {team && (
          <div className="grid animate-rise gap-3 sm:grid-cols-[auto_1fr] sm:items-end">
            <div>
              <span className="mb-1.5 block text-sm font-semibold">How many people?</span>
              <div className="flex w-max items-center rounded-full border border-ink-700">
                <button className="rounded-full p-2.5 disabled:opacity-30" disabled={f.people <= TEAM_MIN_PEOPLE} onClick={() => setPeople(f.people - 1)} aria-label="One less person"><Minus size={16} /></button>
                <span className="w-8 text-center text-lg font-bold" aria-live="polite">{f.people}</span>
                <button className="rounded-full p-2.5 disabled:opacity-30" disabled={f.people >= TEAM_MAX_PEOPLE} onClick={() => setPeople(f.people + 1)} aria-label="One more person"><Plus size={16} /></button>
              </div>
            </div>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">Team name <span className="font-normal text-ink-400">(optional)</span></span>
              <Input value={f.team_name} onChange={(e) => set({ team_name: e.target.value })} placeholder="e.g. Las Cuevas Crew" maxLength={60} />
            </label>
          </div>
        )}

        <Group label="Tee colour">
          {['Black', 'White'].map((c) => (
            <Chip key={c} on={f.color === c} onClick={() => { sfx('select'); set({ color: c }) }}>
              <span className={cx('h-3.5 w-3.5 rounded-full border', c === 'Black' ? 'border-black bg-black' : 'border-ink-600 bg-white')} /> {c}
            </Chip>
          ))}
        </Group>

        {team ? (
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">Sizes <span className="font-normal text-ink-400">(optional, can sort out in the chat)</span></span>
            <Input value={f.sizes} onChange={(e) => set({ sizes: e.target.value })} placeholder="e.g. 2 M, 2 L, 1 XL" maxLength={200} />
          </label>
        ) : (
          <Group label="Size" hint="optional">
            {SIZES.map((s) => <Chip key={s} on={f.sizes === s} onClick={() => { sfx('select'); set({ sizes: f.sizes === s ? '' : s }) }}>{s}</Chip>)}
          </Group>
        )}

        <Group label="Scene" hint="optional">
          {ENVIRONMENTS.map((e) => <Chip key={e.id} on={sceneId === e.id} onClick={() => pickScene(e.id, e.label)}>{e.id === 'custom' ? 'My own idea' : e.label}</Chip>)}
        </Group>
        {sceneId === 'custom' && (
          <Input value={f.scene} onChange={(e) => set({ scene: e.target.value })} placeholder="Describe the scene, e.g. Maracas beach at night" maxLength={280} className="animate-rise" />
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">Needed by <span className="font-normal text-ink-400">(optional)</span></span>
            <Input value={f.needed_by} onChange={(e) => set({ needed_by: e.target.value })} placeholder="e.g. 20 Dec, for a birthday" maxLength={60} />
          </label>
          <label className="block sm:col-span-2">
            <span className="mb-1.5 block text-sm font-semibold">Anything else? <span className="font-normal text-ink-400">(optional)</span></span>
            <Textarea value={f.note} onChange={(e) => set({ note: e.target.value })} placeholder="Poses, names on the tee, ideas…" maxLength={1000} className="!min-h-[72px]" />
          </label>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-ink-800 bg-ink-900 p-4">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-sm text-ink-400">{team ? `${f.people} × ${money(rate)}` : 'Design, tee & print'}</span>
          <b className="text-lg">{money(rate * f.people)}</b>
        </div>
        {tried && (gaps.name || gaps.phone) && <p className="mt-2 text-xs font-semibold text-acid" role="alert">{gaps.name ? 'Add your name' : 'Add a WhatsApp number we can reach'}</p>}
        <button onClick={submit} disabled={busy}
          className={cx('mt-3 flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-base font-semibold transition duration-150 hover:-translate-y-px active:scale-[.97] disabled:opacity-60', WA_GREEN)}>
          <WhatsAppIcon size={20} /> {busy ? 'Saving…' : 'Submit'}
        </button>
        <p className="mt-2 text-center text-[11px] text-ink-400">Nothing to pay yet. We confirm the price and send payment details on WhatsApp.</p>
      </div>

      {sent && <ForwardPopup text={sent.text} refCode={sent.ref} onClose={() => setSent(null)} />}
    </div>
  )
}

/** The mid-screen popup that asks the customer to forward their details to the brand WhatsApp. */
function ForwardPopup({ text, refCode, onClose }: { text: string; refCode: string; onClose: () => void }) {
  const [copied, setCopied] = useState(false)
  const [opened, setOpened] = useState(false)
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', esc)
    return () => { window.removeEventListener('keydown', esc); document.body.style.overflow = prev }
  }, [onClose])
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setCopied(true); toast.success('Message copied') } catch { toast.error('Could not copy. Press and hold the message to copy it.') }
  }
  // Portal to body: the page wrapper animates with a transform, which would trap a fixed overlay.
  return createPortal(
    <div className="fixed inset-0 z-[80] grid place-items-center bg-black/55 p-4 backdrop-blur-sm" onClick={onClose} role="dialog" aria-modal aria-labelledby="wa-pop-title">
      <div className="relative w-full max-w-md animate-rise rounded-3xl bg-white p-5 shadow-2xl sm:p-6" onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} className="absolute right-3 top-3 rounded-full p-2 text-ink-400 hover:bg-ink-800 hover:text-black" aria-label="Close"><X size={18} /></button>
        <span className="relative mx-auto grid h-16 w-16 place-items-center">
          <span className="absolute inset-0 animate-ping rounded-full bg-[#25D366]/30 motion-reduce:animate-none" />
          <span className={cx('relative grid h-16 w-16 place-items-center rounded-full', WA_GREEN)}><WhatsAppIcon size={30} /></span>
        </span>
        <h2 id="wa-pop-title" className="mt-4 text-center font-poster text-xl uppercase tracking-wide">{opened ? 'Sent? You’re in the queue' : 'Last step: send it on WhatsApp'}</h2>
        <p className="mt-1.5 text-center text-sm text-ink-400">
          {opened ? 'Send your photos in the same chat and we’ll take it from there.' : 'Your details are saved. Tap the button to forward this message to us, then send your photos in the same chat.'}
        </p>
        <pre className="mt-4 max-h-44 overflow-auto whitespace-pre-wrap rounded-2xl bg-ink-900 p-3 font-sans text-xs leading-relaxed text-ink-200">{text}</pre>
        <a href={brandWaLink(text)} target="_blank" rel="noopener noreferrer" onClick={() => { sfx('success'); setOpened(true) }}
          className={cx('mt-4 flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-base font-semibold transition duration-150 hover:-translate-y-px active:scale-[.97]', WA_GREEN)}>
          <WhatsAppIcon size={20} /> {opened ? 'Open WhatsApp again' : 'Forward to WhatsApp'}
        </a>
        <div className="mt-3 flex items-center justify-between gap-2 text-xs text-ink-400">
          <button onClick={copy} className="flex items-center gap-1.5 rounded-full px-2 py-1.5 font-semibold hover:text-black">{copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Copied' : 'Copy message'}</button>
          <span>Ref <b className="font-mono text-black">{refCode}</b> · {PHONE}</span>
        </div>
      </div>
    </div>,
    document.body,
  )
}

function Group({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label}>
      <span className="mb-1.5 block text-sm font-semibold">{label}{hint && <span className="font-normal text-ink-400"> ({hint})</span>}</span>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  )
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on}
      className={cx('flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-medium transition active:scale-[.96]', on ? 'border-black bg-black text-white' : 'border-ink-700 hover:border-ink-400')}>
      {children}
    </button>
  )
}

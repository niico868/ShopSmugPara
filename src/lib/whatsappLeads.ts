import { supabase, DEMO } from './supabase'
import { uid } from './format'

/**
 * WhatsApp orders for Character Tees (owner, 2 Dec 2026).
 * The customer fills a short form, the details are saved as a lead the owner sees in Admin,
 * then a popup asks them to forward the same details to the brand WhatsApp, where they send their photos.
 */
export const BRAND_WA_NUMBER = '18683381386'

export type LeadWho = 'solo' | 'team' | 'squad'
export type LeadStatus = 'new' | 'contacted' | 'photos' | 'ordered' | 'closed'

export interface LeadInput {
  name: string
  phone: string
  who: LeadWho
  people: number
  team_name: string
  color: string
  sizes: string
  scene: string
  needed_by: string
  note: string
}
export interface Lead extends LeadInput {
  id: string
  ref: string
  status: LeadStatus
  admin_note: string
  created_at: string
}

/** The steps a lead moves through in Admin, with the button label and colour for each. */
export const LEAD_STATUSES: { id: LeadStatus; label: string; cls: string }[] = [
  { id: 'new', label: 'New', cls: 'bg-acid text-white' },
  { id: 'contacted', label: 'Messaged', cls: 'bg-amber-100 text-amber-900' },
  { id: 'photos', label: 'Photos in', cls: 'bg-sky-100 text-sky-900' },
  { id: 'ordered', label: 'Paid / ordered', cls: 'bg-emerald-100 text-emerald-900' },
  { id: 'closed', label: 'Closed', cls: 'bg-ink-800 text-ink-400' },
]

/** A short code like WA-7K3Q that ties the WhatsApp chat to the saved lead. */
export const leadRef = () => 'WA-' + Array.from({ length: 4 }, () => '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(Math.random() * 32)]).join('')

/** Turns what the customer typed into a number wa.me understands. 7 digits are a Trinidad and Tobago number. */
export function waNumber(phone: string): string {
  const d = phone.replace(/\D/g, '')
  if (d.length === 7) return '1868' + d
  if (d.length === 10 && d.startsWith('868')) return '1' + d
  return d
}

export const whoLine = (l: Pick<LeadInput, 'who' | 'people' | 'team_name'>) =>
  (l.who === 'solo' ? 'Just me' : `${l.who === 'squad' ? 'Squad' : 'Team'} of ${l.people}`) + (l.team_name.trim() ? ` (${l.team_name.trim()})` : '')

/** The message the customer forwards to the brand WhatsApp. */
export function leadMessage(l: LeadInput, ref: string): string {
  const lines = [
    `Hi Smuggler's Paradise! I'd like a Character Tee. (Ref ${ref})`,
    ' ',
    `Name: ${l.name.trim()}`,
    `WhatsApp: ${l.phone.trim()}`,
    `Who's on it: ${whoLine(l)}`,
    `Tee colour: ${l.color}`,
    l.sizes.trim() && `Sizes: ${l.sizes.trim()}`,
    l.scene.trim() && `Scene: ${l.scene.trim()}`,
    l.needed_by.trim() && `Needed by: ${l.needed_by.trim()}`,
    l.note.trim() && `Notes: ${l.note.trim()}`,
    ' ',
    l.who === 'solo' ? "I'll send my photos in this chat next." : "I'll send everyone's photos in this chat next.",
  ]
  // Optional answers left blank come through as '' too, so drop them; the two section gaps are spaces.
  return lines.filter(Boolean).join('\n').replace(/\n \n/g, '\n\n')
}

export const brandWaLink = (text: string) => `https://wa.me/${BRAND_WA_NUMBER}?text=${encodeURIComponent(text)}`

/** The owner's first reply to a lead: opens their chat with the photo checklist typed in. */
export function followUpLink(l: Lead): string {
  const first = l.name.trim().split(/\s+/)[0] || 'there'
  const text = [
    `Hi ${first}, Smuggler's Paradise here about your Character Tee (Ref ${l.ref}).`,
    '',
    l.who === 'solo' ? 'Send us these photos when you can:' : `Send us these photos for each of the ${l.people} people:`,
    '1. A clear face close-up, looking at the camera, in daylight (a must)',
    '2. A side view of the face (optional)',
    '3. A full body photo (optional)',
    '',
    'No sunglasses or filters. Once we have them we confirm the price and send the payment details.',
  ].join('\n')
  return `https://wa.me/${waNumber(l.phone)}?text=${encodeURIComponent(text)}`
}

// ---------------------------------------------------------------------------
// Storage: Supabase table whatsapp_leads, or this browser in demo mode
// ---------------------------------------------------------------------------
const KEY = 'sp.waLeads'
const demoLeads = (): Lead[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') } catch { return [] } }
const demoWrite = (v: Lead[]) => {
  try { localStorage.setItem(KEY, JSON.stringify(v)) } catch { /* storage blocked */ }
  window.dispatchEvent(new CustomEvent('sp:change', { detail: KEY }))
}
const clip = (s: string, n: number) => s.trim().slice(0, n)

/** Saves the lead. Customers are not signed in and cannot read leads back, so nothing is returned. */
export async function saveLead(l: LeadInput, ref: string): Promise<void> {
  const row = {
    ref, name: clip(l.name, 80), phone: clip(l.phone, 30), who: l.who, people: Math.max(1, Math.min(50, l.people)),
    team_name: clip(l.team_name, 60), color: clip(l.color, 20), sizes: clip(l.sizes, 200), scene: clip(l.scene, 300),
    needed_by: clip(l.needed_by, 60), note: clip(l.note, 1000),
  }
  if (DEMO) {
    demoWrite([{ ...row, id: uid(), status: 'new', admin_note: '', created_at: new Date().toISOString() }, ...demoLeads()])
    return
  }
  const { error } = await supabase!.from('whatsapp_leads').insert(row)
  if (error) throw new Error(error.message)
}

export async function listLeads(): Promise<Lead[]> {
  if (DEMO) return demoLeads()
  const { data, error } = await supabase!.from('whatsapp_leads').select('*').order('created_at', { ascending: false }).limit(500)
  if (error) throw new Error(error.message)
  return (data ?? []) as Lead[]
}

export async function updateLead(id: string, patch: Partial<Pick<Lead, 'status' | 'admin_note'>>) {
  if (DEMO) return demoWrite(demoLeads().map((l) => (l.id === id ? { ...l, ...patch } : l)))
  const { error } = await supabase!.from('whatsapp_leads').update(patch).eq('id', id)
  if (error) throw new Error(error.message)
}

export async function deleteLead(id: string) {
  if (DEMO) return demoWrite(demoLeads().filter((l) => l.id !== id))
  const { error } = await supabase!.from('whatsapp_leads').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

/** Calls back on every change; `fresh` is set for a brand-new lead so Admin can ping. */
export function subscribeLeads(cb: (fresh?: Pick<Lead, 'name' | 'ref'>) => void) {
  if (DEMO) {
    const h = (e: Event) => (e as CustomEvent).detail === KEY && cb()
    // Another tab (the shop) added a lead: only a longer list counts as new.
    let seen = demoLeads().length
    const s = (e: StorageEvent) => {
      if (e.key !== KEY) return
      const all = demoLeads()
      cb(all.length > seen && all[0] ? { name: all[0].name, ref: all[0].ref } : undefined)
      seen = all.length
    }
    window.addEventListener('sp:change', h)
    window.addEventListener('storage', s)
    return () => { window.removeEventListener('sp:change', h); window.removeEventListener('storage', s) }
  }
  const ch = supabase!
    .channel(`wa-leads-${uid()}`)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'whatsapp_leads' }, (p) => cb(p.new as Lead))
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'whatsapp_leads' }, () => cb())
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'whatsapp_leads' }, () => cb())
    .subscribe()
  return () => { supabase!.removeChannel(ch) }
}

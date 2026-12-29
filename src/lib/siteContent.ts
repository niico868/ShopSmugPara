import { supabase, DEMO } from './supabase'
import { stripFrom, type PhoneStrip } from './phoneStrip'

/**
 * Home page hero banner the owner edits in Admin > Website Control (SMUGPARA COMMAND).
 * Lives on the single settings row (supabase/2026-12-08-hero-banner.sql adds the columns).
 * When it's switched on, smugpara.com shows it at the very top of the home page, above the drop hero.
 */
export interface HeroBanner {
  hero_enabled: boolean
  hero_headline: string
  hero_sub: string
  hero_cta_label: string
  hero_cta_link: string
  hero_image: string
  hero_image_mobile: string
  hero_align: 'left' | 'center'
}

export const HERO_KEYS: (keyof HeroBanner)[] = ['hero_enabled', 'hero_headline', 'hero_sub', 'hero_cta_label', 'hero_cta_link', 'hero_image', 'hero_image_mobile', 'hero_align']

export const blankHero = (): HeroBanner => ({
  hero_enabled: false, hero_headline: '', hero_sub: '', hero_cta_label: 'Shop now', hero_cta_link: '/shop',
  hero_image: '', hero_image_mobile: '', hero_align: 'left',
})

/** Picks the hero fields out of a settings row (missing before the SQL has run). */
export const heroFrom = (row: Partial<HeroBanner> | null | undefined): HeroBanner => {
  const h = blankHero()
  for (const k of HERO_KEYS) if (row && row[k] !== undefined && row[k] !== null) (h as unknown as Record<string, unknown>)[k] = row[k]
  return h
}

/** True once the go-live SQL has added the hero columns. */
export const heroReady = (row: object | null | undefined) => !!row && 'hero_enabled' in row

const DEMO_KEY = 'sp.hero'

export async function loadHero(): Promise<{ hero: HeroBanner; ready: boolean }> {
  if (DEMO) {
    try { return { hero: heroFrom(JSON.parse(localStorage.getItem(DEMO_KEY) ?? 'null')), ready: true } } catch { return { hero: blankHero(), ready: true } }
  }
  const { data, error } = await supabase!.from('settings').select('*').eq('id', 1).maybeSingle()
  if (error) throw new Error(error.message)
  return { hero: heroFrom(data), ready: heroReady(data) }
}

export async function saveHero(h: HeroBanner) {
  if (DEMO) {
    localStorage.setItem(DEMO_KEY, JSON.stringify(h))
    window.dispatchEvent(new CustomEvent('sp:change', { detail: DEMO_KEY }))
    return
  }
  const { error } = await supabase!.from('settings').update(h).eq('id', 1)
  if (error) {
    if (/hero_/.test(error.message)) throw new Error('The hero banner needs a one-time database update first (see Website Control).')
    throw new Error(error.message)
  }
  // Read it back so "Published" only shows once the database really has it.
  const { data } = await supabase!.from('settings').select('hero_enabled, hero_headline').eq('id', 1).maybeSingle()
  if (!data || data.hero_enabled !== h.hero_enabled || data.hero_headline !== h.hero_headline) throw new Error('Saved, but the change did not read back. Refresh and check again.')
}

// ---------------------------------------------------------------------------
// Phone photo strip (lib/phoneStrip): three photos at the top of the phone home page.
// Kept on the settings row as `phone_strip` (supabase/2026-12-28-phone-strip.sql). In demo mode it sits in the demo
// settings, so the storefront picks it up the same way.
// ---------------------------------------------------------------------------
const DEMO_SETTINGS = 'sp.settings'

export async function loadPhoneStrip(): Promise<{ strip: PhoneStrip; ready: boolean }> {
  if (DEMO) {
    try { return { strip: stripFrom(JSON.parse(localStorage.getItem(DEMO_SETTINGS) ?? 'null')?.phone_strip), ready: true } } catch { return { strip: stripFrom(null), ready: true } }
  }
  const { data, error } = await supabase!.from('settings').select('*').eq('id', 1).maybeSingle()
  if (error) throw new Error(error.message)
  return { strip: stripFrom(data?.phone_strip), ready: !!data && 'phone_strip' in data }
}

export async function savePhoneStrip(strip: PhoneStrip) {
  if (DEMO) {
    let s: Record<string, unknown> = {}
    try { s = JSON.parse(localStorage.getItem(DEMO_SETTINGS) ?? '{}') ?? {} } catch { /* start fresh */ }
    localStorage.setItem(DEMO_SETTINGS, JSON.stringify({ ...s, phone_strip: strip }))
    window.dispatchEvent(new CustomEvent('sp:change', { detail: DEMO_SETTINGS }))
    return
  }
  const { error } = await supabase!.from('settings').update({ phone_strip: strip }).eq('id', 1)
  if (error) {
    if (/phone_strip/.test(error.message)) throw new Error('The phone photo strip needs a one-time database update first (see Website Control).')
    throw new Error(error.message)
  }
  const { data } = await supabase!.from('settings').select('phone_strip').eq('id', 1).maybeSingle()
  if (JSON.stringify(stripFrom(data?.phone_strip)) !== JSON.stringify(stripFrom(strip))) throw new Error('Saved, but the change did not read back. Refresh and check again.')
}

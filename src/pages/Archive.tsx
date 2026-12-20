import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { listProducts } from '../lib/api'
import type { Product } from '../lib/types'
import { ProductCard } from '../components/ProductCard'
import { CautionTape, isArchivedDrop } from '../components/CautionTape'
import { WhatsAppIcon } from '../components/icons'
import { WHATSAPP_CHAT } from '../lib/brand'
import { SPXGTA_PHOTOS } from '../lib/character'

/**
 * The Archive (owner, 20 Dec 2026): past cargo, for people who go looking.
 * It is NOT in the menu, the sitemap or search results. Keep it to 3 links on the site at most:
 *   1. the footer's bottom line (components/Layout.tsx)
 *   2. the limited drop answer in the FAQ (lib/faq.ts)
 *   3. the "Sale ended" note on an archived drop's product page (pages/Product.tsx)
 * Old /character links land here too (App.tsx).
 */

// The retired Character Tees, from the owner's mockups. Copy rule: never say GTA, "game" or Vice City here.
const CHARACTER_LOOKS = [
  { src: SPXGTA_PHOTOS.solo.black.front, label: 'Solo portrait, black' },
  { src: SPXGTA_PHOTOS.solo.white.front, label: 'Solo portrait, white' },
  { src: SPXGTA_PHOTOS.team.black.front, label: 'Team collage, black' },
  { src: SPXGTA_PHOTOS.team.white.front, label: 'Team collage, white' },
]

export default function Archive() {
  const [ended, setEnded] = useState<Product[] | null>(null)
  useEffect(() => { listProducts().then((all) => setEnded(all.filter((p) => isArchivedDrop(p)))).catch(() => setEnded([])) }, [])

  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <p className="text-xs font-semibold uppercase tracking-[.25em] text-acid">You found it</p>
      <h1 className="mt-2 font-poster text-6xl">The archive</h1>
      <p className="mt-3 max-w-2xl text-ink-400">
        Cargo that already left the dock. These pieces are off the shelves and taped off, kept here for the ones who go looking.
        Want one back? Ask us and we&rsquo;ll tell you if a re-run is on the way.
      </p>

      <section className="mt-14">
        <h2 className="font-poster text-3xl">Smug City Character Tees</h2>
        <p className="mt-1 text-sm text-ink-400">Customers drawn into the world, solo or as a whole crew. Retired for now.</p>
        <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-5 lg:grid-cols-4">
          {CHARACTER_LOOKS.map((l) => (
            <figure key={l.src}>
              <div className="relative aspect-square overflow-hidden border border-ink-800 bg-white">
                <img src={l.src} alt={`Character Tee, ${l.label.toLowerCase()}`} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-contain" />
                <CautionTape />
              </div>
              <figcaption className="mt-3 text-center text-xs uppercase tracking-wide text-ink-400">{l.label}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      {!!ended?.length && (
        <section className="mt-16">
          <h2 className="font-poster text-3xl">Ended drops</h2>
          <p className="mt-1 text-sm text-ink-400">Limited runs whose sale has closed. Tap one to see every look.</p>
          <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {ended.map((p, i) => <ProductCard key={p.id} product={p} delay={i} />)}
          </div>
        </section>
      )}

      <div className="mt-16 flex flex-col items-start gap-4 border-t border-ink-800 pt-8 sm:flex-row sm:items-center sm:justify-between">
        <a href={WHATSAPP_CHAT} target="_blank" rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-5 py-2.5 text-sm font-bold text-black transition hover:bg-black hover:text-white">
          <WhatsAppIcon size={18} /> Ask about a re-run
        </a>
        <Link to="/shop" className="inline-flex items-center gap-2 text-sm font-semibold hover:text-acid">Back to what&rsquo;s on the shelves <ArrowRight size={16} /></Link>
      </div>
    </div>
  )
}

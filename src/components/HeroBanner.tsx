import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { loadHero, type HeroBanner as Hero } from '../lib/siteContent'
import { cx } from '../lib/format'

/** The banner itself: used on the home page and as the live preview in Admin > Website Control. */
export function HeroBannerView({ hero, preview }: { hero: Hero; preview?: 'mobile' | 'desktop' }) {
  const centre = hero.hero_align === 'center'
  const internal = hero.hero_cta_link.startsWith('/')
  const cta = hero.hero_cta_label && hero.hero_cta_link && (
    internal
      ? <Link to={hero.hero_cta_link} className="mt-6 inline-flex items-center gap-2 bg-acid px-6 py-3 text-xs font-bold uppercase tracking-[.2em] text-white transition hover:bg-acid-dark">{hero.hero_cta_label} <ArrowRight size={15} /></Link>
      : <a href={hero.hero_cta_link} target="_blank" rel="noreferrer" className="mt-6 inline-flex items-center gap-2 bg-acid px-6 py-3 text-xs font-bold uppercase tracking-[.2em] text-white transition hover:bg-acid-dark">{hero.hero_cta_label} <ArrowRight size={15} /></a>
  )
  const mobileImg = hero.hero_image_mobile || hero.hero_image
  return (
    <section className={cx('relative overflow-hidden bg-black text-white', preview === 'mobile' ? 'min-h-[420px]' : 'min-h-[420px] sm:min-h-[520px]')}>
      {preview === 'mobile' ? (mobileImg && <img src={mobileImg} alt="" className="absolute inset-0 h-full w-full object-cover" />)
        : preview === 'desktop' ? (hero.hero_image && <img src={hero.hero_image} alt="" className="absolute inset-0 h-full w-full object-cover" />)
          : (
            <picture>
              {hero.hero_image_mobile && <source media="(max-width: 639px)" srcSet={hero.hero_image_mobile} />}
              {hero.hero_image && <img src={hero.hero_image} alt="" fetchPriority="high" className="absolute inset-0 h-full w-full object-cover" />}
            </picture>
          )}
      <span aria-hidden className={cx('absolute inset-0', centre ? 'bg-black/45' : 'bg-gradient-to-r from-black/85 via-black/50 to-transparent')} />
      <div className={cx('relative mx-auto flex max-w-7xl flex-col justify-center px-6 py-16', preview === 'mobile' ? 'min-h-[420px]' : 'min-h-[420px] sm:min-h-[520px] sm:px-10', centre && 'items-center text-center')}>
        {hero.hero_headline && <h2 className={cx('max-w-2xl font-poster uppercase leading-[1.02]', preview === 'mobile' ? 'text-4xl' : 'text-4xl sm:text-6xl')}>{hero.hero_headline}</h2>}
        {hero.hero_sub && <p className="mt-4 max-w-xl text-sm text-white/85 sm:text-base">{hero.hero_sub}</p>}
        {cta}
      </div>
    </section>
  )
}

/** Home page: shows the owner's banner when it's switched on, nothing otherwise. */
export default function HeroBanner() {
  const [hero, setHero] = useState<Hero | null>(null)
  useEffect(() => { loadHero().then((r) => setHero(r.hero)).catch(() => {}) }, [])
  if (!hero?.hero_enabled || !(hero.hero_headline || hero.hero_image)) return null
  return <HeroBannerView hero={hero} />
}

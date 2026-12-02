import type { Product } from '../lib/types'
import { ProductCard } from './ProductCard'
import { byColour, COLOUR_SWATCH } from '../lib/teeColour'
import { cx } from '../lib/format'

/**
 * Products shown in groups by tee colour (black tees, white tees...), each with a small swatch heading.
 * `compact` is the homepage version: a slimmer heading, and an odd last card centred on phones.
 */
export function ColourGroups({ products, compact }: { products: Product[]; compact?: boolean }) {
  const groups = byColour(products)
  let n = 0
  return (
    <div className={compact ? 'space-y-10' : 'space-y-14'}>
      {groups.map(({ colour, items }) => (
        <section key={colour} aria-label={`${colour} tees`}>
          <div className={cx('mb-4 flex items-center gap-2.5', !compact && 'border-b border-black/10 pb-3')}>
            <span aria-hidden className="h-3.5 w-3.5 shrink-0 rounded-full ring-1 ring-black/25" style={{ background: COLOUR_SWATCH[colour] }} />
            <h3 className="text-xs font-semibold uppercase tracking-[.22em]">{colour === 'Colour' ? 'Other colours' : `${colour} tees`}</h3>
            <span className="text-xs text-ink-400">{items.length}</span>
          </div>
          <div className={cx('grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-5 md:grid-cols-3 lg:grid-cols-4', compact && 'gap-y-10 sm:gap-x-5')}>
            {items.map((p, i) => (
              <div key={p.id} className={cx(items.length % 2 === 1 && i === items.length - 1 && 'max-md:col-span-2 max-md:mx-auto max-md:w-[calc(50%-0.375rem)] sm:max-md:w-[calc(50%-0.625rem)]')}>
                <ProductCard product={p} delay={n++} />
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}

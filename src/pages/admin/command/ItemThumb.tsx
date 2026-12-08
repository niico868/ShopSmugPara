import { Shirt } from 'lucide-react'
import { ItemThumb as Base } from '../../../components/ItemThumb'
import type { OrderItem } from '../../../lib/types'
import { cx } from '../../../lib/format'

/** Order line thumbnail (product photo or custom tee mockup) framed for the dark app. */
export function ItemThumb({ item, className }: { item?: OrderItem; className?: string }) {
  if (!item) return <div className={cx('grid shrink-0 place-items-center rounded-[10px] border border-cmd-line bg-cmd-char text-cmd-grey', className)}><Shirt size={20} /></div>
  return <Base item={item} className={cx('shrink-0 !rounded-[10px] !border-cmd-line', className)} />
}

/** Product photo on its white studio background, cropped to a square. */
export function ProductThumb({ src, className, alt = '' }: { src?: string; className?: string; alt?: string }) {
  return (
    <div className={cx('shrink-0 overflow-hidden rounded-[10px] border border-cmd-line bg-white', className)}>
      {src ? <img src={src} alt={alt} loading="lazy" className="h-full w-full object-contain" /> : <div className="grid h-full w-full place-items-center bg-cmd-char text-cmd-grey"><Shirt size={20} /></div>}
    </div>
  )
}

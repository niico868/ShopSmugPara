import type { RewardId } from './rewards'
import type { CharacterBrief } from './character'

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'in_production'
  | 'ready'
  | 'shipped'
  | 'delivered'
  | 'cancelled'

export type PaymentStatus = 'unpaid' | 'paid' | 'refunded'
export type ProofStatus = 'none' | 'sent' | 'approved' | 'changes'

export interface Product {
  id: string
  slug: string
  name: string
  description: string
  price: number
  category: string
  colors: string[]
  sizes: string[]
  image_url: string
  /** Extra photos, e.g. the back of the tee. */
  images?: string[]
  featured: boolean
  active: boolean
  /** Premium drops (like Sovereignty) can never be a free reward tee. */
  premium?: boolean
  /** Style + colour options, each with its own photos (front first). Empty for single-look tees. */
  variants?: ProductVariant[] | null
  /** Limited drops: after this time the tee stays on show but can't be bought. */
  sale_ends_at?: string | null
  created_at: string
}

export interface ProductVariant {
  id: string
  /** e.g. "Oversized tee" or "Cut sleeve vest". */
  style: string
  /** e.g. "Black / gold print". */
  color: string
  /** Garment colour and print colour, for the swatch. */
  swatch: string
  print: string
  images: string[]
}

export type Side = 'front' | 'back'
/** Every place on the shirt that can carry a print. */
export type Area = 'front' | 'back' | 'sleeve_left' | 'sleeve_right' | 'label'

export interface Layer {
  id: string
  type: 'text' | 'image'
  x: number
  y: number
  rotation: number
  // text
  text?: string
  font?: string
  fill?: string
  size?: number
  weight?: number
  outline?: { color: string; width: number }
  shadow?: boolean
  /** Bend in degrees of arc: positive arches up, negative curves down. */
  curve?: number
  /** Team orders: this text is replaced by each player's name or number. */
  roster?: 'name' | 'number'
  // image
  src?: string
  width?: number
  aspect?: number
  /** Pixel width of the stored image, for the blurry-print warning. Absent for vector art. */
  px?: number
  /** The automatic content check thought this might be explicit; staff should look closely. */
  flagged?: boolean
  /** Colour wheel turn in degrees (-180..180). */
  hue?: number
  /** Brightness slider, white (-100) to black (100). */
  tone?: number
  /** Where the artwork sits on the brightness slider unchanged: 0, or an end for art that is already white or black. */
  toneBase?: number
}

export interface RosterRow { name: string; number: string; size: string }

export interface Design {
  color: string
  fit?: 'regular' | 'oversized'
  /** When the customer agreed to the design rules (set as it goes in the bag). */
  rules_accepted_at?: string
  front: Layer[]
  back: Layer[]
  sleeve_left?: Layer[]
  sleeve_right?: Layer[]
  label?: Layer[]
  /** Size the design was laid out on, so the mockup shows prints true to scale. */
  size?: string
  /** Printed area of each print in square inches (checked by staff). */
  print_sq_in?: Partial<Record<Area, number>>
  /** Price length of each print in inches: square inches ÷ 22 (see PRICE_STRIP_IN). Used for pricing. */
  print?: Partial<Record<Area, number>>
  /** Team order: one tee per row. */
  roster?: RosterRow[]
}

export interface SavedDesign {
  id: string
  name: string
  design: Design
  preview: string | null
  /** The 1200x630 picture that shared links unfurl into (WhatsApp, Facebook, …). */
  share_image?: string | null
  shared: boolean
  created_at: string
  updated_at: string
}

export interface OrderItem {
  id: string
  kind: 'catalog' | 'custom'
  product_id: string | null
  name: string
  color: string
  size: string
  qty: number
  unit_price: number
  image_url: string
  design?: Design | null
  preview?: string | null
  /** Set when a reward pays for this tee (see src/lib/rewards.ts). */
  reward?: RewardId | null
  /** Character Tees: photos, names and consent. Sent to attach_character_briefs, not stored on the item. */
  brief?: CharacterBrief | null
}

export interface OrderEvent {
  id: string
  created_at: string
  status: OrderStatus | null
  note: string
}

export interface Order {
  id: string
  code: string
  created_at: string
  customer_name: string
  email: string
  phone: string
  fulfillment: 'delivery' | 'pickup'
  address: string
  notes: string
  status: OrderStatus
  payment_status: PaymentStatus
  payment_method: string
  subtotal: number
  shipping: number
  /** Taken off by a reward, e.g. 50 TTD for 300 Paradise Points. */
  discount?: number
  total: number
  proof_url?: string | null
  proof_status?: ProofStatus
  proof_note?: string
  items: OrderItem[]
  events: OrderEvent[]
}

export interface Settings {
  store_name: string
  currency: string
  /** Custom tee price, covering `print_included_in` running inches of print across all areas. */
  custom_base_price: number
  /** Running inches of print (all areas together) the base price covers. */
  print_included_in: number
  /** Second price point: `price_at_tier` at `price_tier_in` running inches. */
  price_tier_in: number
  price_at_tier: number
  /** Last price point: `price_at_max` at `price_max_in` running inches. */
  price_max_in: number
  price_at_max: number
  /** Added per running inch beyond `price_max_in`. */
  price_per_inch_after: number
  shipping_fee: number
  free_shipping_over: number
  /** Unused: the brand WhatsApp link lives in brand.ts. Kept so saved settings rows still load. */
  whatsapp: string
  announcement: string
  payment_instructions: string
  /** Invite link to the community group that any rewards badge unlocks. Empty: the Smuggler World Community group (brand.ts). */
  community_url: string
  /** Home hero banner (supabase/2026-12-08-hero-banner.sql). Missing until that SQL has run. */
  hero_enabled?: boolean
  hero_headline?: string
  hero_sub?: string
  hero_cta_label?: string
  hero_cta_link?: string
  hero_image?: string
  hero_image_mobile?: string
  hero_align?: 'left' | 'center'
  /** Phone home photo strip (lib/phoneStrip, supabase/2026-12-28-phone-strip.sql). Missing until that SQL has run. */
  phone_strip?: unknown
}

export interface CheckoutInput {
  customer_name: string
  email: string
  phone: string
  fulfillment: 'delivery' | 'pickup'
  address: string
  notes: string
  payment_method: string
  items: OrderItem[]
  /** Spend Paradise Points on the credit off this order. */
  use_credit?: boolean
  /** A 20% custom-order code from the account (see RewardCode). */
  reward_code?: string
  /** A promo code such as FIRST11 (see src/lib/promo.ts). */
  promo_code?: string
}

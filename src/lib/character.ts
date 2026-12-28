// Main Character Tees: customers send photos and we draw them into Smuggler World as an illustrated cover tee.
// Two versions: a Solo portrait (just you, or you + 1 as a Duo) and a Team collage (3+ people).
// Prices live on the products (supabase/2026-11-21-character-tees.sql); this file holds the rules and the brief.
// Wording rule (owner, 28 Dec 2026): no GTA branding anywhere. Never say GTA, Grand Theft, "game", Vice City or
// fan art. The art is Smug Para's own illustrated style: say Smuggler World, cover and main character.

export type Mode = 'solo' | 'team'
export type CharacterKind = 'solo' | 'duo' | 'team'
export type Garment = 'tee' | 'hoodie'

export const CHARACTER_CATEGORY = 'Character'

/** Product slug for each kind and garment, e.g. character-team-hoodie. */
export const characterSlug = (kind: CharacterKind, garment: Garment) => `character-${kind}${garment === 'hoodie' ? '-hoodie' : ''}`
export const CHARACTER_SLUGS = (['solo', 'duo', 'team'] as const).flatMap((k) => [characterSlug(k, 'tee'), characterSlug(k, 'hoodie')])

export const TEAM_MIN_PEOPLE = 3
export const TEAM_MAX_PEOPLE = 20
/** Big teams (owner, 23 Nov 2026): 6 or more people pay the lower price of their own product (TTD 280 a tee). */
export const TEAM_BIG_PEOPLE = 6
export const TEAM_BIG_SLUG = 'character-team-6'
export const HOODIE_EXTRA = 100
/** Hoodies are off while the hoodie artwork is being made (owner, 23 Nov 2026). Flip to true to bring them back. */
export const HOODIES_ON = false
/** Duo (Me + 1) is off until the couple design is ready (owner, 23 Nov 2026). Flip to true to bring it back. */
export const DUO_ON = false

/** The owner's mockups (public/products/main-character), shown instead of the database pictures. Both designs share the same back. */
type Tone = 'black' | 'white'
const SPX = '/products/main-character/'
export const COVER_PHOTOS: Record<Mode, Record<Tone, { front: string; back: string }>> = {
  solo: {
    black: { front: `${SPX}solo-black-front.jpg`, back: `${SPX}black-back.jpg` },
    white: { front: `${SPX}solo-white-front.jpg`, back: `${SPX}white-back.jpg` },
  },
  team: {
    black: { front: `${SPX}team-black-front.jpg`, back: `${SPX}black-back.jpg` },
    white: { front: `${SPX}team-white-front.jpg`, back: `${SPX}white-back.jpg` },
  },
}

/** The garments customers can pick right now. */
export const GARMENTS: Garment[] = HOODIES_ON ? ['tee', 'hoodie'] : ['tee']
export const SIZES = ['S', 'M', 'L', 'XL', '2XL', '3XL']

export const ENVIRONMENTS = [
  { id: 'north-coast', label: 'North Coast bay', hint: 'Golden bay, turquoise water, green hills' },
  // The id stays 'smugcity' so older briefs still read; the scene itself is now the Port of Spain waterfront.
  { id: 'smugcity', label: 'Port of Spain sunset', hint: 'Pastel sunset over the Port of Spain waterfront' },
  { id: 'custom', label: 'Custom environment', hint: 'Describe your own scene' },
] as const
export type EnvironmentId = (typeof ENVIRONMENTS)[number]['id']

/** One intro for the whole page: solo, duo and team all start from the same heading. */
export const PAGE_INTRO = `Send a selfie. We draw you into Smuggler World as a full illustrated cover, printed big on a heavyweight tee${HOODIES_ON ? ' or hoodie' : ''}. Just you${DUO_ON ? ', you and a partner,' : ''} or your whole crew in one collage.`

/** Why it is safe to order: shown as three short lines under the intro, before the customer picks how to order. */
export const PROOF_POINTS = ['Proof on WhatsApp in 48 hours', 'Two free tweaks. Nothing prints until you approve', 'Made in Trinidad and Tobago'] as const

/** The moments people order these for: gives a crew a reason to order now. */
export const OCCASIONS = ['Birthdays', 'Crew trips', 'Sports teams', 'Carnival sections', 'Graduations', 'Hike clubs'] as const

/** The copy and artwork for each version of the page. */
export const MODE_COPY: Record<Mode, { label: string; eyebrow: string; title: string; intro: string; steps: [string, string][] }> = {
  solo: {
    label: 'Solo portrait',
    eyebrow: 'Main Character Tees',
    title: 'Be the main\ncharacter',
    intro: `Send a selfie and we draw you into Smuggler World, printed big on a heavyweight tee${HOODIES_ON ? ' or hoodie' : ''}.`,
    steps: [
      ['Send your photo.', 'One clear close-up: face the camera, daylight, no sunglasses, no filters.'],
      ['We draw you in.', 'Proof on WhatsApp within 48 hours of payment. Two free tweaks.'],
      ['Approve, then we print.', `Printed on a heavyweight tee${HOODIES_ON ? ' or hoodie' : ''}, delivered or ready for pickup.`],
    ],
  },
  team: {
    label: 'Team collage',
    eyebrow: 'Crew Cover Tees',
    title: 'Your crew. One cover.',
    intro: 'Send everyone\'s photo. We put the whole crew on one illustrated cover, Smuggler World style, with a proof in 48 hours.',
    steps: [
      ['Break down your collage.', 'How many people, each alias and what they are doing in their panel.'],
      ['Send team member photos.', 'All in one go: a front close-up for each person, side face and full body optional.'],
      ['We draw it in 48 hours.', '2 free tweaks available.'],
      ['Print approved, produced.', 'Ready for delivery or pickup.'],
    ],
  },
}

export type PhotoSlot = 'front' | 'side' | 'body'
export const PHOTO_SLOTS: { id: PhotoSlot; label: string; hint: string; required: boolean }[] = [
  { id: 'front', label: 'Close-up face', hint: 'Front, looking at the camera', required: true },
  { id: 'side', label: 'Face side', hint: 'Turn your head to one side', required: false },
  { id: 'body', label: 'Full body', hint: 'Head to toe, standing', required: false },
]

/** A photo in the private "faces" bucket (or a data URL in demo mode). `preview` is only for this screen. */
export interface FacePhoto { path: string; preview?: string }

export interface Person {
  id: string
  name: string
  alias: string
  /** What they are doing in their panel, e.g. "counting cash on the jetty". */
  action: string
  size: string
  photos: Partial<Record<PhotoSlot, FacePhoto>>
}

export const blankPerson = (id: string): Person => ({ id, name: '', alias: '', action: '', size: 'M', photos: {} })

/** Everything we need to draw the art, saved with the order (photo previews stripped). */
export interface CharacterBrief {
  kind: CharacterKind
  garment: Garment
  team_name: string
  environment: EnvironmentId
  custom_environment: string
  people: Person[]
  note: string
  consent_people: boolean
  consent_age: boolean
  consent_fan_art: boolean
  ads_ok: boolean
}

export const CONSENTS = {
  consent_people: 'I am the person in these photos, or I have permission from every person shown.',
  consent_age: 'Everyone shown is 18 or older, or I am their parent or guardian.',
  // Field name kept so older briefs still read; it now records that the customer is fine with Smug Para's own art style.
  consent_fan_art: 'I understand Smug Para draws the artwork in its own illustrated style and sends a proof before printing.',
} as const
export const ADS_CONSENT = 'Smug Para can show the finished design in ads and posts. (Optional)'
/** The one tick box on the review screen: it covers all three CONSENTS above (owner, Nov 2026). */
export const CONSENT_ALL = 'Everyone in these photos is 18+ (or I am their guardian) and agreed to be drawn by Smug Para.'

/** What every Character Tee price includes, shown with the price the whole way through the order. */
export const PRICE_INCLUDES = 'Design, quality tee and print included'
/** The only hint at crew pricing before a team size is picked: no numbers up front (owner, 23 Nov 2026). */
export const CREW_LINE = 'Rolling with a crew? The bigger the team, the better the rate.'

/** What is still missing for one person, in the order they should fix it. */
export function personGaps(p: Person, mode: Mode): string[] {
  return [
    mode === 'team' && !p.alias.trim() && !p.name.trim() && 'name or alias',
    !p.photos.front && 'close-up face',
  ].filter(Boolean) as string[]
}

/** Shrinks a photo to at most `max` pixels on its long side as a JPEG, so uploads stay small and fast. */
export function shrinkPhoto(file: File, max = 1600): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale)
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      resolve(c.toDataURL('image/jpeg', 0.88))
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('That file is not a photo we can read. Try a JPG or PNG.')) }
    img.src = url
  })
}

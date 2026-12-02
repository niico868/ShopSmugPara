import type { Order, OrderStatus, Product, Settings } from './types'
import { orderCode, uid } from './format'

const art = (inner: string) =>
  'data:image/svg+xml;charset=utf-8,' +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">${inner}</svg>`)

const IMPACT = 'Impact, Haettenschweiler, Arial Narrow Bold, sans-serif'

export const SEED_ART = {
  smugMode: art(`
    <text textLength="340" lengthAdjust="spacingAndGlyphs" x="200" y="185" font-family="${IMPACT}" font-size="150" text-anchor="middle" fill="#c6ff3d">SMUG</text>
    <text textLength="340" lengthAdjust="spacingAndGlyphs" x="200" y="330" font-family="${IMPACT}" font-size="150" text-anchor="middle" fill="none" stroke="#c6ff3d" stroke-width="4">MODE</text>`),
  paraSun: art(`
    <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd23d"/><stop offset="1" stop-color="#ff5c39"/></linearGradient>
    <clipPath id="c"><circle cx="200" cy="190" r="150"/></clipPath></defs>
    <circle cx="200" cy="190" r="150" fill="url(#g)"/>
    <g clip-path="url(#c)" fill="#111">${[0, 1, 2, 3, 4].map((i) => `<rect x="40" y="${215 + i * 26}" width="320" height="${6 + i * 3}"/>`).join('')}</g>
    <text textLength="300" lengthAdjust="spacingAndGlyphs" x="200" y="385" font-family="${IMPACT}" font-size="46" letter-spacing="14" text-anchor="middle" fill="#ffd23d">PARA SUN</text>`),
  noStress: art(`
    <circle cx="200" cy="160" r="110" fill="#ffd23d"/>
    <circle cx="160" cy="135" r="14" fill="#111"/><circle cx="240" cy="135" r="14" fill="#111"/>
    <path d="M140 185 Q200 240 260 185" stroke="#111" stroke-width="14" fill="none" stroke-linecap="round"/>
    <text textLength="340" lengthAdjust="spacingAndGlyphs" x="200" y="340" font-family="${IMPACT}" font-size="78" text-anchor="middle" fill="#f4f1ea">NO STRESS</text>`),
  certified: art(`
    <circle cx="200" cy="200" r="170" fill="none" stroke="#f4f1ea" stroke-width="6"/>
    <circle cx="200" cy="200" r="150" fill="none" stroke="#f4f1ea" stroke-width="2" stroke-dasharray="6 8"/>
    <text textLength="250" lengthAdjust="spacingAndGlyphs" x="200" y="185" font-family="${IMPACT}" font-size="64" text-anchor="middle" fill="#f4f1ea">CERTIFIED</text>
    <text textLength="220" lengthAdjust="spacingAndGlyphs" x="200" y="265" font-family="${IMPACT}" font-size="96" text-anchor="middle" fill="#c6ff3d">SMUG</text>
    ${[-1, 0, 1].map((i) => `<text x="${200 + i * 50}" y="115" font-size="34" text-anchor="middle" fill="#c6ff3d">★</text>`).join('')}
    <text textLength="170" lengthAdjust="spacingAndGlyphs" x="200" y="320" font-family="Arial, sans-serif" font-size="20" letter-spacing="8" text-anchor="middle" fill="#f4f1ea">EST. 2026</text>`),
  grid: art(`
    ${Array.from({ length: 36 }, (_, i) => {
      const x = (i % 6) * 50 + 50, y = Math.floor(i / 6) * 40 + 40
      return (i + Math.floor(i / 6)) % 2 ? `<rect x="${x}" y="${y}" width="50" height="40" fill="#111"/>` : ''
    }).join('')}
    <rect x="50" y="40" width="300" height="240" fill="none" stroke="#111" stroke-width="4"/>
    <text textLength="300" lengthAdjust="spacingAndGlyphs" x="200" y="360" font-family="${IMPACT}" font-size="80" text-anchor="middle" fill="#111">PARA GRID</text>`),
  midnight: art(`
    <circle cx="200" cy="170" r="120" fill="#f4f1ea"/><circle cx="250" cy="140" r="110" fill="#1d2a4d"/>
    ${[[80, 70], [330, 90], [310, 250], [100, 260], [60, 170]].map(([x, y]) => `<text x="${x}" y="${y}" font-size="30" fill="#ffd23d">✦</text>`).join('')}
    <text textLength="340" lengthAdjust="spacingAndGlyphs" x="200" y="355" font-family="${IMPACT}" font-size="64" letter-spacing="4" text-anchor="middle" fill="#f4f1ea">MIDNIGHT CLUB</text>`),
  built: art(`
    ${[0, 1, 2].map((i) => `<text textLength="320" lengthAdjust="spacingAndGlyphs" x="200" y="${130 + i * 95}" font-family="${IMPACT}" font-size="110" text-anchor="middle" fill="${i === 1 ? '#ff5c39' : 'none'}" stroke="#ff5c39" stroke-width="3">BUILT</text>`).join('')}
    <text textLength="320" lengthAdjust="spacingAndGlyphs" x="200" y="385" font-family="${IMPACT}" font-size="52" letter-spacing="10" text-anchor="middle" fill="#f4f1ea">DIFFERENT</text>`),
  moodRing: art(`
    ${['#ff5c39', '#ffd23d', '#c6ff3d', '#5ee6c1', '#8fc6f0', '#b48cff'].map((c, i) => `<circle cx="200" cy="175" r="${150 - i * 24}" fill="${c}"/>`).join('')}
    <text textLength="320" lengthAdjust="spacingAndGlyphs" x="200" y="380" font-family="${IMPACT}" font-size="58" letter-spacing="6" text-anchor="middle" fill="#111">MOOD RING</text>`),
}

const now = Date.now()
const daysAgo = (d: number) => new Date(now - d * 86400000).toISOString()

const p = (
  slug: string, name: string, price: number, category: string, colors: string[], image_url: string,
  description: string, featured = false,
): Product => ({
  id: uid(), slug, name, price, category, colors, image_url, description, featured,
  sizes: ['S', 'M', 'L', 'XL', '2XL'], active: true, created_at: daysAgo(40),
})

export const seedProducts = (): Product[] => [
  {
    ...p('sovereignty', 'Sovereignty', 525, 'Oversized', ['#111111'], '/products/sovereignty-front.jpg',
      'Things money can\'t buy back. Black oversized, cropped tee with a gold print front and back. Ultra heavyweight 400gsm cotton.', true),
    images: ['/products/sovereignty-back.jpg'],
    sizes: ['S', 'M', 'L', 'XL', '2XL', '3XL'],
    premium: true,
  },
  {
    ...p('sovereignty-fm', 'Sovereignty (Female)', 425, 'Cropped Tee', ['#FFFFFF'], '/products/sovereignty-fm-v2-front.jpg',
      'Things money can\'t buy back. White oversized, extra cropped tee with a pink print front and back. Ultra heavyweight 400gsm cotton.', true),
    images: ['/products/sovereignty-fm-v2-back.jpg'],
    sizes: ['S', 'M', 'L', 'XL', '2XL', '3XL'],
    premium: true,
  },
  {
    ...p('11-11-frtb', '11/11 FRTB', 350, 'Limited', ['#111111', '#FFFFFF'], '/products/frtb-tee-gold-front.jpg',
      "Faith Rewards The Brave. Limited 11/11 drop, on sale until Wednesday 11:59pm. Unisex. Pick the oversized tee or the regular-size cut sleeve vest. Black with a gold or red print, or white with a black print. 240gsm heavyweight cotton.", true),
    images: ['/products/frtb-tee-gold-back.jpg'],
    sizes: ['S', 'M', 'L', 'XL'],
    sale_ends_at: '2026-11-16T03:59:59Z',
    variants: [
      { id: 'tee-gold', style: 'Oversized tee', color: 'Black / gold print', swatch: '#111111', print: '#F2B91A', images: ['/products/frtb-tee-gold-front.jpg', '/products/frtb-tee-gold-back.jpg'] },
      { id: 'tee-red', style: 'Oversized tee', color: 'Black / red print', swatch: '#111111', print: '#E12124', images: ['/products/frtb-tee-red-front.jpg', '/products/frtb-tee-red-back.jpg'] },
      { id: 'tee-white', style: 'Oversized tee', color: 'White / black print', swatch: '#FFFFFF', print: '#111111', images: ['/products/frtb-tee-white2-front.jpg', '/products/frtb-tee-white2-back.jpg'] },
      { id: 'vest-gold', style: 'Cut sleeve vest', color: 'Black / gold print', swatch: '#111111', print: '#F2B91A', images: ['/products/frtb-vest-gold-front.jpg', '/products/frtb-vest-gold-back.jpg'] },
      { id: 'vest-red', style: 'Cut sleeve vest', color: 'Black / red print', swatch: '#111111', print: '#E12124', images: ['/products/frtb-vest-red-front.jpg', '/products/frtb-vest-red-back.jpg'] },
      { id: 'vest-white', style: 'Cut sleeve vest', color: 'White / black print', swatch: '#FFFFFF', print: '#111111', images: ['/products/frtb-vest-white-front.jpg', '/products/frtb-vest-white-back.jpg'] },
    ],
  },
  // Christmas cargo, Essentials and sweaters (2 Dec 2026). supabase/2026-12-02-christmas-tees.sql adds them live.
  {
    ...p("mj-survivor", "MJ - SVR", 350, "Christmas", ["#111111"], "/products/mj-survivor-front.jpg",
      "When I come back like Jordan wearin' the 4-5. The world belongs to risk takers, and December is comeback season. Black oversized tee with the risk-takers portrait on the front and the red lyric stack on the back. Heavyweight cotton. Part of the Christmas cargo run: the last drop leaves the dock Christmas Eve at 11:59pm.", true),
    images: ["/products/mj-survivor-back.jpg"],
    sizes: ['S', 'M', 'L', 'XL', '2XL'],
  },
  {
    ...p("air-drip-v2", "Air Drip V2", 350, "Christmas", ["#FFFFFF"], "/products/air-drip-v2-back.jpg",
      "Special delivery for the season. No Risk No Reward on the chest, and across the back a Smuggler's Paradise plane drops its bags over the islands like Christmas came early, with Only the real and 1 of 1 at the hem. White regular-fit tee. Heavyweight cotton. Part of the Christmas cargo run: the last drop leaves the dock Christmas Eve at 11:59pm.", true),
    images: ["/products/air-drip-v2-front.jpg"],
    sizes: ['S', 'M', 'L', 'XL', '2XL'],
  },
  {
    ...p("hellfire-halo", "Lil Ze", 350, "Christmas", ["#FFFFFF"], "/products/hellfire-halo-red-front.jpg",
      "Not every angel wears white. A hand-drawn gunman with a burning halo rises from the hem, the crossed-rifles Smugglers Paradise crest sits on the chest, and SMUG PARA eagles hold the fence on the back. White regular-fit tee with the print in red, blue or grey. Heavyweight cotton. Part of the Christmas cargo run: the last drop leaves the dock Christmas Eve at 11:59pm.", true),
    images: ["/products/hellfire-halo-back.jpg"],
    sizes: ['S', 'M', 'L', 'XL', '2XL'],
    variants: [
      { id: "red", style: "Regular tee", color: "White / red print", swatch: "#FFFFFF", print: "#C8203A", images: ["/products/hellfire-halo-red-front.jpg", "/products/hellfire-halo-back.jpg"] },
      { id: "blue", style: "Regular tee", color: "White / blue print", swatch: "#FFFFFF", print: "#1FA3D8", images: ["/products/hellfire-halo-blue-front.jpg", "/products/hellfire-halo-back.jpg"] },
      { id: "grey", style: "Regular tee", color: "White / grey print", swatch: "#FFFFFF", print: "#6E7E86", images: ["/products/hellfire-halo-grey-front.jpg", "/products/hellfire-halo-back.jpg"] },
    ],
  },
  {
    ...p("plata-o-plomo", "Plata o Plomo", 350, "Christmas", ["#111111"], "/products/plata-o-plomo-front.jpg",
      "Silver or lead. The eyes over the dollar up front with the Smugglers Paradise crest at the hem, and the gold piece, the roll and the skull on the back. Black regular-fit tee for the ones who end the year on their own terms. Heavyweight cotton. Part of the Christmas cargo run: the last drop leaves the dock Christmas Eve at 11:59pm.", true),
    images: ["/products/plata-o-plomo-back.jpg"],
    sizes: ['S', 'M', 'L', 'XL', '2XL'],
  },
  {
    ...p("sp-essential", "SP Essential", 350, "Essentials", ["#111111", "#FFFFFF", "#EFE6D2"], "/products/sp-essential-regular-black-back.jpg",
      "The everyday one. The SP palm monogram on the chest, and SMUGGLERS PARADISE with Faith Rewards The Brave across the back. Pick regular or oversized, in black, white or cream. An easy gift that goes with everything this Christmas. Heavyweight cotton.", false),
    images: ["/products/sp-essential-regular-black-front.jpg"],
    sizes: ['S', 'M', 'L', 'XL', '2XL'],
    variants: [
      { id: "regular-black", style: "Regular tee", color: "Black / white print", swatch: "#111111", print: "#F4F4F4", images: ["/products/sp-essential-regular-black-back.jpg", "/products/sp-essential-regular-black-front.jpg"] },
      { id: "regular-white", style: "Regular tee", color: "White / black print", swatch: "#FFFFFF", print: "#111111", images: ["/products/sp-essential-regular-white-back.jpg", "/products/sp-essential-regular-white-front.jpg"] },
      { id: "regular-cream", style: "Regular tee", color: "Cream / black print", swatch: "#EFE6D2", print: "#111111", images: ["/products/sp-essential-regular-cream-back.jpg", "/products/sp-essential-regular-cream-front.jpg"] },
      { id: "oversized-black", style: "Oversized tee", color: "Black / white print", swatch: "#111111", print: "#F4F4F4", images: ["/products/sp-essential-oversized-black-back.jpg", "/products/sp-essential-oversized-black-front.jpg"] },
      { id: "oversized-white", style: "Oversized tee", color: "White / black print", swatch: "#FFFFFF", print: "#111111", images: ["/products/sp-essential-oversized-white-back.jpg", "/products/sp-essential-oversized-white-front.jpg"] },
      { id: "oversized-cream", style: "Oversized tee", color: "Cream / black print", swatch: "#EFE6D2", print: "#111111", images: ["/products/sp-essential-oversized-cream-back.jpg", "/products/sp-essential-oversized-cream-front.jpg"] },
    ],
  },
  {
    ...p("smugglers-essential", "Smugglers Essential", 350, "Essentials", ["#111111", "#FFFFFF", "#EFE6D2", "#1F2A44"], "/products/smugglers-essential-regular-black-front.jpg",
      "SMUGGLERS arched across the chest, the crossed-rifles crest on the upper back. Pick regular or oversized: black with gold, white or cream with slate, or navy with white. A staple for the holidays and every day after. Heavyweight cotton.", false),
    images: ["/products/smugglers-essential-regular-black-back.jpg"],
    sizes: ['S', 'M', 'L', 'XL', '2XL'],
    variants: [
      { id: "regular-black", style: "Regular tee", color: "Black / gold print", swatch: "#111111", print: "#F2B91A", images: ["/products/smugglers-essential-regular-black-front.jpg", "/products/smugglers-essential-regular-black-back.jpg"] },
      { id: "regular-white", style: "Regular tee", color: "White / slate print", swatch: "#FFFFFF", print: "#5A6372", images: ["/products/smugglers-essential-regular-white-front.jpg", "/products/smugglers-essential-regular-white-back.jpg"] },
      { id: "regular-cream", style: "Regular tee", color: "Cream / slate print", swatch: "#EFE6D2", print: "#5A6372", images: ["/products/smugglers-essential-regular-cream-front.jpg", "/products/smugglers-essential-regular-cream-back.jpg"] },
      { id: "regular-navy", style: "Regular tee", color: "Navy / white print", swatch: "#1F2A44", print: "#F4F4F4", images: ["/products/smugglers-essential-regular-navy-front.jpg", "/products/smugglers-essential-regular-navy-back.jpg"] },
      { id: "oversized-black", style: "Oversized tee", color: "Black / gold print", swatch: "#111111", print: "#F2B91A", images: ["/products/smugglers-essential-oversized-black-front.jpg", "/products/smugglers-essential-oversized-black-back.jpg"] },
      { id: "oversized-white", style: "Oversized tee", color: "White / slate print", swatch: "#FFFFFF", print: "#5A6372", images: ["/products/smugglers-essential-oversized-white-front.jpg", "/products/smugglers-essential-oversized-white-back.jpg"] },
      { id: "oversized-cream", style: "Oversized tee", color: "Cream / slate print", swatch: "#EFE6D2", print: "#5A6372", images: ["/products/smugglers-essential-oversized-cream-front.jpg", "/products/smugglers-essential-oversized-cream-back.jpg"] },
      { id: "oversized-navy", style: "Oversized tee", color: "Navy / white print", swatch: "#1F2A44", print: "#F4F4F4", images: ["/products/smugglers-essential-oversized-navy-front.jpg", "/products/smugglers-essential-oversized-navy-back.jpg"] },
    ],
  },
  {
    ...p("board-brothers-v1", "Board Brothers V1", 350, "Christmas", ["#FFFFFF"], "/products/board-brothers-v1-front.jpg",
      "Brothers on the same boat. A sunset run across open water on the front with Smugglers Paradise in gold script, and the crew heading home under Faith Rewards The Brave on the back, with small prints on both sleeves. White oversized tee. Heavyweight cotton. Part of the Christmas cargo run: the last drop leaves the dock Christmas Eve at 11:59pm.", true),
    images: ["/products/board-brothers-v1-back.jpg"],
    sizes: ['S', 'M', 'L', 'XL', '2XL'],
  },
  {
    ...p("legends-never-die", "Legends Never Die", 450, "Christmas", ["#111111"], "/products/legends-never-die-front.jpg",
      "Legends never die, they just get the last word of the year. The portrait under gold Legends Never Die lettering on the front, SMUG PARA with the SP monogram across the back, and prints on both sleeves. Black premium oversized tee in our boxy premium cut. Part of the Christmas cargo run: the last drop leaves the dock Christmas Eve at 11:59pm.", true),
    images: ["/products/legends-never-die-back.jpg"],
    sizes: ['S', 'M', 'L', 'XL', '2XL'],
    premium: true,
  },
  {
    ...p("smugglers-crewneck", "Smugglers Crewneck", 350, "Sweaters", ["#4A4A4C"], "/products/smugglers-crewneck-front.jpg",
      "For the cool Christmas nights. Smugglers arched in outlined letters across the front and down the sleeve, Faith Rewards The Brave on the back, and the skull crest by the hem. Charcoal grey crewneck sweater. Part of the Christmas cargo run: the last drop leaves the dock Christmas Eve at 11:59pm.", true),
    images: ["/products/smugglers-crewneck-back.jpg"],
    sizes: ['S', 'M', 'L', 'XL', '2XL'],
  },
  {
    ...p("bonnie-and-clyde", "Bonnie and Clyde", 350, "Christmas", ["#111111", "#4A4A4C"], "/products/bonnie-and-clyde-black-back.jpg",
      "THE STORY\nTwo riders, one boat, and the coast guard closing in. She keeps her eyes on the water, he keeps his hands on the wheel, and the skull in the sky has watched this run a hundred times before. Some love stories get written in letters. This one got written in wake.\n\nTHE DETAILS\n\u2022 Front: No Risk No Reward in sea-glass teal, with the crossed-rifles Smugglers Paradise crest at the hem\n\u2022 Back: the full Bonnie and Clyde chase under ice-cut Smugglers lettering, with the SP monogram above it\n\u2022 Regular-fit tee in black or charcoal\n\u2022 Heavyweight cotton\n\u2022 Christmas cargo: the last drop leaves the dock Christmas Eve at 11:59pm", true),
    images: ["/products/bonnie-and-clyde-black-front.jpg"],
    sizes: ['S', 'M', 'L', 'XL', '2XL'],
    variants: [
      { id: "black", style: "Regular tee", color: "Black / teal print", swatch: "#111111", print: "#6CC5BE", images: ["/products/bonnie-and-clyde-black-back.jpg", "/products/bonnie-and-clyde-black-front.jpg"] },
      { id: "charcoal", style: "Regular tee", color: "Charcoal / teal print", swatch: "#4A4A4C", print: "#6CC5BE", images: ["/products/bonnie-and-clyde-charcoal-back.jpg", "/products/bonnie-and-clyde-charcoal-front.jpg"] },
    ],
  },
  {
    ...p("rough-seas", "Rough Seas", 350, "Christmas", ["#9EB1C6"], "/products/rough-seas-back.jpg",
      "THE STORY\nFour engines, three men and one storm. Lightning splits the sky, the sea comes over the side, and nobody lets go of the bucket. They didn't pick the weather. They picked the run. The manifest on the front tells the rest: port of origin Miami, destination Las Cuevas Bay, Trinidad. Cargo: classified.\n\nTHE DETAILS\n\u2022 Back: the storm crossing under ice-cut Smugglers lettering, with the SP monogram above it\n\u2022 Front: No Risk No Reward in storm grey, the cargo manifest and the crossed-rifles crest at the hem\n\u2022 Limited edition dip-dye: sky blue fading down into deep-water black\n\u2022 Regular-fit tee, heavyweight cotton\n\u2022 Christmas cargo: the last drop leaves the dock Christmas Eve at 11:59pm", true),
    images: ["/products/rough-seas-front.jpg"],
    sizes: ['S', 'M', 'L', 'XL', '2XL'],
  },
  {
    ...p("dead-run", "Dead Run", 350, "Christmas", ["#111111", "#FFFFFF"], "/products/dead-run-black-back.jpg",
      "THE STORY\nNot every run makes it home. Down where the light gets thin, the boat rests on the sea floor with the bales still strapped in, and the sharks are the only crew left on watch. Everybody knew the price before they left the dock. No risk, no reward.\n\nTHE DETAILS\n\u2022 Front: No Risk No Reward in deep-sea blue, with the crossed-rifles Smugglers Paradise crest at the hem\n\u2022 Back: the SP monogram at the neck over the sunken boat, the sharks and ice-cut Smugglers lettering\n\u2022 Regular-fit tee in black or white\n\u2022 Heavyweight cotton\n\u2022 Christmas cargo: the last drop leaves the dock Christmas Eve at 11:59pm", true),
    images: ["/products/dead-run-black-front.jpg"],
    sizes: ['S', 'M', 'L', 'XL', '2XL'],
    variants: [
      { id: "black", style: "Regular tee", color: "Black / blue print", swatch: "#111111", print: "#4F7FC0", images: ["/products/dead-run-black-back.jpg", "/products/dead-run-black-front.jpg"] },
      { id: "white", style: "Regular tee", color: "White / blue print", swatch: "#FFFFFF", print: "#4F7FC0", images: ["/products/dead-run-white-back.jpg", "/products/dead-run-white-front.jpg"] },
    ],
  },
  // Character Tees (sold on /character only; supabase/2026-11-21-character-tees.sql adds them live).
  ...([
    ['character-solo', 'Character Tee', 350, '/products/character-solo.jpg'],
    ['character-solo-hoodie', 'Character Hoodie', 450, '/products/character-solo.jpg'],
    ['character-duo', 'Duo Character Tee', 325, '/products/character-solo.jpg'],
    ['character-duo-hoodie', 'Duo Character Hoodie', 425, '/products/character-solo.jpg'],
    ['character-team', 'Team Character Tee', 300, '/products/character-team.jpg'],
    ['character-team-hoodie', 'Team Character Hoodie', 400, '/products/character-team.jpg'],
    ['character-team-6', 'Team Character Tee (6+)', 280, '/products/character-team.jpg'],
  ] as const).map(([slug, name, price, image]) => ({
    ...p(slug, name, price, 'Character', slug.endsWith('hoodie') ? ['#111111'] : ['#111111', '#FFFFFF'], image, 'Grand Theft inspired art, Smuggler World version.'),
    sizes: ['S', 'M', 'L', 'XL', '2XL', '3XL'],
  })),
]

export const defaultSettings = (): Settings => ({
  store_name: 'Smug Para',
  currency: 'TTD',
  custom_base_price: 350,
  print_included_in: 22.3,
  price_tier_in: 26.07,
  price_at_tier: 400,
  price_max_in: 41,
  price_at_max: 450,
  price_per_inch_after: 5,
  shipping_fee: 40,
  free_shipping_over: 0,
  whatsapp: '',
  announcement: 'New drop: Sovereignty. Ultra heavyweight 400gsm.',
  community_url: '',
  payment_instructions: 'Bank: (your bank)\nName: (account name)\nAccount #: (number)\nType: (type)\nBranch: (branch)',
})

const NAMES = ['Thabo M.', 'Aisha K.', 'Jordan P.', 'Lerato S.', 'Mike D.', 'Zanele N.', 'Chris O.', 'Naledi B.', 'Sam W.', 'Kea T.', 'Priya R.', 'Liam F.']

export const seedOrders = (products: Product[]): Order[] => {
  const statuses: OrderStatus[] = ['delivered', 'delivered', 'delivered', 'shipped', 'ready', 'in_production', 'confirmed', 'pending', 'pending', 'cancelled']
  const orders: Order[] = []
  products = products.filter((p) => p.category !== 'Character')
  for (let i = 0; i < 26; i++) {
    const age = Math.floor((i / 26) * 29) + Math.random()
    const created = daysAgo(29 - age)
    const prod = products[i % products.length]
    const qty = 1 + (i % 3)
    const custom = i % 4 === 0
    const unit = custom ? 350 : prod.price
    const status = age > 25 ? statuses[7 + (i % 2)] : statuses[i % statuses.length]
    const subtotal = unit * qty
    const shipping = 40
    const name = NAMES[i % NAMES.length]
    orders.push({
      id: uid(), code: orderCode(), created_at: created, customer_name: name,
      email: name.split(' ')[0].toLowerCase() + '@example.com', phone: '+1 555 01' + String(10 + i),
      fulfillment: i % 3 ? 'delivery' : 'pickup', address: i % 3 ? `${12 + i} Main Road, City` : '',
      notes: '', status, payment_status: status === 'pending' ? 'unpaid' : status === 'cancelled' ? 'refunded' : 'paid',
      payment_method: 'Bank transfer (EFT)', subtotal, shipping, total: subtotal + shipping,
      items: [{
        id: uid(), kind: custom ? 'custom' : 'catalog', product_id: custom ? null : prod.id,
        name: custom ? 'Custom Tee' : prod.name, color: custom ? '#f4f1ea' : prod.colors[0], size: ['M', 'L', 'XL'][i % 3], qty,
        unit_price: unit, image_url: custom ? '' : prod.image_url,
        design: custom ? { color: '#f4f1ea', front: [{ id: uid(), type: 'text', x: 0, y: 0, rotation: 0, text: name.split(' ')[0].toUpperCase(), font: 'Bebas Neue', fill: '#111111', size: 64, weight: 400 }], back: [] } : null,
      }],
      events: [{ id: uid(), created_at: created, status: 'pending', note: 'Order placed' }],
    })
  }
  return orders.reverse()
}

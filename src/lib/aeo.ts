// Answer-engine data: what ChatGPT, Perplexity, Google AI answers and the like read to quote the shop correctly.
// Used twice, like pageMeta.ts: the Cloudflare Worker writes it into the page before it is sent (most AI crawlers
// don't run JavaScript), and the app shows the same words on the page (search engines only trust structured data
// that people can also see). Plain data only: the Worker can't use anything from the browser.
//
// Only owner-confirmed facts go here (see CLAUDE.md "Shop facts"). Change a fact here and in src/lib/faq.ts together.

import { SITE } from './pageMeta'

/** Who writes the site's pages. Shown as the byline and in <meta name="author">. */
export const AUTHOR = { name: "Smuggler's Paradise team", url: SITE }

/** The Article headline for pages whose tab title is too short to quote. */
const HEADLINES: Record<string, string> = { '/faq': 'Smug Para FAQ: drops, custom tee prices, payment and delivery' }

/** When a page was first published and last changed (YYYY-MM-DD). Bump `modified` when a page's words change. */
export const PAGE_DATES: Record<string, { published: string; modified: string }> = {
  '/faq': { published: '2026-11-12', modified: '2026-12-20' },
  '/terms': { published: '2026-11-13', modified: '2026-11-13' },
  '/privacy': { published: '2026-11-13', modified: '2026-11-13' },
  '/returns': { published: '2026-11-13', modified: '2026-11-13' },
}

/** "2026-12-20" -> "20 December 2026" */
export const longDate = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

/** One self-contained line an AI answer can quote as is. */
export const QUOTABLE =
  "Smug Para (Smuggler's Paradise) is a streetwear brand from Trinidad and Tobago that makes heavyweight tees in limited drops and prints customers' own designs to order, from TTD 350."

/** The answer-first summary at the top of the FAQ. Each line stands on its own. */
export const TLDR = [
  "Smug Para is the short name of Smuggler's Paradise, a streetwear brand from Trinidad and Tobago. Its tagline is Faith Rewards The Brave.",
  'It sells heavyweight tees in limited drops and prints custom designs made in its online design studio.',
  'Custom tees cost TTD 350 for one full print up to 15in long, TTD 400 for about 21in of print, and TTD 450 for a full front and full back (30in).',
  'Every order needs a deposit or full payment by bank transfer. Orders are ready 2 to 5 work days after payment.',
  'Delivery anywhere in Trinidad and Tobago is TTD 40, free on orders over TTD 750, or collect your order for free.',
]

/** Short questions and answers, shown under the summary and sent as FAQPage data. Plain text, no links. */
export const KEY_QA: { q: string; a: string }[] = [
  { q: 'What is Smug Para?', a: QUOTABLE },
  { q: 'How much does a custom tee cost at Smug Para?', a: 'TTD 350 for one full print up to 15in long, TTD 400 at 21in of print (a full front and a medium back), and TTD 450 at 30in (a full front and a full back). Prices run in a straight line between those points, then add TTD 5 per extra inch, rounded to the nearest 5.' },
  { q: 'How do I pay for a Smug Para order?', a: 'Every order needs a deposit or full payment by bank transfer, using your order code as the reference. There is no cash on collection.' },
  { q: 'How long does a Smug Para order take?', a: 'Orders are ready 2 to 5 work days after your payment arrives. You can follow each step on smugpara.com/track.' },
  { q: 'Does Smug Para deliver?', a: 'Yes. Delivery anywhere in Trinidad and Tobago costs TTD 40, free on orders over TTD 750, or you can collect your order.' },
  { q: 'How do I contact Smug Para?', a: 'Message Smug Para on WhatsApp at wa.me/message/AOEKBZDXW2VOE1 or call 1-868-338-1386.' },
]

/** The brand as an Organization, for every page. */
export const ORGANIZATION = {
  '@type': ['Organization', 'ClothingStore'],
  '@id': `${SITE}/#org`,
  name: 'Smug Para',
  alternateName: "Smuggler's Paradise",
  url: `${SITE}/`,
  logo: `${SITE}/brand/icon-512.png`,
  image: `${SITE}/brand/og-image.png`,
  description: 'Heavyweight streetwear tees and custom printed designs from Trinidad and Tobago.',
  slogan: 'Faith Rewards The Brave',
  email: 'smugglersparadisehq@gmail.com',
  telephone: '+1-868-338-1386',
  currenciesAccepted: 'TTD',
  areaServed: 'Trinidad and Tobago',
  address: { '@type': 'PostalAddress', addressCountry: 'TT' },
  contactPoint: { '@type': 'ContactPoint', telephone: '+1-868-338-1386', contactType: 'customer service', url: 'https://wa.me/message/AOEKBZDXW2VOE1', areaServed: 'TT' },
  sameAs: ['https://www.instagram.com/smugglerparadise/', 'https://www.tiktok.com/@smugglerparadise'],
}

const WEBSITE = { '@type': 'WebSite', '@id': `${SITE}/#site`, name: 'Smug Para', url: `${SITE}/`, publisher: { '@id': `${SITE}/#org` } }

export const faqPageLd = (qa: { q: string; a: string }[]) => ({
  '@type': 'FAQPage',
  '@id': `${SITE}/faq#faq`,
  mainEntity: qa.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
})

/** All structured data for a page: the Organization and site everywhere, plus an Article (and FAQ) where it fits. */
export function pageLd(path: string, title: string, description: string) {
  const graph: object[] = [ORGANIZATION, WEBSITE]
  const dates = PAGE_DATES[path]
  if (dates) {
    graph.push({
      '@type': 'Article',
      '@id': `${SITE}${path}#article`,
      headline: HEADLINES[path] ?? `Smug Para ${title.replace(/ \| Smug Para$/, '').toLowerCase()}`,
      description,
      url: `${SITE}${path}`,
      mainEntityOfPage: `${SITE}${path}`,
      datePublished: dates.published,
      dateModified: dates.modified,
      inLanguage: 'en',
      author: { '@type': 'Organization', name: AUTHOR.name, url: AUTHOR.url },
      publisher: { '@id': `${SITE}/#org` },
      image: `${SITE}/brand/og-image.png`,
    })
  }
  if (path === '/faq') graph.push(faqPageLd(KEY_QA))
  return { '@context': 'https://schema.org', '@graph': graph }
}

/** JSON for inside a <script> tag. */
export const ldJson = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c')

-- =====================================================================
-- Smug Para: Christmas tees, Essentials, a crewneck + new Sovereignty (Female) photos (2 Dec 2026)
-- Also: SP Essential front logo redrawn and Hellfire Halo shadow removed (photos only, ship with the website update).
-- Paste ALL of this into Supabase > SQL Editor > New query > Run. Safe to re-run.
-- The photos ship with the website update, so run this once that is live.
--
-- What it does:
--   1. Sovereignty (Female) shows the new front and back photos.
--   2. Adds 12 products, sizes S to 2XL:
--        Christmas (TTD 350): MJ-Survivor, Air Drip V2, Hellfire Halo (red, blue or grey print),
--                             Plata o Plomo, Board Brothers V1, Bonnie and Clyde (black or charcoal),
--                             Rough Seas (limited dip-dye), Dead Run (black or white)
--        Christmas (TTD 450, premium): Legends Never Die
--        Essentials (TTD 350): SP Essential, Smugglers Essential (regular or oversized, several colours)
--        Sweaters (TTD 450): Smugglers Crewneck
--   Running it again resets these products to the text, price and photos below.
--   Change prices or text any time in Admin > Products.
-- The Results panel should end with 13 rows.
-- =====================================================================

alter table public.products add column if not exists images text[] not null default '{}';
alter table public.products add column if not exists premium boolean not null default false;
alter table public.products add column if not exists variants jsonb;

update public.products
set image_url = '/products/sovereignty-fm-v2-front.jpg',
    images    = '{/products/sovereignty-fm-v2-back.jpg}'
where slug = 'sovereignty-fm';

insert into public.products (slug, name, description, price, category, colors, sizes, image_url, images, featured, active, premium, variants)
values
  ('mj-survivor', 'MJ - SVR',
   'When I come back like Jordan wearin'' the 4-5. The world belongs to risk takers, and December is comeback season. Black oversized tee with the risk-takers portrait on the front and the red lyric stack on the back. Heavyweight cotton. Part of the Christmas cargo run: the last drop leaves the dock Christmas Eve at 11:59pm.',
   350, 'Christmas', '{#111111}', '{S,M,L,XL,2XL}',
   '/products/mj-survivor-front.jpg', '{/products/mj-survivor-back.jpg}', true, true, false, null),
  ('air-drip-v2', 'Air Drip V2',
   'Special delivery for the season. No Risk No Reward on the chest, and across the back a Smuggler''s Paradise plane drops its bags over the islands like Christmas came early, with Only the real and 1 of 1 at the hem. White regular-fit tee. Heavyweight cotton. Part of the Christmas cargo run: the last drop leaves the dock Christmas Eve at 11:59pm.',
   350, 'Christmas', '{#FFFFFF}', '{S,M,L,XL,2XL}',
   '/products/air-drip-v2-back.jpg', '{/products/air-drip-v2-front.jpg}', true, true, false, null),
  ('hellfire-halo', 'Lil Ze',
   'Not every angel wears white. A hand-drawn gunman with a burning halo rises from the hem, the crossed-rifles Smugglers Paradise crest sits on the chest, and SMUG PARA eagles hold the fence on the back. White regular-fit tee with the print in red, blue or grey. Heavyweight cotton. Part of the Christmas cargo run: the last drop leaves the dock Christmas Eve at 11:59pm.',
   350, 'Christmas', '{#FFFFFF}', '{S,M,L,XL,2XL}',
   '/products/hellfire-halo-red-front.jpg', '{/products/hellfire-halo-back.jpg}', true, true, false, '[
  {
    "id": "red",
    "style": "Regular tee",
    "color": "White / red print",
    "swatch": "#FFFFFF",
    "print": "#C8203A",
    "images": [
      "/products/hellfire-halo-red-front.jpg",
      "/products/hellfire-halo-back.jpg"
    ]
  },
  {
    "id": "blue",
    "style": "Regular tee",
    "color": "White / blue print",
    "swatch": "#FFFFFF",
    "print": "#1FA3D8",
    "images": [
      "/products/hellfire-halo-blue-front.jpg",
      "/products/hellfire-halo-back.jpg"
    ]
  },
  {
    "id": "grey",
    "style": "Regular tee",
    "color": "White / grey print",
    "swatch": "#FFFFFF",
    "print": "#6E7E86",
    "images": [
      "/products/hellfire-halo-grey-front.jpg",
      "/products/hellfire-halo-back.jpg"
    ]
  }
]'::jsonb),
  ('plata-o-plomo', 'Plata o Plomo',
   'Silver or lead. The eyes over the dollar up front with the Smugglers Paradise crest at the hem, and the gold piece, the roll and the skull on the back. Black regular-fit tee for the ones who end the year on their own terms. Heavyweight cotton. Part of the Christmas cargo run: the last drop leaves the dock Christmas Eve at 11:59pm.',
   350, 'Christmas', '{#111111}', '{S,M,L,XL,2XL}',
   '/products/plata-o-plomo-front.jpg', '{/products/plata-o-plomo-back.jpg}', true, true, false, null),
  ('sp-essential', 'SP Essential',
   'The everyday one. The SP palm monogram on the chest, and SMUGGLERS PARADISE with Faith Rewards The Brave across the back. Pick regular or oversized, in black, white or cream. An easy gift that goes with everything this Christmas. Heavyweight cotton.',
   350, 'Essentials', '{#111111,#FFFFFF,#EFE6D2}', '{S,M,L,XL,2XL}',
   '/products/sp-essential-regular-black-back.jpg', '{/products/sp-essential-regular-black-front.jpg}', false, true, false, '[
  {
    "id": "regular-black",
    "style": "Regular tee",
    "color": "Black / white print",
    "swatch": "#111111",
    "print": "#F4F4F4",
    "images": [
      "/products/sp-essential-regular-black-back.jpg",
      "/products/sp-essential-regular-black-front.jpg"
    ]
  },
  {
    "id": "regular-white",
    "style": "Regular tee",
    "color": "White / black print",
    "swatch": "#FFFFFF",
    "print": "#111111",
    "images": [
      "/products/sp-essential-regular-white-back.jpg",
      "/products/sp-essential-regular-white-front.jpg"
    ]
  },
  {
    "id": "regular-cream",
    "style": "Regular tee",
    "color": "Cream / black print",
    "swatch": "#EFE6D2",
    "print": "#111111",
    "images": [
      "/products/sp-essential-regular-cream-back.jpg",
      "/products/sp-essential-regular-cream-front.jpg"
    ]
  },
  {
    "id": "oversized-black",
    "style": "Oversized tee",
    "color": "Black / white print",
    "swatch": "#111111",
    "print": "#F4F4F4",
    "images": [
      "/products/sp-essential-oversized-black-back.jpg",
      "/products/sp-essential-oversized-black-front.jpg"
    ]
  },
  {
    "id": "oversized-white",
    "style": "Oversized tee",
    "color": "White / black print",
    "swatch": "#FFFFFF",
    "print": "#111111",
    "images": [
      "/products/sp-essential-oversized-white-back.jpg",
      "/products/sp-essential-oversized-white-front.jpg"
    ]
  },
  {
    "id": "oversized-cream",
    "style": "Oversized tee",
    "color": "Cream / black print",
    "swatch": "#EFE6D2",
    "print": "#111111",
    "images": [
      "/products/sp-essential-oversized-cream-back.jpg",
      "/products/sp-essential-oversized-cream-front.jpg"
    ]
  }
]'::jsonb),
  ('smugglers-essential', 'Smugglers Essential',
   'SMUGGLERS arched across the chest, the crossed-rifles crest on the upper back. Pick regular or oversized: black with gold, white or cream with slate, or navy with white. A staple for the holidays and every day after. Heavyweight cotton.',
   350, 'Essentials', '{#111111,#FFFFFF,#EFE6D2,#1F2A44}', '{S,M,L,XL,2XL}',
   '/products/smugglers-essential-regular-black-front.jpg', '{/products/smugglers-essential-regular-black-back.jpg}', false, true, false, '[
  {
    "id": "regular-black",
    "style": "Regular tee",
    "color": "Black / gold print",
    "swatch": "#111111",
    "print": "#F2B91A",
    "images": [
      "/products/smugglers-essential-regular-black-front.jpg",
      "/products/smugglers-essential-regular-black-back.jpg"
    ]
  },
  {
    "id": "regular-white",
    "style": "Regular tee",
    "color": "White / slate print",
    "swatch": "#FFFFFF",
    "print": "#5A6372",
    "images": [
      "/products/smugglers-essential-regular-white-front.jpg",
      "/products/smugglers-essential-regular-white-back.jpg"
    ]
  },
  {
    "id": "regular-cream",
    "style": "Regular tee",
    "color": "Cream / slate print",
    "swatch": "#EFE6D2",
    "print": "#5A6372",
    "images": [
      "/products/smugglers-essential-regular-cream-front.jpg",
      "/products/smugglers-essential-regular-cream-back.jpg"
    ]
  },
  {
    "id": "regular-navy",
    "style": "Regular tee",
    "color": "Navy / white print",
    "swatch": "#1F2A44",
    "print": "#F4F4F4",
    "images": [
      "/products/smugglers-essential-regular-navy-front.jpg",
      "/products/smugglers-essential-regular-navy-back.jpg"
    ]
  },
  {
    "id": "oversized-black",
    "style": "Oversized tee",
    "color": "Black / gold print",
    "swatch": "#111111",
    "print": "#F2B91A",
    "images": [
      "/products/smugglers-essential-oversized-black-front.jpg",
      "/products/smugglers-essential-oversized-black-back.jpg"
    ]
  },
  {
    "id": "oversized-white",
    "style": "Oversized tee",
    "color": "White / slate print",
    "swatch": "#FFFFFF",
    "print": "#5A6372",
    "images": [
      "/products/smugglers-essential-oversized-white-front.jpg",
      "/products/smugglers-essential-oversized-white-back.jpg"
    ]
  },
  {
    "id": "oversized-cream",
    "style": "Oversized tee",
    "color": "Cream / slate print",
    "swatch": "#EFE6D2",
    "print": "#5A6372",
    "images": [
      "/products/smugglers-essential-oversized-cream-front.jpg",
      "/products/smugglers-essential-oversized-cream-back.jpg"
    ]
  },
  {
    "id": "oversized-navy",
    "style": "Oversized tee",
    "color": "Navy / white print",
    "swatch": "#1F2A44",
    "print": "#F4F4F4",
    "images": [
      "/products/smugglers-essential-oversized-navy-front.jpg",
      "/products/smugglers-essential-oversized-navy-back.jpg"
    ]
  }
]'::jsonb),
  ('board-brothers-v1', 'Board Brothers V1',
   'Brothers on the same boat. A sunset run across open water on the front with Smugglers Paradise in gold script, and the crew heading home under Faith Rewards The Brave on the back, with small prints on both sleeves. White oversized tee. Heavyweight cotton. Part of the Christmas cargo run: the last drop leaves the dock Christmas Eve at 11:59pm.',
   350, 'Christmas', '{#FFFFFF}', '{S,M,L,XL,2XL}',
   '/products/board-brothers-v1-front.jpg', '{/products/board-brothers-v1-back.jpg}', true, true, false, null),
  ('legends-never-die', 'Legends Never Die',
   'Legends never die, they just get the last word of the year. The portrait under gold Legends Never Die lettering on the front, SMUG PARA with the SP monogram across the back, and prints on both sleeves. Black premium oversized tee in our boxy premium cut. Part of the Christmas cargo run: the last drop leaves the dock Christmas Eve at 11:59pm.',
   450, 'Christmas', '{#111111}', '{S,M,L,XL,2XL}',
   '/products/legends-never-die-front.jpg', '{/products/legends-never-die-back.jpg}', true, true, true, null),
  ('smugglers-crewneck', 'Smugglers Crewneck',
   'For the cool Christmas nights. Smugglers arched in outlined letters across the front and down the sleeve, Faith Rewards The Brave on the back, and the skull crest by the hem. Charcoal grey crewneck sweater. Part of the Christmas cargo run: the last drop leaves the dock Christmas Eve at 11:59pm.',
   350, 'Sweaters', '{#4A4A4C}', '{S,M,L,XL,2XL}',
   '/products/smugglers-crewneck-front.jpg', '{/products/smugglers-crewneck-back.jpg}', true, true, false, null),
  ('bonnie-and-clyde', 'Bonnie and Clyde',
   'THE STORY
Two riders, one boat, and the coast guard closing in. She keeps her eyes on the water, he keeps his hands on the wheel, and the skull in the sky has watched this run a hundred times before. Some love stories get written in letters. This one got written in wake.

THE DETAILS
• Front: No Risk No Reward in sea-glass teal, with the crossed-rifles Smugglers Paradise crest at the hem
• Back: the full Bonnie and Clyde chase under ice-cut Smugglers lettering, with the SP monogram above it
• Regular-fit tee in black or charcoal
• Heavyweight cotton
• Christmas cargo: the last drop leaves the dock Christmas Eve at 11:59pm',
   350, 'Christmas', '{#111111,#4A4A4C}', '{S,M,L,XL,2XL}',
   '/products/bonnie-and-clyde-black-back.jpg', '{/products/bonnie-and-clyde-black-front.jpg}', true, true, false, '[
  {
    "id": "black",
    "style": "Regular tee",
    "color": "Black / teal print",
    "swatch": "#111111",
    "print": "#6CC5BE",
    "images": [
      "/products/bonnie-and-clyde-black-back.jpg",
      "/products/bonnie-and-clyde-black-front.jpg"
    ]
  },
  {
    "id": "charcoal",
    "style": "Regular tee",
    "color": "Charcoal / teal print",
    "swatch": "#4A4A4C",
    "print": "#6CC5BE",
    "images": [
      "/products/bonnie-and-clyde-charcoal-back.jpg",
      "/products/bonnie-and-clyde-charcoal-front.jpg"
    ]
  }
]'::jsonb),
  ('rough-seas', 'Rough Seas',
   'THE STORY
Four engines, three men and one storm. Lightning splits the sky, the sea comes over the side, and nobody lets go of the bucket. They didn''t pick the weather. They picked the run. The manifest on the front tells the rest: port of origin Miami, destination Las Cuevas Bay, Trinidad. Cargo: classified.

THE DETAILS
• Back: the storm crossing under ice-cut Smugglers lettering, with the SP monogram above it
• Front: No Risk No Reward in storm grey, the cargo manifest and the crossed-rifles crest at the hem
• Limited edition dip-dye: sky blue fading down into deep-water black
• Regular-fit tee, heavyweight cotton
• Christmas cargo: the last drop leaves the dock Christmas Eve at 11:59pm',
   350, 'Christmas', '{#9EB1C6}', '{S,M,L,XL,2XL}',
   '/products/rough-seas-back.jpg', '{/products/rough-seas-front.jpg}', true, true, false, null),
  ('dead-run', 'Dead Run',
   'THE STORY
Not every run makes it home. Down where the light gets thin, the boat rests on the sea floor with the bales still strapped in, and the sharks are the only crew left on watch. Everybody knew the price before they left the dock. No risk, no reward.

THE DETAILS
• Front: No Risk No Reward in deep-sea blue, with the crossed-rifles Smugglers Paradise crest at the hem
• Back: the SP monogram at the neck over the sunken boat, the sharks and ice-cut Smugglers lettering
• Regular-fit tee in black or white
• Heavyweight cotton
• Christmas cargo: the last drop leaves the dock Christmas Eve at 11:59pm',
   350, 'Christmas', '{#111111,#FFFFFF}', '{S,M,L,XL,2XL}',
   '/products/dead-run-black-back.jpg', '{/products/dead-run-black-front.jpg}', true, true, false, '[
  {
    "id": "black",
    "style": "Regular tee",
    "color": "Black / blue print",
    "swatch": "#111111",
    "print": "#4F7FC0",
    "images": [
      "/products/dead-run-black-back.jpg",
      "/products/dead-run-black-front.jpg"
    ]
  },
  {
    "id": "white",
    "style": "Regular tee",
    "color": "White / blue print",
    "swatch": "#FFFFFF",
    "print": "#4F7FC0",
    "images": [
      "/products/dead-run-white-back.jpg",
      "/products/dead-run-white-front.jpg"
    ]
  }
]'::jsonb)
on conflict (slug) do update set
  name = excluded.name, description = excluded.description, price = excluded.price, category = excluded.category,
  colors = excluded.colors, sizes = excluded.sizes, image_url = excluded.image_url, images = excluded.images,
  featured = excluded.featured, active = true, premium = excluded.premium, variants = excluded.variants;

-- Shows the result.
select name, price, category, premium, coalesce(jsonb_array_length(variants), 1) as looks, image_url
from public.products
where slug in ('sovereignty-fm', 'mj-survivor', 'air-drip-v2', 'hellfire-halo', 'plata-o-plomo', 'sp-essential', 'smugglers-essential', 'board-brothers-v1', 'legends-never-die', 'smugglers-crewneck', 'bonnie-and-clyde', 'rough-seas', 'dead-run')
order by category, name;

-- =====================================================================
-- Smug Para: product edits (2 Dec 2026, afternoon)
-- Paste ALL of this into Supabase > SQL Editor > New query > Run. Safe to re-run.
-- Run it after the website update with the new photos is live.
--
-- What it does:
--   1. Renames MJ-Survivor to MJ - SVR and Hellfire Halo to Lil Ze (their links stay the same).
--   2. Smugglers Crewneck price becomes TTD 350.
--   3. Dead Run, Air Drip V2, SP Essential and Bonnie and Clyde show the back photo first.
--   4. Air Drip V2 description no longer mentions sleeve prints.
--   5. Rough Seas: the storm print now sits on the back under the SP logo, and the back shows first.
--   6. Bonnie and Clyde description mentions the SP logo above the back print.
-- The Results panel should end with 8 rows.
-- =====================================================================

update public.products set name = 'MJ - SVR' where slug = 'mj-survivor';
update public.products set name = 'Lil Ze' where slug = 'hellfire-halo';
update public.products set price = 350 where slug = 'smugglers-crewneck';

update public.products
set image_url = '/products/dead-run-black-back.jpg',
    images = '{/products/dead-run-black-front.jpg}',
    variants = '[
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
]'::jsonb
where slug = 'dead-run';

update public.products
set image_url = '/products/air-drip-v2-back.jpg',
    images = '{/products/air-drip-v2-front.jpg}',
    variants = variants,
    description = 'Special delivery for the season. No Risk No Reward on the chest, and across the back a Smuggler''s Paradise plane drops its bags over the islands like Christmas came early, with Only the real and 1 of 1 at the hem. White regular-fit tee. Heavyweight cotton. Part of the Christmas cargo run: the last drop leaves the dock Christmas Eve at 11:59pm.'
where slug = 'air-drip-v2';

update public.products
set image_url = '/products/sp-essential-regular-black-back.jpg',
    images = '{/products/sp-essential-regular-black-front.jpg}',
    variants = '[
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
]'::jsonb
where slug = 'sp-essential';

update public.products
set image_url = '/products/bonnie-and-clyde-black-back.jpg',
    images = '{/products/bonnie-and-clyde-black-front.jpg}',
    variants = '[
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
]'::jsonb
where slug = 'bonnie-and-clyde';

-- Shows the result.
update public.products
set image_url = '/products/rough-seas-back.jpg',
    images = '{/products/rough-seas-front.jpg}',
    description = 'THE STORY
Four engines, three men and one storm. Lightning splits the sky, the sea comes over the side, and nobody lets go of the bucket. They didn''t pick the weather. They picked the run. The manifest on the front tells the rest: port of origin Miami, destination Las Cuevas Bay, Trinidad. Cargo: classified.

THE DETAILS
• Back: the storm crossing under ice-cut Smugglers lettering, with the SP monogram above it
• Front: No Risk No Reward in storm grey, the cargo manifest and the crossed-rifles crest at the hem
• Limited edition dip-dye: sky blue fading down into deep-water black
• Regular-fit tee, heavyweight cotton
• Christmas cargo: the last drop leaves the dock Christmas Eve at 11:59pm'
where slug = 'rough-seas';

update public.products set description = 'THE STORY
Two riders, one boat, and the coast guard closing in. She keeps her eyes on the water, he keeps his hands on the wheel, and the skull in the sky has watched this run a hundred times before. Some love stories get written in letters. This one got written in wake.

THE DETAILS
• Front: No Risk No Reward in sea-glass teal, with the crossed-rifles Smugglers Paradise crest at the hem
• Back: the full Bonnie and Clyde chase under ice-cut Smugglers lettering, with the SP monogram above it
• Regular-fit tee in black or charcoal
• Heavyweight cotton
• Christmas cargo: the last drop leaves the dock Christmas Eve at 11:59pm' where slug = 'bonnie-and-clyde';

select name, price, image_url from public.products
where slug in ('mj-survivor','hellfire-halo','smugglers-crewneck','dead-run','air-drip-v2','sp-essential','bonnie-and-clyde','rough-seas')
order by name;

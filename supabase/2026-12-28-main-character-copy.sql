-- =====================================================================
-- Smug Para: take the GTA wording off the Main Character Tee products (28 Dec 2026)
-- Paste ALL of this into Supabase > SQL Editor > New query > Run. Safe to re-run.
--
-- What it does:
-- 1. The solo tee and solo hoodie descriptions said "drawn in Grand Theft inspired art, Smuggler World version".
--    They now say "drawn into Smuggler World as an illustrated cover".
-- 2. Any other product description that still mentions "Grand Theft" gets the same fix.
-- Nothing else changes: no names, no prices, no stock, no orders.
-- =====================================================================

update public.products
   set description = 'You, drawn into Smuggler World as an illustrated cover, on a heavyweight tee.'
 where slug = 'character-solo';

update public.products
   set description = 'You, drawn into Smuggler World as an illustrated cover, on a heavyweight hoodie.'
 where slug = 'character-solo-hoodie';

update public.products
   set description = replace(replace(description,
         'drawn in Grand Theft inspired art, Smuggler World version,', 'drawn into Smuggler World as an illustrated cover,'),
         'Grand Theft inspired art, Smuggler World version', 'an illustrated cover, Smuggler World style')
 where description ilike '%grand theft%';

-- Result: every Main Character product and its description. None should mention Grand Theft any more.
select slug, name, description, (description ilike '%grand theft%') as still_says_grand_theft
  from public.products
 where category = 'Character'
 order by slug;

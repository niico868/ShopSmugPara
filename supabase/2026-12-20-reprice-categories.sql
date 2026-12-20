-- =====================================================================
-- Smug Para: new prices and shop categories (20 Dec 2026)
-- Paste ALL of this into Supabase > SQL Editor > New query > Run. Safe to re-run.
-- Run it after the website update (the pull request) is live.
--
-- What it does:
--   1. New prices (TTD):
--        Sovereignty, Sovereignty (Female), Legends Never Die ........ 400
--        SP Essential, Smugglers Essential ........................... 200
--        Dead Run, Bonnie and Clyde, Plata o Plomo ................... 295
--        MJ - SVR, 11/11 FRTB ........................................ 350
--      Lil Ze, Air Drip V2, Board Brothers V1, Rough Seas and Smugglers Crewneck keep their prices.
--   2. Four shop categories:
--        Premium:      Sovereignty, Sovereignty (Female), Legends Never Die
--        Special drop: MJ - SVR, 11/11 FRTB
--        Standard:     Lil Ze, Air Drip V2, Board Brothers V1, Dead Run, Bonnie and Clyde, Plata o Plomo, Rough Seas
--        Essentials:   SP Essential, Smugglers Essential, Smugglers Crewneck
--   Character Tees keep their own hidden category (they now live in the Archive, not the shop).
-- The Results panel lists every shop product with its new category and price.
-- =====================================================================

update public.products set price = 400, category = 'Premium'
  where slug in ('sovereignty', 'sovereignty-fm', 'legends-never-die');

update public.products set price = 350, category = 'Special drop'
  where slug in ('mj-survivor', '11-11-frtb');

update public.products set price = 295, category = 'Standard'
  where slug in ('dead-run', 'bonnie-and-clyde', 'plata-o-plomo');

update public.products set category = 'Standard'
  where slug in ('hellfire-halo', 'air-drip-v2', 'board-brothers-v1', 'rough-seas');

update public.products set price = 200, category = 'Essentials'
  where slug in ('sp-essential', 'smugglers-essential');

update public.products set category = 'Essentials'
  where slug = 'smugglers-crewneck';

select name, category, price
from public.products
where category <> 'Character'
order by array_position(array['Premium', 'Special drop', 'Standard', 'Essentials'], category), name;

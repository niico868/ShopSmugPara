-- =====================================================================
-- Smug Para: clear out expired Christmas and X-Ray copy (audit tickets 7 and 9, 27 Dec 2026)
-- Paste ALL of this into Supabase > SQL Editor > New query > Run. Safe to re-run.
--
-- What it does:
-- 1. The moving top bar stops promoting the X-Ray design (it isn't in the shop). It now says:
--    "Printed to order in Trinidad and Tobago. Delivery TTD 40, free on orders over TTD 750."
-- 2. Product descriptions lose the lines about the Christmas cargo run and Christmas Eve, so product pages and
--    WhatsApp/Instagram link previews no longer say the sale ended. The rest of each description stays word for word.
-- 3. The 11/11 FRTB description says the drop is closed, instead of "on sale until Wednesday 11:59pm".
-- Nothing else changes: no prices, no stock, no orders.
-- =====================================================================

update public.settings
   set announcement = 'Printed to order in Trinidad and Tobago. Delivery TTD 40, free on orders over TTD 750.';

update public.products
   set description = replace(description, ' Part of the Christmas cargo run: the last drop leaves the dock Christmas Eve at 11:59pm.', '')
 where description like '%Part of the Christmas cargo run%';

update public.products
   set description = replace(description, E'\n• Christmas cargo: the last drop leaves the dock Christmas Eve at 11:59pm', '')
 where description like '%• Christmas cargo:%';

update public.products
   set description = replace(description, ' An easy gift that goes with everything this Christmas.', '')
 where description like '%easy gift that goes with everything this Christmas%';

update public.products
   set description = replace(description, 'For the cool Christmas nights. ', '')
 where description like '%For the cool Christmas nights. %';

update public.products
   set description = replace(description, 'like Christmas came early', 'like a special delivery')
 where description like '%like Christmas came early%';

update public.products
   set description = replace(description, 'Limited 11/11 drop, on sale until Wednesday 11:59pm.', 'Limited 11/11 drop, now closed.')
 where slug = '11-11-frtb';

-- Result: the top bar, and any product text that still mentions Christmas or Wednesday (should be no rows).
select 'announcement' as what, announcement as text from public.settings
union all
select slug, description from public.products where description ~* '(christmas|wednesday)';

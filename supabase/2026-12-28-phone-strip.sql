-- =====================================================================
-- Smug Para: phone home photo strip, edited in SMUGPARA COMMAND > More > Website Control (28 Dec 2026)
-- Paste ALL of this into Supabase > SQL Editor > New query > Run. Safe to re-run.
--
-- What it does: adds one field, phone_strip, to the single settings row. It holds the three photos at the top of
-- the home page on phones (featured product, model photo, new product type). Nothing else changes.
-- Phones already show the strip before you run this, using the picks built into the site (Sovereignty, Sovereignty
-- (Female) until the model photos are ready, Jorts coming soon). Running this lets you change them in Website Control.
-- Who can change it: only admins (the settings table's existing "settings admin write" rule). Everyone can read it,
-- because the public home page shows it.
-- =====================================================================

alter table public.settings add column if not exists phone_strip jsonb;

-- Result: the field exists (empty means the site's own picks are used).
select id, phone_strip from public.settings;

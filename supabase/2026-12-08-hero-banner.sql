-- =====================================================================
-- Smug Para: home page hero banner, edited in SMUGPARA COMMAND > More > Website Control (8 Dec 2026)
-- Paste ALL of this into Supabase > SQL Editor > New query > Run. Safe to re-run.
--
-- What it does: adds 8 columns to the single settings row for the banner (switch, headline, supporting text,
-- button label + link, desktop photo, phone photo, text position). Nothing else changes, and the banner stays
-- OFF until you switch it on in Website Control. Photos upload to the existing "media" bucket (products folder).
-- Who can change it: only admins (the settings table's existing "settings admin write" rule). Everyone can read
-- it, like the announcement bar, because the public home page shows it.
-- =====================================================================

alter table public.settings add column if not exists hero_enabled boolean not null default false;
alter table public.settings add column if not exists hero_headline text not null default '';
alter table public.settings add column if not exists hero_sub text not null default '';
alter table public.settings add column if not exists hero_cta_label text not null default 'Shop now';
alter table public.settings add column if not exists hero_cta_link text not null default '/shop';
alter table public.settings add column if not exists hero_image text not null default '';
alter table public.settings add column if not exists hero_image_mobile text not null default '';
alter table public.settings add column if not exists hero_align text not null default 'left';

alter table public.settings drop constraint if exists settings_hero_align_check;
alter table public.settings add constraint settings_hero_align_check check (hero_align in ('left', 'center'));

-- Result: the banner columns, with the banner off.
select id, hero_enabled, hero_headline, hero_cta_label, hero_cta_link, hero_align from public.settings;

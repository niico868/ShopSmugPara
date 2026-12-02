-- =====================================================================
-- Smug Para: WhatsApp orders for Character Tees (2 Dec 2026)
-- Paste ALL of this into Supabase > SQL Editor > New query > Run. Safe to re-run.
-- Run it after the website update goes live (before is fine too).
--
-- What it does:
--   1. Adds a "whatsapp_leads" table. When a customer picks "Order on WhatsApp"
--      on the Character Tees page, their name, number and basics are saved here,
--      then they forward the same details to the brand WhatsApp.
--   2. Anyone can ADD a lead (customers are not signed in), but only admins can
--      read, update or delete them. Customers can never see other people's leads.
--   3. Turns on live alerts, so Admin pings you the moment a new lead comes in.
-- Nothing else changes: no products, prices or orders are touched.
-- The Results panel at the end shows the table is ready (0 leads on first run).
-- =====================================================================

create table if not exists public.whatsapp_leads (
  id uuid primary key default gen_random_uuid(),
  ref text not null default '',
  name text not null,
  phone text not null,
  who text not null default 'solo',          -- solo, team or squad
  people int not null default 1,
  team_name text not null default '',
  color text not null default 'Black',
  sizes text not null default '',
  scene text not null default '',
  needed_by text not null default '',
  note text not null default '',
  status text not null default 'new',        -- new, contacted, photos, ordered, closed
  admin_note text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists whatsapp_leads_created_idx on public.whatsapp_leads (created_at desc);

alter table public.whatsapp_leads enable row level security;

drop policy if exists "anyone adds a whatsapp lead" on public.whatsapp_leads;
create policy "anyone adds a whatsapp lead" on public.whatsapp_leads for insert to anon, authenticated
  with check (
    status = 'new' and admin_note = ''
    and char_length(name) between 1 and 80
    and char_length(phone) between 5 and 30
    and people between 1 and 50
    and char_length(ref) <= 12 and char_length(team_name) <= 60 and char_length(color) <= 20
    and char_length(sizes) <= 200 and char_length(scene) <= 300
    and char_length(needed_by) <= 60 and char_length(note) <= 1000
  );

drop policy if exists "admins manage whatsapp leads" on public.whatsapp_leads;
create policy "admins manage whatsapp leads" on public.whatsapp_leads for all
  using (public.is_admin()) with check (public.is_admin());

do $$ begin
  alter publication supabase_realtime add table public.whatsapp_leads;
exception when duplicate_object then null; end $$;

select count(*) as whatsapp_leads_so_far from public.whatsapp_leads;

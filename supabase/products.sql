-- RAAHE FRAGRANCES — products table, image storage and admin permissions
-- Run this entire script in the Supabase SQL editor. It is safe to run twice.
--
-- BEFORE running it, create the admin login:
--   Supabase -> Authentication -> Users -> Add user -> Create new user
--   Email: raahefragrances@gmail.com
--   Password: choose a NEW strong password (not the old one from the code)
--   Tick "Auto Confirm User"

-- 1. Who counts as a store admin (must match the Supabase user's email)
create or replace function public.is_store_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(
    lower(auth.jwt() ->> 'email') = 'raahefragrances@gmail.com',
    false
  );
$$;

-- 2. Products table
create table if not exists public.products (
  id text primary key default gen_random_uuid()::text,
  slug text not null unique check (slug ~ '^[A-Za-z0-9-]+$'),
  name text not null check (length(trim(name)) > 0),
  tagline text not null default '',
  description text not null default '',
  price integer not null check (price > 0),
  currency text not null default 'PKR',
  size text not null default '50ml EXTRAIT DE PARFUM',
  notes_top text[] not null default '{}',
  notes_heart text[] not null default '{}',
  notes_base text[] not null default '{}',
  image_front text not null,
  image_back text,
  featured boolean not null default false,
  sold_out boolean not null default false,
  created_at timestamptz not null default now()
);

-- 3. Everyone can read products; only the signed-in admin can change them
alter table public.products enable row level security;

grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;

drop policy if exists "Public can read products" on public.products;
create policy "Public can read products"
on public.products for select
to anon, authenticated
using (true);

drop policy if exists "Admin can insert products" on public.products;
create policy "Admin can insert products"
on public.products for insert
to authenticated
with check (public.is_store_admin());

drop policy if exists "Admin can update products" on public.products;
create policy "Admin can update products"
on public.products for update
to authenticated
using (public.is_store_admin())
with check (public.is_store_admin());

drop policy if exists "Admin can delete products" on public.products;
create policy "Admin can delete products"
on public.products for delete
to authenticated
using (public.is_store_admin());

-- 4. Public bucket for product photos (5 MB, images only)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images', 'product-images', true, 5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

drop policy if exists "Admin can upload product images" on storage.objects;
create policy "Admin can upload product images"
on storage.objects for insert
to authenticated
with check (bucket_id = 'product-images' and public.is_store_admin());

-- 5. The three existing fragrances. Only added while the table is empty, so
--    re-running this script never brings back a product you deleted.
insert into public.products
  (id, slug, name, tagline, description, price,
   notes_top, notes_heart, notes_base, image_front, image_back, featured)
select * from (values
  (
    '01', 'AXIS', 'AXIS', 'Crafted for presence, not attention.',
    'Created for those who value confidence and refined style, AXIS by RAAHE blends premium craftsmanship with modern elegance. A fragrance that becomes part of your identity.Find Your Axis. Wear It with Confidence.',
    2499,
    array['Bergamot', 'Grapefruit', 'Crisp Apple'],
    array['Levender', 'Clary Sage', 'Violet Leaf', 'Geranium'],
    array['Cedarwood', 'Sandalwood', 'Amberwood', 'Tonka Bean', 'Oakmoss'],
    '/images/axis.png', '/images/axis-back.png', true
  ),
  (
    '02', '7Degree', '7°', 'A Fragrance beyond words.',
    '7 degree is the perfect harmony of freshness and sophistication. A captivating blend that opens with vibrant energy, flows into a refined aromatic heart, and settles into a warm, sensual base.',
    2999,
    array['Bergamot', 'Lemon', 'Ginger', 'Apple'],
    array['Levender', 'Sage', 'Geranium', 'Violet Leaf'],
    array['Musk', 'Amberwood', 'Sandalwood', 'Vanilla', 'Patchouli'],
    '/images/7degree.png', '/images/7degree-back.png', true
  ),
  (
    '03', 'ENDLESS', 'ENDLESS', 'Softness with Presence',
    'Endless is a gracefull blend of speed floral and warm gourmand notes. A fragrance that lingers like a memory, soft yet unforgettable.',
    2999,
    array['Peer', 'Bergamot', 'Orange Blossom', 'Raspberry'],
    array['Tuberose', 'Jasmine', 'Rose', 'Gardenia'],
    array['Vanilla', 'Tonka Bean', 'Amber', 'Musk', 'Sandalwood'],
    '/images/endless.png', '/images/endless-back.png', true
  )
) as seed
where not exists (select 1 from public.products);

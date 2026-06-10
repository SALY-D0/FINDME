-- FindMe - Generador de Banners IA
-- Ejecutar en Supabase SQL Editor antes de usar el flujo n8n en produccion.

alter table public.banners_ia
  add column if not exists imagen_url text,
  add column if not exists prompt_usado text,
  add column if not exists proveedor text,
  add column if not exists generado_en timestamptz,
  add column if not exists error text,
  add column if not exists metadata jsonb default '{}'::jsonb;

create index if not exists banners_ia_user_created_idx
  on public.banners_ia (user_id, creado_en desc);

create index if not exists banners_ia_negocio_created_idx
  on public.banners_ia (negocio_id, creado_en desc);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'banners-ia',
  'banners-ia',
  true,
  10485760,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'Public read banners IA'
  ) then
    create policy "Public read banners IA"
      on storage.objects
      for select
      using (bucket_id = 'banners-ia');
  end if;
end $$;

do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'Authenticated upload banners IA'
  ) then
    create policy "Authenticated upload banners IA"
      on storage.objects
      for insert
      to authenticated
      with check (bucket_id = 'banners-ia');
  end if;
end $$;

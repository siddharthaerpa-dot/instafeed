-- InstaFeed Supabase Schema, RPC & Storage Setup
-- Run this in your Supabase Dashboard -> SQL Editor

-- 1. Tables
create table if not exists public.people (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  handle text not null,
  avatar_url text not null,
  bio text,
  created_at timestamptz not null default now()
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.people(id) on delete cascade,
  media_type text not null check (media_type in ('photo', 'video')),
  media_url text not null,
  storage_path text,
  rating text not null default 'normal' check (rating in ('normal', '18+')),
  caption text not null default '',
  likes integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  nickname text not null,
  message text not null,
  created_at timestamptz not null default now()
);

create index if not exists posts_created_at_idx on public.posts (created_at desc);
create index if not exists posts_person_id_idx on public.posts (person_id);
create index if not exists comments_post_id_idx on public.comments (post_id, created_at asc);

-- 2. RPC for atomic like increments
create or replace function public.increment_post_likes(target_post_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  new_likes integer;
begin
  update public.posts
  set likes = likes + 1
  where id = target_post_id
  returning likes into new_likes;

  return new_likes;
end;
$$;

grant execute on function public.increment_post_likes(uuid) to anon, authenticated;

-- 3. Grants & Row Level Security (RLS)
grant usage on schema public to anon, authenticated;
grant select on table public.people, public.posts, public.comments to anon, authenticated;
grant insert on table public.comments to anon, authenticated;
grant insert, update, delete on table public.people, public.posts to authenticated;
grant delete on table public.comments to authenticated;

alter table public.people enable row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;

-- Public read access
drop policy if exists "Public read people" on public.people;
create policy "Public read people"
  on public.people for select
  to anon, authenticated
  using (true);

drop policy if exists "Public read posts" on public.posts;
create policy "Public read posts"
  on public.posts for select
  to anon, authenticated
  using (true);

drop policy if exists "Public read comments" on public.comments;
create policy "Public read comments"
  on public.comments for select
  to anon, authenticated
  using (true);

-- Public comment creation
drop policy if exists "Public insert comments" on public.comments;
create policy "Public insert comments"
  on public.comments for insert
  to anon, authenticated
  with check (char_length(trim(nickname)) > 0 and char_length(trim(message)) > 0);

-- Authenticated Admin full write access
drop policy if exists "Admin manage people" on public.people;
create policy "Admin manage people"
  on public.people for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Admin manage posts" on public.posts;
create policy "Admin manage posts"
  on public.posts for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Admin delete comments" on public.comments;
create policy "Admin delete comments"
  on public.comments for delete
  to authenticated
  using (true);

-- 4. Public 'media' Storage Bucket & Policies
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do update set public = true;

drop policy if exists "Public read media bucket" on storage.objects;
create policy "Public read media bucket"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'media');

drop policy if exists "Admin upload media bucket" on storage.objects;
create policy "Admin upload media bucket"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'media');

drop policy if exists "Admin update media bucket" on storage.objects;
create policy "Admin update media bucket"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'media')
  with check (bucket_id = 'media');

drop policy if exists "Admin delete media bucket" on storage.objects;
create policy "Admin delete media bucket"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'media');

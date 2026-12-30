-- Assistant chats (synced across devices) and the private calendar feed link.
create table if not exists public.assistant_chats (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id uuid not null,
  title text not null,
  updated_at timestamptz not null default now(),
  messages jsonb not null,
  primary key (user_id, id)
);

create table if not exists public.calendar_feeds (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  url text not null,
  updated_at timestamptz not null default now()
);

alter table public.assistant_chats enable row level security;
alter table public.calendar_feeds enable row level security;

create policy "own chats" on public.assistant_chats
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "own calendar feed" on public.calendar_feeds
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

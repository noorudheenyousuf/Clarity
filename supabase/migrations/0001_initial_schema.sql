-- Clarity Initial Database Schema + Row Level Security (RLS)
-- Phase 1: Foundation

create extension if not exists "pgcrypto";

-- ============================================================================
-- Helper function: auto-update updated_at timestamp
-- ============================================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================================
-- 1. profiles
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,
  timezone text not null default 'UTC',
  daily_task_capacity integer not null default 5 check (daily_task_capacity >= 1 and daily_task_capacity <= 50),
  google_calendar_connected boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 2. categories
-- ============================================================================
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  color text not null default '#174F85',
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_categories_user_id on public.categories(user_id);

create trigger set_categories_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 3. goals
-- ============================================================================
create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  category_id uuid references public.categories(id) on delete set null,
  start_date date,
  target_date date,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  status text not null default 'active' check (status in ('not_started', 'active', 'completed', 'paused', 'archived')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_goals_user_status on public.goals(user_id, status);

create trigger set_goals_updated_at
  before update on public.goals
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 4. milestones
-- ============================================================================
create table if not exists public.milestones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid not null references public.goals(id) on delete cascade,
  title text not null,
  description text,
  completed boolean not null default false,
  completed_at timestamptz,
  "order" integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_milestones_goal_id on public.milestones(goal_id);
create index if not exists idx_milestones_user_id on public.milestones(user_id);

create trigger set_milestones_updated_at
  before update on public.milestones
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 5. tasks
-- ============================================================================
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  scheduled_date date,
  scheduled_time time,
  duration_minutes integer check (duration_minutes is null or duration_minutes > 0),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  category_id uuid references public.categories(id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'completed')),
  completed_at timestamptz,
  goal_id uuid references public.goals(id) on delete set null,
  milestone_id uuid references public.milestones(id) on delete set null,
  google_event_id text,
  notes text,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_tasks_user_scheduled on public.tasks(user_id, scheduled_date);
create index if not exists idx_tasks_user_status on public.tasks(user_id, status);
create index if not exists idx_tasks_goal_id on public.tasks(goal_id);

create trigger set_tasks_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 6. task_reschedules
-- ============================================================================
create table if not exists public.task_reschedules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  from_date date,
  to_date date,
  at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_task_reschedules_task_id on public.task_reschedules(task_id);
create index if not exists idx_task_reschedules_user_id on public.task_reschedules(user_id);

create trigger set_task_reschedules_updated_at
  before update on public.task_reschedules
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 7. inbox_items
-- ============================================================================
create table if not exists public.inbox_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  text text not null,
  type text not null default 'note',
  archived boolean not null default false,
  converted_to text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_inbox_items_user_archived on public.inbox_items(user_id, archived);

create trigger set_inbox_items_updated_at
  before update on public.inbox_items
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 8. habits
-- ============================================================================
create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  recurrence text not null default 'daily' check (recurrence in ('daily', 'weekdays', 'weekly', 'custom')),
  custom_days integer[],
  start_date date not null default current_date,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_habits_user_archived on public.habits(user_id, archived);

create trigger set_habits_updated_at
  before update on public.habits
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 9. habit_completions
-- ============================================================================
create table if not exists public.habit_completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  habit_id uuid not null references public.habits(id) on delete cascade,
  date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint uq_habit_completion_per_day unique (habit_id, date)
);

create index if not exists idx_habit_completions_user_date on public.habit_completions(user_id, date);

create trigger set_habit_completions_updated_at
  before update on public.habit_completions
  for each row execute function public.set_updated_at();

-- ============================================================================
-- Row Level Security (RLS): each user sees and mutates only their own rows
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.goals enable row level security;
alter table public.milestones enable row level security;
alter table public.tasks enable row level security;
alter table public.task_reschedules enable row level security;
alter table public.inbox_items enable row level security;
alter table public.habits enable row level security;
alter table public.habit_completions enable row level security;

-- Helper policy macro applied per table
create policy "Users manage own profiles"
  on public.profiles for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage own categories"
  on public.categories for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage own goals"
  on public.goals for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage own milestones"
  on public.milestones for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage own tasks"
  on public.tasks for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage own task_reschedules"
  on public.task_reschedules for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage own inbox_items"
  on public.inbox_items for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage own habits"
  on public.habits for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage own habit_completions"
  on public.habit_completions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================================
-- Onboarding Trigger: create profile + seed 8 default categories on signup
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (user_id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (user_id) do nothing;

  insert into public.categories (user_id, name, color, is_default)
  values
    (new.id, 'Islamic Studies', '#174F85', true),
    (new.id, 'Teaching', '#2878C8', true),
    (new.id, 'Technology', '#0D9488', true),
    (new.id, 'Writing', '#6D28D9', true),
    (new.id, 'Translation & Editing', '#B45309', true),
    (new.id, 'Language Learning', '#047857', true),
    (new.id, 'Academic', '#1D4ED8', true),
    (new.id, 'Personal Development', '#4338CA', true);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- Table & sequence privileges for authenticated Supabase users
-- ============================================================================
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

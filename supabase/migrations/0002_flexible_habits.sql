-- Flexible Target Habits (X times per week / month / year)

alter table public.habits
  drop constraint if exists habits_recurrence_check;

alter table public.habits
  add constraint habits_recurrence_check
  check (recurrence in ('daily', 'weekdays', 'weekly', 'custom', 'flexible'));

alter table public.habits
  add column if not exists target_count integer
    check (target_count is null or (target_count >= 1 and target_count <= 366)),
  add column if not exists target_period text
    check (target_period is null or target_period in ('week', 'month', 'year'));

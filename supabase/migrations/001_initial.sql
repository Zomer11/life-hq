-- Life HQ initial schema
-- Run in Supabase SQL Editor after creating your project

-- Profiles + RPG
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text default '',
  overall_level int default 1,
  wealth_xp int default 0,
  mind_xp int default 0,
  body_xp int default 0,
  discipline_xp int default 0,
  screen_cap_minutes int default 180,
  bedtime_target time default '22:30',
  onboarding_complete boolean default false,
  created_at timestamptz default now()
);

create table if not exists xp_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  stat text not null check (stat in ('wealth','mind','body','discipline')),
  amount int not null,
  reason text not null,
  created_at timestamptz default now()
);

-- Wealth
create table if not exists categories (
  id text not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  color text not null,
  icon text default 'Tag',
  is_default boolean default false,
  primary key (user_id, id)
);

create table if not exists transactions (
  id text not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  type text not null check (type in ('income','expense')),
  amount numeric not null,
  category text not null,
  date date not null,
  note text default '',
  goal_allocation jsonb,
  primary key (user_id, id)
);

create table if not exists goals (
  id text not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  target_amount numeric not null,
  current_amount numeric default 0,
  deadline date,
  created_at timestamptz default now(),
  primary key (user_id, id)
);

create table if not exists budgets (
  id text not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  category text not null,
  amount numeric not null,
  period text not null check (period in ('weekly','monthly')),
  primary key (user_id, id)
);

create table if not exists user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  currency text default 'AUD',
  income_goal_allocation jsonb default '{"goalId":null,"percent":0}',
  income_jobs jsonb default '[]'
);

-- Body
create table if not exists sleep_sessions (
  id text not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  bed_at timestamptz not null,
  wake_at timestamptz,
  duration_hours numeric,
  primary key (user_id, id)
);

-- Mind / School
create table if not exists timetable_blocks (
  id text not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  day_of_week int not null check (day_of_week between 0 and 6),
  start_time time not null,
  end_time time not null,
  subject text not null,
  location text default '',
  primary key (user_id, id)
);

create table if not exists exams (
  id text not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  subject text not null,
  name text not null,
  exam_date date not null,
  primary key (user_id, id)
);

create table if not exists grades (
  id text not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  subject text not null,
  assessment_name text not null,
  score text not null,
  graded_date date not null,
  primary key (user_id, id)
);

create table if not exists study_sessions (
  id text not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  subject text not null,
  started_at timestamptz not null,
  ended_at timestamptz,
  duration_min int,
  primary key (user_id, id)
);

-- Life logs
create table if not exists mood_entries (
  id text not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  entry_date date not null,
  score int not null check (score between 1 and 5),
  note text default '',
  created_at timestamptz default now(),
  primary key (user_id, id)
);

create table if not exists meals (
  id text not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  meal_date date not null,
  meal_type text not null,
  quality text not null check (quality in ('decent','junk','skipped')),
  note text default '',
  primary key (user_id, id)
);

create table if not exists game_sessions (
  id text not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  game_name text not null,
  started_at timestamptz not null,
  duration_min int not null,
  note text default '',
  primary key (user_id, id)
);

create table if not exists screen_logs (
  id text not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  log_date date not null,
  minutes int not null,
  note text default '',
  primary key (user_id, id)
);

create table if not exists work_shifts (
  id text not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  job_id text not null,
  shift_date date not null,
  hours numeric not null,
  pay_amount numeric not null,
  status text default 'done',
  transaction_id text,
  note text default '',
  primary key (user_id, id)
);

-- Planner
create table if not exists daily_tasks (
  id text not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  task_date date not null,
  title text not null,
  done boolean default false,
  skipped boolean default false,
  sort_order int default 0,
  primary key (user_id, id)
);

create table if not exists achievements (
  id text not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  achievement_key text not null,
  unlocked_at timestamptz default now(),
  primary key (user_id, id)
);

-- RLS
alter table profiles enable row level security;
alter table xp_events enable row level security;
alter table categories enable row level security;
alter table transactions enable row level security;
alter table goals enable row level security;
alter table budgets enable row level security;
alter table user_settings enable row level security;
alter table sleep_sessions enable row level security;
alter table timetable_blocks enable row level security;
alter table exams enable row level security;
alter table grades enable row level security;
alter table study_sessions enable row level security;
alter table mood_entries enable row level security;
alter table meals enable row level security;
alter table game_sessions enable row level security;
alter table screen_logs enable row level security;
alter table work_shifts enable row level security;
alter table daily_tasks enable row level security;
alter table achievements enable row level security;

-- Policies: users own their rows
create policy "profiles_own" on profiles for all using (auth.uid() = id);
create policy "xp_events_own" on xp_events for all using (auth.uid() = user_id);
create policy "categories_own" on categories for all using (auth.uid() = user_id);
create policy "transactions_own" on transactions for all using (auth.uid() = user_id);
create policy "goals_own" on goals for all using (auth.uid() = user_id);
create policy "budgets_own" on budgets for all using (auth.uid() = user_id);
create policy "user_settings_own" on user_settings for all using (auth.uid() = user_id);
create policy "sleep_sessions_own" on sleep_sessions for all using (auth.uid() = user_id);
create policy "timetable_blocks_own" on timetable_blocks for all using (auth.uid() = user_id);
create policy "exams_own" on exams for all using (auth.uid() = user_id);
create policy "grades_own" on grades for all using (auth.uid() = user_id);
create policy "study_sessions_own" on study_sessions for all using (auth.uid() = user_id);
create policy "mood_entries_own" on mood_entries for all using (auth.uid() = user_id);
create policy "meals_own" on meals for all using (auth.uid() = user_id);
create policy "game_sessions_own" on game_sessions for all using (auth.uid() = user_id);
create policy "screen_logs_own" on screen_logs for all using (auth.uid() = user_id);
create policy "work_shifts_own" on work_shifts for all using (auth.uid() = user_id);
create policy "daily_tasks_own" on daily_tasks for all using (auth.uid() = user_id);
create policy "achievements_own" on achievements for all using (auth.uid() = user_id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, split_part(new.email, '@', 1));
  insert into public.user_settings (user_id) values (new.id);
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

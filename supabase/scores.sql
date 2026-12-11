create table if not exists public.scores (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 1 and 24),
  score integer not null check (score between 0 and 1000000),
  length integer not null check (length between 1 and 256),
  apps jsonb not null default '[]'::jsonb,
  played_at timestamptz not null
);

alter table public.scores enable row level security;

revoke all on table public.scores from anon, authenticated;
grant select, insert on table public.scores to service_role;

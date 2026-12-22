begin;

create table public.series_ratings (
  user_id uuid not null references auth.users(id) on delete cascade,
  series_id text not null references public.series(id) on delete cascade,
  stars smallint not null check (stars between 1 and 5),
  updated_at timestamptz not null default now(),
  primary key (user_id, series_id)
);
create table public.episode_ratings (
  user_id uuid not null references auth.users(id) on delete cascade,
  episode_id text not null references public.episodes(id) on delete cascade,
  stars smallint not null check (stars between 1 and 5),
  updated_at timestamptz not null default now(),
  primary key (user_id, episode_id)
);
create index on public.series_ratings(series_id);
create index on public.episode_ratings(episode_id);
alter table public.series_ratings enable row level security;
alter table public.episode_ratings enable row level security;
create policy own_series_ratings on public.series_ratings for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy own_episode_ratings on public.episode_ratings for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.series_ratings, public.episode_ratings from anon, authenticated;
grant select, insert, update, delete on public.series_ratings, public.episode_ratings to authenticated;

-- Exposes only aggregate statistics, never user IDs or individual votes.
create function public.rating_summaries()
returns table (kind text, target_id text, average numeric, vote_count bigint)
language sql stable security definer set search_path = '' as $$
  select 'series'::text, series_id, avg(stars), count(*) from public.series_ratings group by series_id
  union all
  select 'episode'::text, episode_id, avg(stars), count(*) from public.episode_ratings group by episode_id
$$;
revoke all on function public.rating_summaries() from public;
grant execute on function public.rating_summaries() to anon, authenticated;

commit;

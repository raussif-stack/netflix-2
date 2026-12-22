begin;
create table public.series (
  id text primary key,
  title text not null,
  category text not null,
  description text not null default '',
  banner text not null,
  poster text not null,
  poster_fallback text,
  featured boolean not null default false
);
create table public.seasons (
  id text primary key,
  series_id text not null references public.series(id) on delete cascade,
  number integer not null check (number > 0),
  title text not null,
  unique(series_id, number)
);
create table public.episodes (
  id text primary key,
  season_id text not null references public.seasons(id) on delete cascade,
  number integer not null check (number > 0),
  title text not null,
  custom_title text,
  description text not null default '',
  duration_text text,
  youtube_id text check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  unique(season_id, number)
);
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now()
);
create table public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  theme text not null default 'dark' check (theme in ('dark','light')),
  autoplay boolean not null default false
);
create table public.favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  series_id text not null references public.series(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(user_id, series_id)
);
create table public.episode_favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  episode_id text not null references public.episodes(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(user_id, episode_id)
);
create table public.watch_history (
  user_id uuid not null references auth.users(id) on delete cascade,
  episode_id text not null references public.episodes(id) on delete cascade,
  last_accessed timestamptz not null default now(),
  primary key(user_id, episode_id)
);
create table public.playback_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  episode_id text not null references public.episodes(id) on delete cascade,
  seconds double precision not null default 0 check (seconds >= 0),
  duration double precision not null default 0 check (duration >= 0),
  completed boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key(user_id, episode_id)
);
create table public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role = 'admin')
);
create index on public.watch_history(user_id, last_accessed desc);
create index on public.playback_progress(user_id, updated_at desc);
alter table public.series enable row level security;
alter table public.seasons enable row level security;
alter table public.episodes enable row level security;
alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.favorites enable row level security;
alter table public.episode_favorites enable row level security;
alter table public.watch_history enable row level security;
alter table public.playback_progress enable row level security;
alter table public.user_roles enable row level security;
create function public.is_admin() returns boolean language sql stable security definer
set search_path = '' as $$
  select exists(select 1 from public.user_roles where user_id = (select auth.uid()) and role = 'admin')
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;
create policy catalog_read on public.series for select using (true);
create policy catalog_read on public.seasons for select using (true);
create policy catalog_read on public.episodes for select using (true);
create policy admin_write on public.series for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin_write on public.seasons for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin_write on public.episodes for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy own_profile on public.profiles for all to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy own_preferences on public.user_preferences for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy own_favorites on public.favorites for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy own_episode_favorites on public.episode_favorites for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy own_history on public.watch_history for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy own_progress on public.playback_progress for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy own_role_read on public.user_roles for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.user_roles from anon, authenticated;
grant select on public.user_roles to authenticated;
grant select on public.series, public.seasons, public.episodes to anon;
grant select, insert, update, delete on public.series, public.seasons, public.episodes, public.profiles, public.user_preferences, public.favorites, public.episode_favorites, public.watch_history, public.playback_progress to authenticated;
create function public.set_featured_series(target_id text) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'Acesso negado' using errcode = '42501';
  end if;
  if not exists(select 1 from public.series where id = target_id) then
    raise exception 'Série não encontrada';
  end if;
  update public.series set featured = false where featured and id <> target_id;
  update public.series set featured = true where id = target_id;
end;
$$;
revoke all on function public.set_featured_series(text) from public;
grant execute on function public.set_featured_series(text) to authenticated;
create function public.initialize_user_data() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id) values (new.id) on conflict do nothing;
  insert into public.user_preferences(user_id) values (new.id) on conflict do nothing;
  return new;
end;
$$;
revoke all on function public.initialize_user_data() from public;
create trigger initialize_user_data after insert on auth.users
for each row execute function public.initialize_user_data();
insert into public.profiles(id) select id from auth.users on conflict do nothing;
insert into public.user_preferences(user_id) select id from auth.users on conflict do nothing;
commit;
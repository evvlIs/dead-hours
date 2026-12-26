-- DEAD HOURS: the leaderboards.
--
-- How to switch them on (once): open your project on supabase.com, go to "SQL Editor", make a new query, paste this whole
-- file, press Run. "Success. No rows returned" means it worked. Running it again is safe: it keeps every score.
--
-- What it makes: four tables that nobody can read or write directly, and a few functions that are the only way in.
--   dh_players   one row per player: the name shown on the boards, rank, prestige, outfit, and a code to give to friends
--   dh_scores    the best result of a player on a board: "n:2026-12-25" one Nightly Run, "m:mansion" a map alone, "c:mansion" a map together
--   dh_friends   who has whom on their list
--   dh_runs      a match that has begun: the server's own clock decides how long it took
-- Emails and account ids never leave the database. Deleting an account in Supabase takes its name and scores along.
--
-- About cheating: scores come from the browser, so a determined person can always send a made-up one. The checks in dh_finish
-- refuse what cannot be true (too fast, too few or too many kills), and every match counts once. To take a score off a board:
--   delete from public.dh_scores s using public.dh_players p where p.id = s.player and p.name = 'the name';
-- To take everything out again, see the end of this file.

begin;

-- ---------------------------------------------------------------- tables
create table if not exists public.dh_players (
  id        uuid primary key references auth.users (id) on delete cascade,
  name      text not null default 'Survivor',
  code      text not null unique,
  prestige  int not null default 0,
  rank      int not null default 1,
  outfit    text not null default 'survivor',
  hidden    boolean not null default false,
  seen      timestamptz not null default now()
);
create table if not exists public.dh_scores (
  player  uuid not null references public.dh_players (id) on delete cascade,
  board   text not null,
  wave    int not null,
  tie     int not null default 0,
  at      timestamptz not null default now(),
  primary key (player, board)
);
create index if not exists dh_scores_by_board on public.dh_scores (board, wave desc, tie desc, at);
create table if not exists public.dh_friends (
  player  uuid not null references public.dh_players (id) on delete cascade,
  friend  uuid not null references public.dh_players (id) on delete cascade,
  primary key (player, friend)
);
create table if not exists public.dh_runs (
  id       uuid primary key default gen_random_uuid(),
  player   uuid not null references public.dh_players (id) on delete cascade,
  board    text not null,
  started  timestamptz not null default now(),
  done     boolean not null default false
);
create index if not exists dh_runs_by_player on public.dh_runs (player, started);

-- no policies on purpose: with row level security on and none written, only the functions below get through
alter table public.dh_players enable row level security;
alter table public.dh_scores  enable row level security;
alter table public.dh_friends enable row level security;
alter table public.dh_runs    enable row level security;
revoke all on table public.dh_players from public, anon, authenticated;
revoke all on table public.dh_scores  from public, anon, authenticated;
revoke all on table public.dh_friends from public, anon, authenticated;
revoke all on table public.dh_runs    from public, anon, authenticated;

-- ---------------------------------------------------------------- inside only
-- is there a board of that name (today's Nightly Run, give or take a time zone, or a map)?
create or replace function public.dh_board_ok(p_board text) returns boolean
language plpgsql stable set search_path = '' as $$
begin
  if p_board is null then return false; end if;
  if p_board ~ '^[mc]:(mansion|school|forest|town|sakura|harvest|gakuen|tasogare|carnival|abattoir|asylum|hellmouth|gehenna|ravenmoor|nattmark|kaltenberg|hadal|bayou|vesper|nowhere|juniper|slackwater)$' then
    return true;
  end if;
  if p_board ~ '^n:20[0-9][0-9]-[01][0-9]-[0-3][0-9]$' then
    return abs(to_date(substr(p_board, 3), 'YYYY-MM-DD') - (now() at time zone 'utc')::date) <= 1;
  end if;
  return false;
end $$;

-- makes your row, or brings it up to date
create or replace function public.dh_touch(p_name text, p_prestige int, p_rank int, p_outfit text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id   uuid := auth.uid();
  v_name text;
  v_code text;
begin
  if v_id is null then raise exception 'not signed in'; end if;
  v_name := left(btrim(regexp_replace(coalesce(p_name, ''), '[[:cntrl:]<>&"]', '', 'g')), 14);
  if v_name = '' then v_name := 'Survivor'; end if;
  if not exists (select 1 from public.dh_players p where p.id = v_id) then
    loop
      select string_agg(substr('23456789ABCDEFGHJKLMNPQRSTUVWXYZ', 1 + floor(random() * 32)::int, 1), '') into v_code from generate_series(1, 6);
      exit when not exists (select 1 from public.dh_players p where p.code = v_code);
    end loop;
    insert into public.dh_players (id, code) values (v_id, v_code) on conflict (id) do nothing;
  end if;
  update public.dh_players p
     set name     = v_name,
         prestige = least(10, greatest(0, coalesce(p_prestige, 0))),
         rank     = least(50, greatest(1, coalesce(p_rank, 1))),
         outfit   = left(regexp_replace(coalesce(p_outfit, 'survivor'), '[^a-z0-9_]', '', 'g'), 24),
         seen     = now()
   where p.id = v_id;
  return v_id;
end $$;

-- ---------------------------------------------------------------- what the game calls
-- who you are on the boards
create or replace function public.dh_me(p_name text, p_prestige int, p_rank int, p_outfit text) returns json
language plpgsql security definer set search_path = '' as $$
declare
  v_id  uuid;
  v_out json;
begin
  v_id := public.dh_touch(p_name, p_prestige, p_rank, p_outfit);
  select json_build_object(
           'name', p.name, 'code', p.code, 'hidden', p.hidden,
           'friends', coalesce((select json_agg(json_build_object('name', q.name, 'code', q.code, 'pr', q.prestige, 'rk', q.rank) order by lower(q.name))
                                  from public.dh_friends f join public.dh_players q on q.id = f.friend where f.player = v_id), '[]'::json))
    into v_out from public.dh_players p where p.id = v_id;
  return v_out;
end $$;

-- a match begins: the clock starts here
create or replace function public.dh_start(p_board text, p_name text, p_prestige int, p_rank int, p_outfit text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id  uuid;
  v_run uuid;
begin
  if not public.dh_board_ok(p_board) then raise exception 'no such board'; end if;
  v_id := public.dh_touch(p_name, p_prestige, p_rank, p_outfit);
  if (select count(*) from public.dh_runs r where r.player = v_id and r.started > now() - interval '1 hour') >= 60 then
    raise exception 'too many matches in an hour';
  end if;
  delete from public.dh_runs r where r.player = v_id and r.started < now() - interval '1 day';
  if random() < 0.02 then delete from public.dh_scores s where s.board like 'n:%' and s.at < now() - interval '30 days'; end if;
  insert into public.dh_runs (player, board) values (v_id, p_board) returning id into v_run;
  return v_run;
end $$;

-- and ends: is this possible, and is it your best?
create or replace function public.dh_finish(p_run uuid, p_wave int, p_kills int, p_points int) returns json
language plpgsql security definer set search_path = '' as $$
declare
  v_id    uuid := auth.uid();
  v_run   public.dh_runs;
  v_secs  numeric;
  v_min   numeric;
  v_max   numeric;
  v_coop  boolean;
  v_tie   int;
  v_best  public.dh_scores;
begin
  if v_id is null then raise exception 'not signed in'; end if;
  if p_wave is null or p_kills is null or p_points is null or p_wave < 1 or p_wave > 200 or p_kills < 0 or p_points < 0 then
    raise exception 'not a score';
  end if;
  update public.dh_runs r set done = true
   where r.id = p_run and r.player = v_id and not r.done and r.started > now() - interval '12 hours'
   returning r.* into v_run;
  if not found then raise exception 'no such match'; end if;
  v_coop := v_run.board like 'c:%';
  v_secs := extract(epoch from (now() - v_run.started));
  -- how many of them a wave brings (js/game.js waveCount)
  select coalesce(sum(least(130, 5 + (w - 1) * 3 + greatest(0, w - 5) * 1.5)) filter (where w < p_wave), 0),
         coalesce(sum(least(130, 5 + (w - 1) * 3 + greatest(0, w - 5) * 1.5)), 0)
    into v_min, v_max from generate_series(1, p_wave) as w;
  if v_secs < (p_wave - 1) * 12 then raise exception 'too fast'; end if;
  if not v_coop and p_kills < v_min * 0.4 then raise exception 'too few kills'; end if;
  if p_kills > v_max * (case when v_coop then 4 else 2.5 end) + 40 then raise exception 'too many kills'; end if;
  if p_points > 10000 + p_kills::bigint * 1500 then raise exception 'too many points'; end if;
  v_tie := case when v_run.board like 'n:%' then p_points else p_kills end;
  insert into public.dh_scores as s (player, board, wave, tie) values (v_id, v_run.board, p_wave, v_tie)
    on conflict (player, board) do update set wave = excluded.wave, tie = excluded.tie, at = now()
    where excluded.wave > s.wave or (excluded.wave = s.wave and excluded.tie > s.tie);
  select s.* into v_best from public.dh_scores s where s.player = v_id and s.board = v_run.board;
  return json_build_object(
    'board', v_run.board, 'w', v_best.wave, 't', v_best.tie, 'new', v_best.wave = p_wave and v_best.tie = v_tie,
    'pos', (select count(*) + 1 from public.dh_scores s join public.dh_players p on p.id = s.player
             where s.board = v_run.board and s.player <> v_id and not p.hidden
               and (s.wave > v_best.wave or (s.wave = v_best.wave and s.tie > v_best.tie) or (s.wave = v_best.wave and s.tie = v_best.tie and s.at < v_best.at))),
    'n', (select count(*) from public.dh_scores s join public.dh_players p on p.id = s.player where s.board = v_run.board and (not p.hidden or p.id = v_id)));
end $$;

-- a board: the first hundred, and where you are. p_friends: only you and the people on your list
create or replace function public.dh_board(p_board text, p_friends boolean default false) returns json
language plpgsql stable security definer set search_path = '' as $$
declare
  v_id  uuid := auth.uid();
  v_out json;
begin
  with b as (
    select s.player, s.wave, s.tie, p.name, p.prestige, p.rank as lvl, p.outfit,
           exists (select 1 from public.dh_friends f where f.player = v_id and f.friend = s.player) as pal,
           row_number() over (order by s.wave desc, s.tie desc, s.at) as pos
      from public.dh_scores s join public.dh_players p on p.id = s.player
     where s.board = p_board
       and (not p.hidden or s.player = v_id)
       and (not coalesce(p_friends, false) or s.player = v_id or exists (select 1 from public.dh_friends f where f.player = v_id and f.friend = s.player))
  )
  select json_build_object(
           'n',   (select count(*) from b),
           'top', coalesce((select json_agg(json_build_object('pos', b.pos, 'name', b.name, 'pr', b.prestige, 'rk', b.lvl, 'fit', b.outfit, 'w', b.wave, 't', b.tie, 'me', b.player = v_id, 'pal', b.pal) order by b.pos)
                              from b where b.pos <= 100), '[]'::json),
           'me',  (select json_build_object('pos', b.pos, 'w', b.wave, 't', b.tie) from b where b.player = v_id))
    into v_out;
  return v_out;
end $$;

-- who is first on every board (and on tonight's)
create or replace function public.dh_crowns(p_day text) returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_object_agg(q.board, json_build_object('name', q.name, 'pr', q.prestige, 'w', q.wave)), '{}'::json)
    from (select distinct on (s.board) s.board, p.name, p.prestige, s.wave
            from public.dh_scores s join public.dh_players p on p.id = s.player
           where not p.hidden and (s.board not like 'n:%' or s.board = 'n:' || p_day)
           order by s.board, s.wave desc, s.tie desc, s.at) q;
$$;

-- friends: by the six letters they gave you
create or replace function public.dh_friend(p_code text, p_on boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_id   uuid := auth.uid();
  v_them public.dh_players;
begin
  if v_id is null then raise exception 'not signed in'; end if;
  if not exists (select 1 from public.dh_players p where p.id = v_id) then raise exception 'not on the boards yet'; end if;
  select p.* into v_them from public.dh_players p where p.code = upper(btrim(coalesce(p_code, '')));
  if not found then raise exception 'nobody has that code'; end if;
  if v_them.id = v_id then raise exception 'that is your own code'; end if;
  if coalesce(p_on, true) then
    if (select count(*) from public.dh_friends f where f.player = v_id) >= 100 then raise exception 'your list is full'; end if;
    insert into public.dh_friends (player, friend) values (v_id, v_them.id) on conflict do nothing;
  else
    delete from public.dh_friends f where f.player = v_id and f.friend = v_them.id;
  end if;
  return v_them.name;
end $$;

-- off the boards for everybody but you, and back
create or replace function public.dh_hide(p_on boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  update public.dh_players p set hidden = coalesce(p_on, false) where p.id = auth.uid();
  return coalesce(p_on, false);
end $$;

-- your name, your scores and your list, deleted
create or replace function public.dh_leave() returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  delete from public.dh_players p where p.id = auth.uid();
  return true;
end $$;

-- ---------------------------------------------------------------- who may call what
revoke all on function public.dh_board_ok(text)                       from public, anon, authenticated;
revoke all on function public.dh_touch(text, int, int, text)          from public, anon, authenticated;
revoke all on function public.dh_me(text, int, int, text)             from public, anon, authenticated;
revoke all on function public.dh_start(text, text, int, int, text)    from public, anon, authenticated;
revoke all on function public.dh_finish(uuid, int, int, int)          from public, anon, authenticated;
revoke all on function public.dh_board(text, boolean)                 from public, anon, authenticated;
revoke all on function public.dh_crowns(text)                         from public, anon, authenticated;
revoke all on function public.dh_friend(text, boolean)                from public, anon, authenticated;
revoke all on function public.dh_hide(boolean)                        from public, anon, authenticated;
revoke all on function public.dh_leave()                              from public, anon, authenticated;
grant execute on function public.dh_board(text, boolean)              to anon, authenticated;
grant execute on function public.dh_crowns(text)                      to anon, authenticated;
grant execute on function public.dh_me(text, int, int, text)          to authenticated;
grant execute on function public.dh_start(text, text, int, int, text) to authenticated;
grant execute on function public.dh_finish(uuid, int, int, int)       to authenticated;
grant execute on function public.dh_friend(text, boolean)             to authenticated;
grant execute on function public.dh_hide(boolean)                     to authenticated;
grant execute on function public.dh_leave()                           to authenticated;

notify pgrst, 'reload schema';
commit;

-- To take it all out again (every score is gone then), run these lines instead:
--   drop function if exists public.dh_leave(), public.dh_hide(boolean), public.dh_friend(text, boolean), public.dh_crowns(text), public.dh_board(text, boolean),
--     public.dh_finish(uuid, int, int, int), public.dh_start(text, text, int, int, text), public.dh_me(text, int, int, text), public.dh_touch(text, int, int, text), public.dh_board_ok(text);
--   drop table if exists public.dh_runs, public.dh_friends, public.dh_scores, public.dh_players;

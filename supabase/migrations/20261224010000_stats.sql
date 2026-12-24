-- 管理用の統計。
-- 端末ごとの匿名の値で、日ごとに「開いた」「遊んだ」を数える。人を特定する情報は持たない。
-- 実行すると最後に管理キーが表示される。DBに残るのはハッシュだけなので、必ず控えること。

create table ranking.visits (
  player_id uuid not null,
  day date not null,
  plays integer not null default 0,
  primary key (player_id, day)
);
create index visits_day on ranking.visits (day);

create table ranking.admin (
  only_one boolean primary key default true check (only_one),
  key_hash bytea not null
);

alter table ranking.visits enable row level security;
alter table ranking.admin enable row level security;

-- 日付の区切りは日本時間
create function ranking.today() returns date
language sql stable set search_path = '' as $$
  select (now() at time zone 'Asia/Tokyo')::date
$$;

-- 新しい管理キーを発行し、以前のキーを無効にする。推測できない長さなので、総当たりの対策は要らない。
create function ranking.reset_admin_key() returns text
language plpgsql set search_path = '' as $$
declare
  key text := replace(gen_random_uuid()::text, '-', '');
begin
  insert into ranking.admin (key_hash) values (sha256(convert_to(key, 'UTF8')))
  on conflict (only_one) do update set key_hash = excluded.key_hash;
  return key;
end $$;

create function public.record_activity(p_player uuid, p_play boolean) returns void
language sql security definer set search_path = '' as $$
  insert into ranking.visits as v (player_id, day, plays)
  select p_player, ranking.today(), case when p_play then 1 else 0 end where p_player is not null
  on conflict (player_id, day) do update set plays = v.plays + excluded.plays
$$;

create function public.get_stats(p_key text) returns json
language plpgsql stable security definer set search_path = '' as $$
declare
  today date := ranking.today();
begin
  if not exists (select from ranking.admin where key_hash = sha256(convert_to(coalesce(p_key, ''), 'UTF8'))) then
    raise insufficient_privilege using message = 'invalid key';
  end if;
  return json_build_object(
    'since', (select min(day) from ranking.visits),
    'users', (select count(distinct player_id) from ranking.visits),
    'players', (select count(distinct player_id) from ranking.visits where plays > 0),
    'week', (select count(distinct player_id) from ranking.visits where day > today - 7),
    'month', (select count(distinct player_id) from ranking.visits where day > today - 30),
    'plays', (select coalesce(sum(plays), 0) from ranking.visits),
    'ranked', (select count(*) from ranking.scores),
    -- 直近30日。誰も来なかった日も0として返す
    'days', (
      select json_agg(json_build_object('day', d.day, 'users', coalesce(v.users, 0), 'fresh', coalesce(f.fresh, 0),
        'plays', coalesce(v.plays, 0)) order by d.day)
      from (select today - i as day from generate_series(0, 29) i) d
      left join (select day, count(*) as users, sum(plays) as plays from ranking.visits
        where day > today - 30 group by day) v on v.day = d.day
      left join (select first as day, count(*) as fresh
        from (select min(day) as first from ranking.visits group by player_id) m group by first) f on f.day = d.day));
end $$;

revoke all on function ranking.today(), ranking.reset_admin_key() from public;
revoke all on function public.record_activity(uuid, boolean), public.get_stats(text) from public;
grant execute on function public.record_activity(uuid, boolean), public.get_stats(text) to anon, authenticated;

select ranking.reset_admin_key() as "管理キー（この画面を閉じる前に控えてください）";

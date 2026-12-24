-- オンラインランキング。
-- テーブルは公開しない ranking スキーマに置き、外からは public の4つの関数だけを呼べるようにする。
-- player_id は端末ごとの秘密の値で、本人確認を兼ねるため、どの関数も他人のものを返さない。

create schema if not exists ranking;
revoke all on schema ranking from public;

create table ranking.runs (
  id uuid primary key default gen_random_uuid(),
  started_at timestamptz not null default now()
);
create index runs_started_at on ranking.runs (started_at);

create table ranking.scores (
  player_id uuid primary key,
  name text not null check (char_length(name) between 1 and 12),
  score integer not null check (score > 0),
  achieved_at timestamptz not null default now()
);
create index scores_order on ranking.scores (score desc, achieved_at, player_id);

alter table ranking.runs enable row level security;
alter table ranking.scores enable row level security;

-- 休まずサボり続けた場合の得点。src/config/balance.ts の得点とレベルを変えたら、ここも直す。
create function ranking.points_after(seconds numeric) returns numeric
language sql immutable set search_path = '' as $$
  with t as (select greatest(0, seconds) as s),
       e as (select s, greatest(0, floor((s - 15) / 5)) as n from t)
  select case
    when s <= 1 then 10 * s
    when s <= 3 then 10 + 20 * (s - 1)
    when s <= 6 then 50 + 30 * (s - 3)
    when s <= 10 then 140 + 40 * (s - 6)
    when s <= 15 then 300 + 50 * (s - 10)
    else 550 + 50 * (6 * n + n * (n - 1) / 2) + 10 * (6 + n) * (s - 15 - 5 * n)
  end from e
$$;

-- 経過時間で取り得る得点の上限。上司が最短の15.4秒で一巡し、毎回が神回避だったとみなす。
-- 神回避はサボり5秒分で、連続すると5倍まで増える。
-- 180秒と60000点で頭打ちにするのは、体力の減りが速くなり、それ以上は生き残れないため。
create function ranking.max_score(seconds numeric) returns numeric
language sql immutable set search_path = '' as $$
  with t as (select greatest(0, least(seconds, 180)) as s),
       n as (select s, case when s < 14 then 0 else floor(s / 15.4) + 1 end as gods from t)
  select least(60000, ranking.points_after(
    s + 5 * case when gods <= 5 then gods * (gods + 1) / 2 else 15 + 5 * (gods - 5) end)) from n
$$;

-- 制御文字や、表示の向きを変える見えない文字を取り除く
create function ranking.clean_name(raw text) returns text
language plpgsql immutable set search_path = '' as $$
declare
  cleaned text := btrim(regexp_replace(
    regexp_replace(coalesce(raw, ''), '[\u0001-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]', '', 'g'),
    '[\s\u3000]+', ' ', 'g'));
begin
  if char_length(cleaned) not between 1 and 12 then
    raise exception 'invalid name';
  end if;
  return cleaned;
end $$;

create function ranking.rank_of(p_player uuid) returns bigint
language sql stable set search_path = '' as $$
  select 1 + count(*) from ranking.scores o, ranking.scores m
  where m.player_id = p_player
    and (o.score > m.score
      or (o.score = m.score and (o.achieved_at, o.player_id) < (m.achieved_at, m.player_id)))
$$;

create function public.start_run() returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  run uuid;
begin
  delete from ranking.runs where started_at < now() - interval '6 hours';
  insert into ranking.runs default values returning id into run;
  return run;
end $$;

create function public.submit_score(p_run uuid, p_player uuid, p_name text, p_score integer) returns json
language plpgsql security definer set search_path = '' as $$
declare
  started timestamptz;
  label text := ranking.clean_name(p_name);
begin
  if p_player is null then
    raise exception 'invalid player';
  end if;
  -- 1回のプレイで送れるのは一度だけ
  delete from ranking.runs where id = p_run returning started_at into started;
  if started is null then
    raise exception 'invalid run';
  end if;
  -- 5秒は、開始の記録が通信の遅れでずれる分の余裕
  if p_score is null or p_score < 1
    or p_score > ranking.max_score(extract(epoch from now() - started) + 5) then
    raise exception 'invalid score';
  end if;
  insert into ranking.scores as s (player_id, name, score) values (p_player, label, p_score)
  on conflict (player_id) do update set
    name = excluded.name,
    achieved_at = case when excluded.score > s.score then excluded.achieved_at else s.achieved_at end,
    score = greatest(s.score, excluded.score);
  return json_build_object(
    'rank', ranking.rank_of(p_player),
    'best', (select score from ranking.scores where player_id = p_player));
end $$;

create function public.rename_player(p_player uuid, p_name text) returns void
language sql security definer set search_path = '' as $$
  update ranking.scores set name = ranking.clean_name(p_name) where player_id = p_player
$$;

create function public.get_ranking(p_player uuid default null) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'top', (
      select coalesce(json_agg(json_build_object(
        'rank', r.place, 'name', r.name, 'score', r.score, 'at', r.achieved_at,
        'mine', r.player_id is not distinct from p_player) order by r.place), '[]')
      from (
        select *, row_number() over (order by score desc, achieved_at, player_id) as place
        from ranking.scores order by score desc, achieved_at, player_id limit 100
      ) r),
    'me', (
      select json_build_object('rank', ranking.rank_of(p_player), 'name', name, 'score', score, 'at', achieved_at, 'mine', true)
      from ranking.scores where player_id = p_player))
$$;

revoke all on all functions in schema ranking from public;
revoke all on function public.start_run(), public.submit_score(uuid, uuid, text, integer),
  public.rename_player(uuid, text), public.get_ranking(uuid) from public;
grant execute on function public.start_run(), public.submit_score(uuid, uuid, text, integer),
  public.rename_player(uuid, text), public.get_ranking(uuid) to anon, authenticated;

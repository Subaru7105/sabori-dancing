-- 神回避を続ければいつまでも遊べるようになったので、得点の上限から「180秒と60000点で頭打ち」を外す。
-- 上司が一巡する最短は13.4秒で、そのうちサボれるのは7秒。ずっとサボれたとみなす分、この式は必ず実際の得点を上回る。
create or replace function ranking.max_score(seconds numeric) returns numeric
language sql immutable set search_path = '' as $$
  with t as (select greatest(0, seconds) as s),
       n as (select s, case when s < 14 then 0 else floor(s / 15.4) + 1 end as gods from t)
  select ranking.points_after(
    s + 5 * case when gods <= 5 then gods * (gods + 1) / 2 else 15 + 5 * (gods - 5) end) from n
$$;

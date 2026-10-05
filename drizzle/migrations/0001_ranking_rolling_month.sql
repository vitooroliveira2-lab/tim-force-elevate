create or replace function public.team_ranking(_since timestamptz)
returns table (seller_id uuid, name text, avatar_color text, monthly_goal numeric, daily_prospect_goal int, points bigint,
  prospeccoes bigint, followups bigint, vendas bigint, pos_vendas bigint, revenue numeric, today_prospeccoes bigint, last_activity timestamptz)
language sql stable security definer set search_path = public as $$
  select s.id, s.name, s.avatar_color, s.monthly_goal, s.daily_prospect_goal,
    coalesce((select sum(amount) from points p where p.seller_id = s.id and p.created_at >= _since),0)::bigint,
    (select count(*) from activities a where a.seller_id = s.id and a.type='prospeccao' and a.created_at >= _since),
    (select count(*) from activities a where a.seller_id = s.id and a.type='follow_up' and a.created_at >= _since),
    (select count(*) from sales x where x.seller_id = s.id and x.sold_at >= _since),
    (select count(*) from activities a where a.seller_id = s.id and a.type='pos_venda' and a.created_at >= _since),
    coalesce((select sum(amount) from sales x where x.seller_id = s.id and x.sold_at >= now() - interval '30 day'),0),
    (select count(*) from activities a where a.seller_id = s.id and a.type='prospeccao' and a.created_at >= date_trunc('day', now())),
    (select max(created_at) from activities a where a.seller_id = s.id and a.type='prospeccao')
  from sellers s where s.store_id = public.current_store_id() and s.active
$$;
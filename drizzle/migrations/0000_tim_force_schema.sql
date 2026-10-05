
create type public.app_role as enum ('admin','diretor','coordenador','gerente','subgerente','vendedor');

create table public.stores (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  city text,
  monthly_goal numeric not null default 190000,
  working_days int not null default 25,
  min_daily_prospects int not null default 20,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key,
  full_name text,
  store_id uuid references public.stores(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  role public.app_role not null,
  unique (user_id, role)
);

create table public.sellers (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  user_id uuid unique,
  name text not null,
  avatar_color text not null default '#0033A0',
  monthly_goal numeric not null default 25000,
  daily_prospect_goal int not null default 20,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create or replace function public.is_manager()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid()
    and role in ('admin','diretor','coordenador','gerente','subgerente'))
$$;

create or replace function public.current_store_id()
returns uuid language sql stable security definer set search_path = public as $$
  select store_id from public.profiles where id = auth.uid()
$$;

create or replace function public.current_seller_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.sellers where user_id = auth.uid()
$$;

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null default public.current_store_id() references public.stores(id) on delete cascade,
  seller_id uuid default public.current_seller_id() references public.sellers(id) on delete set null,
  name text not null,
  phone text,
  whatsapp text,
  birth_date date,
  city text,
  interest text,
  status text not null default 'novo_lead',
  last_contact timestamptz,
  next_contact timestamptz,
  notes text,
  created_at timestamptz not null default now()
);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null default public.current_store_id() references public.stores(id) on delete cascade,
  seller_id uuid default public.current_seller_id() references public.sellers(id) on delete set null,
  customer_id uuid references public.customers(id) on delete cascade,
  origin text,
  interest text,
  status text not null default 'novo_lead',
  value numeric not null default 0,
  next_contact timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.activities (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null default public.current_store_id() references public.stores(id) on delete cascade,
  seller_id uuid default public.current_seller_id() references public.sellers(id) on delete set null,
  customer_id uuid references public.customers(id) on delete set null,
  lead_id uuid references public.leads(id) on delete set null,
  type text not null,
  channel text,
  result text,
  notes text,
  points int,
  created_at timestamptz not null default now()
);
create index on public.activities (store_id, created_at);
create index on public.activities (seller_id, created_at);

create table public.follow_ups (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null default public.current_store_id() references public.stores(id) on delete cascade,
  seller_id uuid default public.current_seller_id() references public.sellers(id) on delete set null,
  lead_id uuid references public.leads(id) on delete cascade,
  customer_id uuid references public.customers(id) on delete cascade,
  due_at timestamptz not null default now(),
  done boolean not null default false,
  notes text,
  created_at timestamptz not null default now()
);

create table public.sales (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null default public.current_store_id() references public.stores(id) on delete cascade,
  seller_id uuid default public.current_seller_id() references public.sellers(id) on delete set null,
  customer_id uuid references public.customers(id) on delete set null,
  lead_id uuid references public.leads(id) on delete set null,
  product text not null,
  category text not null default 'aparelho',
  amount numeric not null default 0,
  from_prospection boolean not null default true,
  sold_at timestamptz not null default now()
);

create table public.after_sales (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null default public.current_store_id() references public.stores(id) on delete cascade,
  seller_id uuid default public.current_seller_id() references public.sellers(id) on delete set null,
  customer_id uuid references public.customers(id) on delete cascade,
  sale_id uuid references public.sales(id) on delete cascade,
  due_at timestamptz not null default now(),
  done_at timestamptz,
  outcome text,
  notes text,
  created_at timestamptz not null default now()
);

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null default public.current_store_id() references public.stores(id) on delete cascade,
  seller_id uuid references public.sellers(id) on delete cascade,
  type text not null,
  period_month date not null default date_trunc('month', now())::date,
  target numeric not null,
  created_at timestamptz not null default now()
);

create table public.goal_progress (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null default public.current_store_id() references public.stores(id) on delete cascade,
  goal_id uuid not null references public.goals(id) on delete cascade,
  seller_id uuid references public.sellers(id) on delete cascade,
  value numeric not null default 0,
  recorded_at timestamptz not null default now()
);

create table public.scoring_rules (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  type text not null,
  label text not null,
  points int not null,
  unique (store_id, type)
);

create table public.missions (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null default public.current_store_id() references public.stores(id) on delete cascade,
  type text not null,
  label text not null,
  target int not null,
  points int not null default 20,
  active boolean not null default true
);

create table public.points (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  seller_id uuid not null references public.sellers(id) on delete cascade,
  activity_id uuid references public.activities(id) on delete cascade,
  amount int not null,
  reason text not null,
  created_at timestamptz not null default now()
);
create index on public.points (seller_id, created_at);

create table public.achievements (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  seller_id uuid not null references public.sellers(id) on delete cascade,
  code text not null,
  title text not null,
  earned_at timestamptz not null default now()
);

create table public.challenges (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null default public.current_store_id() references public.stores(id) on delete cascade,
  name text not null,
  description text,
  start_date date not null,
  end_date date not null,
  metric text not null default 'prospeccao',
  target int not null default 0,
  reward_points int not null default 500,
  created_at timestamptz not null default now()
);

create table public.challenge_participants (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null default public.current_store_id() references public.stores(id) on delete cascade,
  challenge_id uuid not null references public.challenges(id) on delete cascade,
  seller_id uuid not null references public.sellers(id) on delete cascade,
  unique (challenge_id, seller_id)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null default public.current_store_id() references public.stores(id) on delete cascade,
  seller_id uuid references public.sellers(id) on delete cascade,
  audience text not null default 'seller',
  icon text default 'bell',
  title text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create view public.activity_history with (security_invoker = true) as
  select a.id, a.store_id, a.seller_id, a.customer_id, a.type, a.channel, a.result, a.notes, a.points, a.created_at
  from public.activities a;

grant select, insert, update, delete on public.stores, public.profiles, public.sellers, public.customers, public.leads,
  public.activities, public.follow_ups, public.sales, public.after_sales, public.goals, public.goal_progress,
  public.scoring_rules, public.missions, public.achievements, public.challenges, public.challenge_participants,
  public.notifications to authenticated;
grant select on public.points, public.user_roles, public.activity_history to authenticated;
grant all on public.stores, public.profiles, public.user_roles, public.sellers, public.customers, public.leads,
  public.activities, public.follow_ups, public.sales, public.after_sales, public.goals, public.goal_progress,
  public.scoring_rules, public.missions, public.points, public.achievements, public.challenges,
  public.challenge_participants, public.notifications to service_role;

alter table public.stores enable row level security;
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.sellers enable row level security;
alter table public.customers enable row level security;
alter table public.leads enable row level security;
alter table public.activities enable row level security;
alter table public.follow_ups enable row level security;
alter table public.sales enable row level security;
alter table public.after_sales enable row level security;
alter table public.goals enable row level security;
alter table public.goal_progress enable row level security;
alter table public.scoring_rules enable row level security;
alter table public.missions enable row level security;
alter table public.points enable row level security;
alter table public.achievements enable row level security;
alter table public.challenges enable row level security;
alter table public.challenge_participants enable row level security;
alter table public.notifications enable row level security;

create policy "store read" on public.stores for select to authenticated using (id = public.current_store_id());
create policy "store manage" on public.stores for update to authenticated using (id = public.current_store_id() and public.is_manager());

create policy "own profile" on public.profiles for select to authenticated using (id = auth.uid() or (store_id = public.current_store_id() and public.is_manager()));
create policy "own profile update" on public.profiles for update to authenticated using (id = auth.uid());

create policy "own roles" on public.user_roles for select to authenticated using (user_id = auth.uid() or public.is_manager());

create policy "sellers read" on public.sellers for select to authenticated using (store_id = public.current_store_id());
create policy "sellers insert" on public.sellers for insert to authenticated with check (store_id = public.current_store_id() and public.is_manager());
create policy "sellers update" on public.sellers for update to authenticated using (store_id = public.current_store_id() and public.is_manager());
create policy "sellers delete" on public.sellers for delete to authenticated using (store_id = public.current_store_id() and public.is_manager());

do $$
declare t text;
begin
  foreach t in array array['customers','leads','activities','follow_ups','sales','after_sales'] loop
    execute format('create policy "owned select" on public.%I for select to authenticated using (store_id = public.current_store_id() and (public.is_manager() or seller_id = public.current_seller_id()))', t);
    execute format('create policy "owned insert" on public.%I for insert to authenticated with check (store_id = public.current_store_id() and (public.is_manager() or seller_id = public.current_seller_id()))', t);
    execute format('create policy "owned update" on public.%I for update to authenticated using (store_id = public.current_store_id() and (public.is_manager() or seller_id = public.current_seller_id()))', t);
    execute format('create policy "owned delete" on public.%I for delete to authenticated using (store_id = public.current_store_id() and (public.is_manager() or seller_id = public.current_seller_id()))', t);
  end loop;
  foreach t in array array['goals','goal_progress','scoring_rules','missions','challenges','challenge_participants'] loop
    execute format('create policy "store read" on public.%I for select to authenticated using (store_id = public.current_store_id())', t);
    execute format('create policy "manager insert" on public.%I for insert to authenticated with check (store_id = public.current_store_id() and public.is_manager())', t);
    execute format('create policy "manager update" on public.%I for update to authenticated using (store_id = public.current_store_id() and public.is_manager())', t);
    execute format('create policy "manager delete" on public.%I for delete to authenticated using (store_id = public.current_store_id() and public.is_manager())', t);
  end loop;
end $$;

create policy "points read" on public.points for select to authenticated using (store_id = public.current_store_id() and (public.is_manager() or seller_id = public.current_seller_id()));
create policy "achievements read" on public.achievements for select to authenticated using (store_id = public.current_store_id());

create policy "notif read" on public.notifications for select to authenticated using (
  store_id = public.current_store_id() and (
    (audience = 'manager' and public.is_manager()) or (audience = 'seller' and seller_id = public.current_seller_id())
  ));
create policy "notif update" on public.notifications for update to authenticated using (
  store_id = public.current_store_id() and ((audience = 'manager' and public.is_manager()) or seller_id = public.current_seller_id()));
create policy "notif insert" on public.notifications for insert to authenticated with check (store_id = public.current_store_id());

create or replace function public.award_points()
returns trigger language plpgsql security definer set search_path = public as $$
declare pts int; lbl text; has_all boolean;
begin
  if new.seller_id is null then return new; end if;
  if new.points is null then
    select points, label into pts, lbl from public.scoring_rules where store_id = new.store_id and type = new.type;
    pts := coalesce(pts, 0);
    update public.activities set points = pts where id = new.id;
  else
    pts := new.points; lbl := new.type;
  end if;
  if pts > 0 then
    insert into public.points (store_id, seller_id, activity_id, amount, reason, created_at)
    values (new.store_id, new.seller_id, new.id, pts, coalesce(lbl, new.type), new.created_at);
  end if;
  if new.type = 'pos_venda' and new.customer_id is not null then
    select count(distinct type) = 3 into has_all from public.activities
      where customer_id = new.customer_id and seller_id = new.seller_id and type in ('prospeccao','follow_up','venda');
    if has_all and not exists (select 1 from public.points p join public.activities a on a.id = p.activity_id
         where p.reason = 'CICLO COMPLETO' and a.customer_id = new.customer_id) then
      insert into public.points (store_id, seller_id, activity_id, amount, reason, created_at)
      values (new.store_id, new.seller_id, new.id, 100, 'CICLO COMPLETO', new.created_at);
    end if;
  end if;
  return new;
end $$;
create trigger trg_award_points after insert on public.activities for each row execute function public.award_points();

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
    coalesce((select sum(amount) from sales x where x.seller_id = s.id and x.sold_at >= date_trunc('month', now())),0),
    (select count(*) from activities a where a.seller_id = s.id and a.type='prospeccao' and a.created_at >= date_trunc('day', now())),
    (select max(created_at) from activities a where a.seller_id = s.id and a.type='prospeccao')
  from sellers s where s.store_id = public.current_store_id() and s.active
$$;

create or replace function public.seller_total_points(_seller uuid)
returns bigint language sql stable security definer set search_path = public as $$
  select coalesce(sum(amount),0)::bigint from points where seller_id = _seller and store_id = public.current_store_id()
$$;

create or replace function public.challenge_progress(_challenge uuid)
returns table (seller_id uuid, name text, avatar_color text, progress bigint)
language sql stable security definer set search_path = public as $$
  select s.id, s.name, s.avatar_color,
    (select count(*) from activities a where a.seller_id = s.id and a.type = c.metric
       and a.created_at >= c.start_date and a.created_at < c.end_date + 1)
  from challenges c join sellers s on s.store_id = c.store_id and s.active
  where c.id = _challenge and c.store_id = public.current_store_id()
  order by 4 desc
$$;

grant execute on function public.team_ranking(timestamptz), public.seller_total_points(uuid), public.challenge_progress(uuid),
  public.is_manager(), public.current_store_id(), public.current_seller_id(), public.has_role(uuid, public.app_role) to authenticated;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare _store uuid := '00000000-0000-0000-0000-000000000001'; _seller uuid; _name text;
begin
  _name := coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1));
  insert into public.profiles (id, full_name, store_id) values (new.id, _name, _store);
  if not exists (select 1 from public.user_roles where role = 'gerente') then
    insert into public.user_roles (user_id, role) values (new.id, 'gerente');
  else
    insert into public.user_roles (user_id, role) values (new.id, 'vendedor');
    select id into _seller from public.sellers where store_id = _store and user_id is null order by created_at, name limit 1;
    if _seller is not null then
      update public.sellers set user_id = new.id where id = _seller;
    else
      insert into public.sellers (store_id, user_id, name) values (_store, new.id, _name);
    end if;
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

insert into public.stores (id, name, city, monthly_goal, working_days, min_daily_prospects)
values ('00000000-0000-0000-0000-000000000001', 'TIM Loja Centro (Demo)', 'São Paulo', 190000, 25, 20);

insert into public.scoring_rules (store_id, type, label, points) values
('00000000-0000-0000-0000-000000000001','prospeccao','Cadastrar lead',5),
('00000000-0000-0000-0000-000000000001','primeiro_contato','Primeiro contato',10),
('00000000-0000-0000-0000-000000000001','follow_up','Follow-up',10),
('00000000-0000-0000-0000-000000000001','agendamento','Agendar atendimento',20),
('00000000-0000-0000-0000-000000000001','venda','Venda da prospecção',50),
('00000000-0000-0000-0000-000000000001','pos_venda','Pós-venda',15),
('00000000-0000-0000-0000-000000000001','indicacao','Gerar indicação',20),
('00000000-0000-0000-0000-000000000001','recuperacao','Recuperar cliente antigo',30);

insert into public.missions (store_id, type, label, target, points) values
('00000000-0000-0000-0000-000000000001','prospeccao','Fazer 20 prospecções',20,30),
('00000000-0000-0000-0000-000000000001','follow_up','Realizar 5 follow-ups',5,20),
('00000000-0000-0000-0000-000000000001','pos_venda','Fazer 3 pós-vendas',3,20),
('00000000-0000-0000-0000-000000000001','recuperacao','Recuperar 2 clientes antigos',2,25),
('00000000-0000-0000-0000-000000000001','indicacao','Gerar 1 indicação',1,15);

insert into public.sellers (id, store_id, name, avatar_color, monthly_goal, created_at) values
('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000000001','Douglas Martins','#0033A0',25000, now() - interval '5 day'),
('00000000-0000-0000-0000-0000000000a2','00000000-0000-0000-0000-000000000001','Thayna Rocha','#E4002B',25000, now() - interval '4 day'),
('00000000-0000-0000-0000-0000000000a3','00000000-0000-0000-0000-000000000001','Felipe Andrade','#00A3E0',25000, now() - interval '3 day'),
('00000000-0000-0000-0000-0000000000a4','00000000-0000-0000-0000-000000000001','Arthur Lima','#1F2937',22000, now() - interval '2 day'),
('00000000-0000-0000-0000-0000000000a5','00000000-0000-0000-0000-000000000001','Bianca Souza','#7C3AED',20000, now() - interval '1 day');

insert into public.goals (store_id, seller_id, type, target)
select '00000000-0000-0000-0000-000000000001', id, 'faturamento', monthly_goal from public.sellers;
insert into public.goals (store_id, type, target) values
('00000000-0000-0000-0000-000000000001','faturamento',190000),
('00000000-0000-0000-0000-000000000001','aparelhos',80),
('00000000-0000-0000-0000-000000000001','seguros',40),
('00000000-0000-0000-0000-000000000001','controle',120),
('00000000-0000-0000-0000-000000000001','pos_pago',60),
('00000000-0000-0000-0000-000000000001','acessorios',90),
('00000000-0000-0000-0000-000000000001','upgrade',45),
('00000000-0000-0000-0000-000000000001','prospeccao',2500),
('00000000-0000-0000-0000-000000000001','pos_venda',300);

do $$
declare
  fn text[] := array['Carlos','Ana','João','Mariana','Pedro','Juliana','Rafael','Camila','Lucas','Fernanda','Bruno','Patrícia','Gustavo','Larissa','Diego','Renata','Thiago','Aline','Marcelo','Beatriz'];
  ln text[] := array['Silva','Oliveira','Santos','Pereira','Costa','Almeida','Ribeiro','Carvalho','Gomes','Barbosa','Moreira','Teixeira'];
  cities text[] := array['São Paulo','Guarulhos','Osasco','Santo André','São Bernardo'];
  interests text[] := array['linha_nova','portabilidade','controle','pos_pago','familia','aparelho','upgrade','acessorios','seguro','internet'];
  origins text[] := array['whatsapp','ligacao','presencial','instagram','cliente_antigo','indicacao'];
  statuses text[] := array['novo_lead','primeiro_contato','interessado','proposta_enviada','follow_up','venda_realizada','sem_interesse','perdido','interessado','follow_up','venda_realizada','proposta_enviada'];
  products text[] := array['Galaxy S26','iPhone 17','Moto G86','TIM Black Família','TIM Controle Smart','Fone JBL Tune','Seguro Celular','Upgrade Pós 50GB','TIM Ultrafibra'];
  cats text[] := array['aparelho','aparelho','aparelho','pos_pago','controle','acessorios','seguro','upgrade','internet'];
  sids uuid[] := array['00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000a2','00000000-0000-0000-0000-0000000000a3','00000000-0000-0000-0000-0000000000a4','00000000-0000-0000-0000-0000000000a5']::uuid[];
  weights numeric[] := array[1.0, 0.92, 0.8, 0.6, 0.3];
  st uuid := '00000000-0000-0000-0000-000000000001';
  i int; d int; k int; n int; s int; r numeric; cid uuid; lid uuid; t text; ts timestamptz; p int; ph text;
begin
  perform setseed(0.4242);
  for i in 1..90 loop
    s := ((i - 1) % 5) + 1;
    ph := '(11) 9' || lpad((floor(random()*90000000)+10000000)::text, 8, '0');
    insert into public.customers (store_id, seller_id, name, phone, whatsapp, city, interest, status, birth_date, last_contact, next_contact, created_at)
    values (st, sids[s], fn[1 + floor(random()*20)::int] || ' ' || ln[1 + floor(random()*12)::int], ph, ph,
      cities[1 + floor(random()*5)::int], interests[1 + floor(random()*10)::int], statuses[1 + floor(random()*12)::int],
      date '1970-01-01' + (floor(random()*12000))::int,
      now() - (random()*10) * interval '1 day', now() + (random()*5 - 1) * interval '1 day',
      now() - (5 + random()*25) * interval '1 day')
    returning id into cid;
    insert into public.leads (store_id, seller_id, customer_id, origin, interest, status, value, next_contact, created_at)
    select st, sids[s], cid, origins[1 + floor(random()*6)::int], c.interest, c.status, round((150 + random()*3200)::numeric, 0), c.next_contact, c.created_at
    from public.customers c where c.id = cid
    returning id into lid;
    if (select status from public.leads where id = lid) in ('interessado','proposta_enviada','follow_up','primeiro_contato') then
      insert into public.follow_ups (store_id, seller_id, lead_id, customer_id, due_at, done)
      values (st, sids[s], lid, cid, date_trunc('day', now()) + interval '9 hour' + (floor(random()*4) - 1) * interval '1 day' + random()*interval '9 hour', false);
    end if;
  end loop;

  for d in 0..29 loop
    for s in 1..5 loop
      if s = 5 and d < 3 then continue; end if;
      if extract(dow from now() - d * interval '1 day') = 0 then continue; end if;
      n := floor(weights[s] * (14 + random()*10));
      if d = 0 then n := floor(n * 0.6); end if;
      for k in 1..n loop
        r := random();
        t := case when r < 0.55 then 'prospeccao' when r < 0.68 then 'primeiro_contato' when r < 0.82 then 'follow_up'
          when r < 0.86 then 'agendamento' when r < 0.905 then 'venda' when r < 0.96 then 'pos_venda'
          when r < 0.985 then 'indicacao' else 'recuperacao' end;
        ts := least(date_trunc('day', now()) - d * interval '1 day' + interval '9 hour' + random() * interval '10 hour', now() - interval '2 minute');
        select id into cid from public.customers where seller_id = sids[s] order by random() limit 1;
        insert into public.activities (store_id, seller_id, customer_id, type, channel, result, created_at)
        values (st, sids[s], cid, t, origins[1 + floor(random()*6)::int], 'registrado', ts);
        if t = 'venda' then
          p := 1 + floor(random()*9)::int;
          insert into public.sales (store_id, seller_id, customer_id, product, category, amount, from_prospection, sold_at)
          values (st, sids[s], cid, products[p], cats[p], round((case when cats[p]='aparelho' then 1200 + random()*3800 else 90 + random()*600 end)::numeric, 0), random() < 0.85, ts);
        end if;
      end loop;
    end loop;
  end loop;

  insert into public.after_sales (store_id, seller_id, customer_id, sale_id, due_at, done_at, outcome)
  select store_id, seller_id, customer_id, id, sold_at + interval '7 day',
    case when sold_at + interval '7 day' < now() - interval '1 day' and random() < 0.7 then sold_at + interval '7 day' + interval '3 hour' end,
    null
  from public.sales;
  update public.after_sales set outcome = (array['satisfeito','duvida','interesse_acessorio','indicacao','nova_oportunidade'])[1 + floor(random()*5)::int]
  where done_at is not null;
end $$;

insert into public.challenges (store_id, name, description, start_date, end_date, metric, target, reward_points) values
('00000000-0000-0000-0000-000000000001','🔥 Desafio da Semana','Quem fizer mais prospecções entre segunda e sábado', date_trunc('week', now())::date, (date_trunc('week', now()) + interval '5 day')::date, 'prospeccao', 100, 500),
('00000000-0000-0000-0000-000000000001','💙 Rei do Pós-venda','Mais pós-vendas realizados no mês', date_trunc('month', now())::date, (date_trunc('month', now()) + interval '1 month - 1 day')::date, 'pos_venda', 30, 300);

insert into public.challenge_participants (store_id, challenge_id, seller_id)
select c.store_id, c.id, s.id from public.challenges c cross join public.sellers s;

insert into public.notifications (store_id, seller_id, audience, icon, title, created_at) values
('00000000-0000-0000-0000-000000000001', null, 'manager', 'alert', 'Bianca Souza está há 3 dias sem registrar prospecções.', now() - interval '1 hour'),
('00000000-0000-0000-0000-000000000001', null, 'manager', 'trophy', 'Douglas assumiu a liderança do Desafio da Semana.', now() - interval '3 hour'),
('00000000-0000-0000-0000-000000000001', null, 'manager', 'target', 'A loja passou de 60% da meta mensal.', now() - interval '1 day');
insert into public.notifications (store_id, seller_id, audience, icon, title, created_at)
select '00000000-0000-0000-0000-000000000001', s.id, 'seller', v.icon, v.title, now() - v.ago
from public.sellers s cross join (values
  ('bell','Você tem follow-ups para hoje. Não deixe esfriar!', interval '20 minute'),
  ('target','Parabéns! Você passou de 70% da sua meta.', interval '2 hour'),
  ('trophy','Você subiu de posição no ranking.', interval '5 hour'),
  ('heart','Há clientes aguardando pós-venda hoje.', interval '1 day')
) as v(icon, title, ago);

begin;

create extension if not exists pg_cron;
create extension if not exists pg_net;

create table public.push_inscricoes (
  usuario uuid not null references auth.users(id) on delete cascade,
  empresa uuid not null references public.empresas(id) on delete cascade,
  endpoint text not null check (length(endpoint) between 9 and 2048),
  chaves jsonb not null check (
    (jsonb_typeof(chaves) = 'object'
      and chaves->>'p256dh' ~ '^[A-Za-z0-9_-]{87}$'
      and chaves->>'auth' ~ '^[A-Za-z0-9_-]{22}$') is true
  ),
  horario time not null default '18:00' check (horario < '24:00'),
  ligado boolean not null default true,
  atualizado_em timestamptz not null default now(),
  primary key (usuario, endpoint)
);
alter table public.push_inscricoes enable row level security;
revoke all on public.push_inscricoes from anon, authenticated;
grant select, insert, update, delete on public.push_inscricoes to authenticated, service_role;
create policy push_proprio on public.push_inscricoes for all to authenticated
  using (usuario = (select auth.uid()) and empresa = (select public.minha_empresa()))
  with check (usuario = (select auth.uid()) and empresa = (select public.minha_empresa()));

-- Uma reserva por pessoa e dia, mesmo quando há vários aparelhos ou chamadas simultâneas.
create table public.push_envios (
  usuario uuid not null references auth.users(id) on delete cascade,
  dia date not null,
  primary key (usuario, dia)
);
alter table public.push_envios enable row level security;
revoke all on public.push_envios from anon, authenticated;

create function public.reservar_lembretes() returns table (
  usuario uuid, endpoint text, chaves jsonb, quantidade bigint, total bigint
)
language sql security definer set search_path = '' as $$
  with relogio as (
    select now() at time zone 'America/Sao_Paulo' as agora
  ), aparelhos as (
    select distinct on (p.usuario) p.usuario, p.empresa, p.endpoint, p.chaves, p.horario
    from public.push_inscricoes p
    join public.socios s on s.usuario_id = p.usuario and s.empresa_id = p.empresa
    where p.ligado
    order by p.usuario, p.atualizado_em desc, p.endpoint
  ), candidatos as (
    select a.*, horario.inicio::date as dia, r.agora::date as hoje
    from aparelhos a cross join relogio r
    cross join lateral (
      select (r.agora::date - (r.agora::time < a.horario)::int) + a.horario as inicio
    ) horario
    where r.agora < horario.inicio + interval '15 minutes'
  ), reservados as (
    insert into public.push_envios (usuario, dia)
    select c.usuario, c.dia from candidatos c
    on conflict do nothing
    returning push_envios.usuario, push_envios.dia
  )
  select c.usuario, c.endpoint, c.chaves, v.quantidade, v.total
  from candidatos c
  join reservados r using (usuario, dia)
  cross join lateral (
    select count(*) as quantidade, coalesce(sum(itens.valor), 0)::bigint as total
    from (
      select l.valor
      from public.lancamentos l
      where l.empresa_id = c.empresa and l.data between c.hoje and c.hoje + 1
        and (l.previsto or l.data > c.hoje)
      union all
      select f.valor
      from public.contas_fixas f
      cross join generate_series(0, 1) as deslocamento(dias)
      cross join lateral (
        select c.hoje + deslocamento.dias as data, to_char(c.hoje + deslocamento.dias, 'YYYY-MM') as mes
      ) d
      where f.empresa_id = c.empresa and d.mes >= f.inicio and (f.fim is null or d.mes <= f.fim)
        and d.data = public.dia_no_mes(d.mes, f.dia)
        and not exists (
          select 1 from public.contas_fixas_meses m where m.fixa_id = f.id and m.mes = d.mes
        )
    ) itens
  ) v;
$$;
revoke all on function public.reservar_lembretes() from public, anon, authenticated;
grant execute on function public.reservar_lembretes() to service_role;
commit;

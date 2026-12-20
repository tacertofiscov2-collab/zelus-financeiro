-- Migração 002 (20/12/2026): meta do mês e contas fixas. Já está somada ao schema.sql.
-- Rodar uma vez no SQL Editor do projeto zelus-financeiro. Depois, rodar supabase/teste-regras.sql.

-- Meta do mês: vale para todos os meses até ser trocada. Os dois podem trocar (como o nome e o saldo inicial).
alter table public.empresas add column meta_mensal bigint check (meta_mensal is null or (meta_mensal > 0 and meta_mensal <= 99999999999));
grant update (meta_mensal) on public.empresas to authenticated;

-- Contas fixas: o que se repete todo mês. Sempre saída. Só quem cadastrou altera ou encerra.
create table public.contas_fixas (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  socio_id uuid not null references public.socios(id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 60),
  valor bigint not null check (valor > 0 and valor <= 99999999999),
  categoria text check (char_length(categoria) <= 40),
  dia smallint not null check (dia between 1 and 31),
  inicio text not null check (inicio ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  fim text check (fim ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  valor_varia boolean not null default false,
  lancar_sozinho boolean not null default true,
  criado_em timestamptz not null default now(),
  editado_em timestamptz
);
create index contas_fixas_empresa on public.contas_fixas (empresa_id);

-- Um registro por conta e por mês (lançada ou pulada). A chave impede lançar duas vezes quando os dois
-- celulares abrem ao mesmo tempo e impede que um lançamento apagado ou um mês pulado volte.
-- lancamento_id não é chave estrangeira de propósito: apagar o lançamento não apaga o registro.
create table public.contas_fixas_meses (
  fixa_id uuid not null references public.contas_fixas(id) on delete cascade,
  mes text not null check (mes ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  situacao text not null check (situacao in ('lancada', 'pulada')),
  lancamento_id uuid,
  socio_id uuid not null references public.socios(id) on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (fixa_id, mes)
);
create index contas_fixas_meses_empresa on public.contas_fixas_meses (empresa_id);

-- Lançamento que veio de uma conta fixa (a marca "Fixa" na lista) e qual mês ele pagou.
alter table public.lancamentos add column fixa_id uuid references public.contas_fixas(id) on delete set null;
alter table public.lancamentos add column fixa_mes text check (fixa_mes ~ '^\d{4}-(0[1-9]|1[0-2])$');
alter table public.lancamentos drop constraint lancamentos_origem_check;
alter table public.lancamentos add constraint lancamentos_origem_check check (origem in ('manual', 'extrato', 'fixa'));

alter table public.contas_fixas enable row level security;
alter table public.contas_fixas_meses enable row level security;

create policy contas_fixas_ver on public.contas_fixas for select to authenticated
  using (empresa_id = (select public.minha_empresa()));
create policy contas_fixas_cadastrar on public.contas_fixas for insert to authenticated
  with check (empresa_id = (select public.minha_empresa()) and socio_id = (select public.meu_socio()));
create policy contas_fixas_editar_a_minha on public.contas_fixas for update to authenticated
  using (socio_id = (select public.meu_socio()))
  with check (socio_id = (select public.meu_socio()) and empresa_id = (select public.minha_empresa()));

create policy contas_fixas_meses_ver on public.contas_fixas_meses for select to authenticated
  using (empresa_id = (select public.minha_empresa()));

-- Desfazer a exclusão de um lançamento de conta fixa: só entra de volta se o registro do mês aponta para ele.
drop policy lancamentos_lancar on public.lancamentos;
create policy lancamentos_lancar on public.lancamentos for insert to authenticated
  with check (
    empresa_id = (select public.minha_empresa()) and socio_id = (select public.meu_socio())
    and (fixa_id is null or exists (
      select 1 from public.contas_fixas_meses m
      where m.fixa_id = lancamentos.fixa_id and m.mes = lancamentos.fixa_mes and m.lancamento_id = lancamentos.id
    ))
  );

-- GRANT abre a porta; a POLICY diz quem passa. Não há delete: conta fixa se encerra (fim).
revoke all on public.contas_fixas, public.contas_fixas_meses from anon, authenticated;
grant select on public.contas_fixas, public.contas_fixas_meses to authenticated;
grant insert (id, empresa_id, socio_id, nome, valor, categoria, dia, inicio, fim, valor_varia, lancar_sozinho) on public.contas_fixas to authenticated;
grant update (nome, valor, categoria, dia, fim, valor_varia, lancar_sozinho, editado_em) on public.contas_fixas to authenticated;
grant insert (fixa_id, fixa_mes) on public.lancamentos to authenticated;

-- Dia do mês como data: 29, 30 ou 31 em mês mais curto cai no último dia.
create function public.dia_no_mes(p_mes text, p_dia int) returns date
language sql stable set search_path = '' as $$
  select least(
    to_date(p_mes || '-01', 'YYYY-MM-DD') + (p_dia - 1),
    (to_date(p_mes || '-01', 'YYYY-MM-DD') + interval '1 month' - interval '1 day')::date
  )
$$;

-- Lança as contas fixas que venceram (com "lançar sozinho") da empresa de quem chama, no nome de quem
-- cadastrou. Chamada ao abrir o app e ao voltar para ele. O registro do mês vem primeiro: se o outro
-- celular já registrou, não faz nada (lançamento em dobro é impossível pela chave primária).
create function public.gerar_contas_fixas() returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_empresa uuid := public.minha_empresa();
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_mes_atual text := to_char(v_hoje, 'YYYY-MM');
  c record; v_mes text; v_ate text; v_dia date; v_id uuid; v_total int := 0;
begin
  if v_empresa is null then return 0; end if;
  for c in select * from public.contas_fixas where empresa_id = v_empresa and lancar_sozinho loop
    v_mes := c.inicio;
    v_ate := least(coalesce(c.fim, v_mes_atual), v_mes_atual);
    while v_mes <= v_ate loop
      v_dia := public.dia_no_mes(v_mes, c.dia);
      if v_dia <= v_hoje then
        v_id := gen_random_uuid();
        insert into public.contas_fixas_meses (fixa_id, mes, empresa_id, situacao, lancamento_id, socio_id)
          values (c.id, v_mes, v_empresa, 'lancada', v_id, c.socio_id)
          on conflict do nothing;
        if found then
          insert into public.lancamentos (id, empresa_id, socio_id, tipo, valor, categoria, descricao, data, previsto, origem, fixa_id, fixa_mes)
            values (v_id, v_empresa, c.socio_id, 'saida', c.valor, c.categoria, c.nome, v_dia, false, 'fixa', c.id, v_mes);
          v_total := v_total + 1;
        end if;
      end if;
      v_mes := to_char(to_date(v_mes || '-01', 'YYYY-MM-DD') + interval '1 month', 'YYYY-MM');
    end loop;
  end loop;
  return v_total;
end $$;

-- Marcar como paga (com o valor confirmado ou trocado). Qualquer um dos dois; a saída fica no nome de quem marcou.
create function public.pagar_conta_fixa(p_fixa uuid, p_mes text, p_valor bigint, p_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_empresa uuid := public.minha_empresa();
  v_socio uuid := public.meu_socio();
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  c record;
begin
  if v_socio is null then raise exception 'sem_permissao'; end if;
  select * into c from public.contas_fixas where id = p_fixa and empresa_id = v_empresa;
  if c.id is null then raise exception 'sem_permissao'; end if;
  if p_valor is null or p_valor <= 0 or p_valor > 99999999999 then raise exception 'valor_invalido'; end if;
  if p_mes !~ '^\d{4}-(0[1-9]|1[0-2])$' or p_mes < c.inicio or (c.fim is not null and p_mes > c.fim) then raise exception 'mes_invalido'; end if;
  insert into public.contas_fixas_meses (fixa_id, mes, empresa_id, situacao, lancamento_id, socio_id)
    values (p_fixa, p_mes, v_empresa, 'lancada', p_id, v_socio)
    on conflict do nothing;
  if not found then raise exception 'ja_lancada'; end if;
  insert into public.lancamentos (id, empresa_id, socio_id, tipo, valor, categoria, descricao, data, previsto, origem, fixa_id, fixa_mes)
    values (p_id, v_empresa, v_socio, 'saida', p_valor, c.categoria, c.nome, v_hoje, false, 'manual', p_fixa, p_mes);
  return p_id;
end $$;

-- "Não paguei este mês": só quem cadastrou. O mês pulado não volta.
create function public.pular_conta_fixa(p_fixa uuid, p_mes text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_socio uuid := public.meu_socio(); c record;
begin
  if v_socio is null then raise exception 'sem_permissao'; end if;
  select * into c from public.contas_fixas where id = p_fixa and socio_id = v_socio;
  if c.id is null then raise exception 'sem_permissao'; end if;
  if p_mes !~ '^\d{4}-(0[1-9]|1[0-2])$' or p_mes < c.inicio or (c.fim is not null and p_mes > c.fim) then raise exception 'mes_invalido'; end if;
  insert into public.contas_fixas_meses (fixa_id, mes, empresa_id, situacao, lancamento_id, socio_id)
    values (p_fixa, p_mes, c.empresa_id, 'pulada', null, v_socio)
    on conflict do nothing;
  if not found then raise exception 'ja_lancada'; end if;
end $$;

revoke execute on function public.dia_no_mes(text, int), public.gerar_contas_fixas(),
  public.pagar_conta_fixa(uuid, text, bigint, uuid), public.pular_conta_fixa(uuid, text) from public, anon;
grant execute on function public.gerar_contas_fixas(),
  public.pagar_conta_fixa(uuid, text, bigint, uuid), public.pular_conta_fixa(uuid, text) to authenticated;

-- O que um lança aparece na hora no celular do outro (contas fixas também).
alter publication supabase_realtime add table public.contas_fixas, public.contas_fixas_meses;

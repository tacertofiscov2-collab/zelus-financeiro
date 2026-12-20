-- Zelus Financeiro — banco no Supabase.
-- Cada sócio tem a própria conta (auth.users). A empresa tem até dois sócios.
-- Regras: cada sócio vê só a própria empresa; lança só no próprio nome; altera e exclui só o que ele lançou.
-- Contas fixas (migração 002): só quem cadastrou altera ou encerra; o registro do mês impede lançar duas vezes.
-- Clientes e meta com prazo (migração 003): os dois criam, renomeiam e concluem clientes; o cliente é da mesma empresa do lançamento.

create table public.empresas (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(nome) between 1 and 80),
  saldo_inicial bigint check (saldo_inicial is null or saldo_inicial >= 0),
  saldo_inicial_data date,
  codigo_convite text not null unique default upper(substr(md5(gen_random_uuid()::text), 1, 8)),
  -- Meta com prazo: valor, dia em que foi criada e fim do prazo (último dia de um mês). Tudo ou nada.
  meta_valor bigint,
  meta_inicio date,
  meta_fim date,
  criado_em timestamptz not null default now(),
  constraint empresas_meta_completa check (
    (meta_valor is null and meta_inicio is null and meta_fim is null)
    or (meta_valor is not null and meta_inicio is not null and meta_fim is not null
        and meta_valor > 0 and meta_valor <= 99999999999 and meta_fim >= meta_inicio
        and meta_fim = (date_trunc('month', meta_fim) + interval '1 month - 1 day')::date)
  )
);

create table public.socios (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  usuario_id uuid not null unique references auth.users(id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 60),
  funcao text not null default '' check (char_length(funcao) <= 80),
  ordem smallint not null default 1,
  criado_em timestamptz not null default now()
);
create index socios_empresa on public.socios (empresa_id);

create table public.lancamentos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  socio_id uuid not null references public.socios(id) on delete cascade,
  tipo text not null check (tipo in ('entrada', 'saida')),
  valor bigint not null check (valor > 0 and valor <= 99999999999),
  categoria text check (char_length(categoria) <= 40),
  descricao text not null default '' check (char_length(descricao) <= 140),
  data date not null,
  previsto boolean not null default false,
  origem text not null default 'manual' check (origem in ('manual', 'extrato', 'fixa')),
  criado_em timestamptz not null default now(),
  editado_em timestamptz,
  fixa_id uuid, -- referência para contas_fixas (criada abaixo)
  fixa_mes text check (fixa_mes ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  cliente_id uuid -- referência para clientes (criada abaixo); sem cliente = da marcenaria
);
create index lancamentos_empresa_data on public.lancamentos (empresa_id, data);
create index lancamentos_socio on public.lancamentos (socio_id);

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

alter table public.lancamentos add constraint lancamentos_fixa_id_fkey foreign key (fixa_id) references public.contas_fixas(id) on delete set null;

-- Clientes: para saber quanto cada serviço deu de lucro.
create table public.clientes (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  socio_id uuid not null references public.socios(id) on delete cascade, -- quem criou
  nome text not null check (char_length(btrim(nome)) between 1 and 60),
  criado_em timestamptz not null default now(),
  concluido_em timestamptz,
  unique (id, empresa_id)
);
create index clientes_empresa on public.clientes (empresa_id);

-- A chave com a empresa garante que o cliente é da mesma empresa do lançamento; apagar o cliente deixa o lançamento sem cliente.
alter table public.lancamentos add constraint lancamentos_cliente_fkey
  foreign key (cliente_id, empresa_id) references public.clientes (id, empresa_id) on delete set null (cliente_id);
create index lancamentos_cliente on public.lancamentos (cliente_id);

-- Quem sou eu na empresa (usado pelas regras abaixo).
create function public.meu_socio() returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.socios where usuario_id = (select auth.uid())
$$;

create function public.minha_empresa() returns uuid
language sql stable security definer set search_path = '' as $$
  select empresa_id from public.socios where usuario_id = (select auth.uid())
$$;

alter table public.empresas enable row level security;
alter table public.socios enable row level security;
alter table public.lancamentos enable row level security;
alter table public.contas_fixas enable row level security;
alter table public.contas_fixas_meses enable row level security;
alter table public.clientes enable row level security;

create policy empresas_ver on public.empresas for select to authenticated
  using (id = (select public.minha_empresa()));
create policy empresas_editar on public.empresas for update to authenticated
  using (id = (select public.minha_empresa())) with check (id = (select public.minha_empresa()));

create policy socios_ver on public.socios for select to authenticated
  using (empresa_id = (select public.minha_empresa()));
create policy socios_editar_o_meu on public.socios for update to authenticated
  using (usuario_id = (select auth.uid())) with check (usuario_id = (select auth.uid()));

create policy lancamentos_ver on public.lancamentos for select to authenticated
  using (empresa_id = (select public.minha_empresa()));
-- Lançamento de conta fixa só entra de volta (desfazer) se o registro do mês aponta para ele.
create policy lancamentos_lancar on public.lancamentos for insert to authenticated
  with check (
    empresa_id = (select public.minha_empresa()) and socio_id = (select public.meu_socio())
    and (fixa_id is null or exists (
      select 1 from public.contas_fixas_meses m
      where m.fixa_id = lancamentos.fixa_id and m.mes = lancamentos.fixa_mes and m.lancamento_id = lancamentos.id
    ))
  );
create policy lancamentos_editar_o_meu on public.lancamentos for update to authenticated
  using (socio_id = (select public.meu_socio()))
  with check (socio_id = (select public.meu_socio()) and empresa_id = (select public.minha_empresa()));
create policy lancamentos_excluir_o_meu on public.lancamentos for delete to authenticated
  using (socio_id = (select public.meu_socio()));

create policy contas_fixas_ver on public.contas_fixas for select to authenticated
  using (empresa_id = (select public.minha_empresa()));
create policy contas_fixas_cadastrar on public.contas_fixas for insert to authenticated
  with check (empresa_id = (select public.minha_empresa()) and socio_id = (select public.meu_socio()));
create policy contas_fixas_editar_a_minha on public.contas_fixas for update to authenticated
  using (socio_id = (select public.meu_socio()))
  with check (socio_id = (select public.meu_socio()) and empresa_id = (select public.minha_empresa()));

create policy contas_fixas_meses_ver on public.contas_fixas_meses for select to authenticated
  using (empresa_id = (select public.minha_empresa()));

create policy clientes_ver on public.clientes for select to authenticated
  using (empresa_id = (select public.minha_empresa()));
create policy clientes_criar on public.clientes for insert to authenticated
  with check (empresa_id = (select public.minha_empresa()) and socio_id = (select public.meu_socio()));
create policy clientes_editar on public.clientes for update to authenticated
  using (empresa_id = (select public.minha_empresa())) with check (empresa_id = (select public.minha_empresa()));


-- GRANT abre a porta; a POLICY diz quem passa. Só as colunas que o app muda.
revoke all on public.empresas, public.socios, public.lancamentos from anon, authenticated;
grant select on public.empresas to authenticated;
grant update (nome, saldo_inicial, saldo_inicial_data, meta_valor, meta_inicio, meta_fim) on public.empresas to authenticated;
grant select on public.socios to authenticated;
grant update (nome, funcao) on public.socios to authenticated;
grant select, delete on public.lancamentos to authenticated;
grant insert (id, empresa_id, socio_id, tipo, valor, categoria, descricao, data, previsto, origem, fixa_id, fixa_mes, cliente_id) on public.lancamentos to authenticated;
grant update (tipo, valor, categoria, descricao, data, previsto, editado_em, cliente_id) on public.lancamentos to authenticated;
revoke all on public.contas_fixas, public.contas_fixas_meses from anon, authenticated;
grant select on public.contas_fixas, public.contas_fixas_meses to authenticated;
grant insert (id, empresa_id, socio_id, nome, valor, categoria, dia, inicio, fim, valor_varia, lancar_sozinho) on public.contas_fixas to authenticated;
grant update (nome, valor, categoria, dia, fim, valor_varia, lancar_sozinho, editado_em) on public.contas_fixas to authenticated;
revoke all on public.clientes from anon, authenticated;
grant select on public.clientes to authenticated;
grant insert (id, empresa_id, socio_id, nome) on public.clientes to authenticated;
grant update (nome, concluido_em) on public.clientes to authenticated;

-- Criar a empresa (quem chega primeiro) e entrar nela pelo convite (o segundo sócio).
create function public.criar_empresa(p_empresa text, p_nome text, p_funcao text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_empresa uuid;
begin
  if (select auth.uid()) is null then raise exception 'sem_login'; end if;
  if exists (select 1 from public.socios where usuario_id = (select auth.uid())) then raise exception 'ja_tem_empresa'; end if;
  insert into public.empresas (nome) values (trim(p_empresa)) returning id into v_empresa;
  insert into public.socios (empresa_id, usuario_id, nome, funcao, ordem)
    values (v_empresa, (select auth.uid()), trim(p_nome), trim(coalesce(p_funcao, '')), 1);
  return v_empresa;
end $$;

create function public.ver_convite(p_codigo text) returns table (empresa text, socio text)
language sql stable security definer set search_path = '' as $$
  select e.nome,
         (select s.nome from public.socios s where s.empresa_id = e.id order by s.ordem, s.criado_em limit 1)
  from public.empresas e
  where e.codigo_convite = upper(trim(p_codigo))
    and (select count(*) from public.socios s where s.empresa_id = e.id) < 2
$$;

create function public.entrar_na_empresa(p_codigo text, p_nome text, p_funcao text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_empresa uuid; v_total int;
begin
  if (select auth.uid()) is null then raise exception 'sem_login'; end if;
  if exists (select 1 from public.socios where usuario_id = (select auth.uid())) then raise exception 'ja_tem_empresa'; end if;
  select id into v_empresa from public.empresas where codigo_convite = upper(trim(p_codigo)) for update;
  if v_empresa is null then raise exception 'convite_invalido'; end if;
  select count(*) into v_total from public.socios where empresa_id = v_empresa;
  if v_total >= 2 then raise exception 'empresa_completa'; end if;
  insert into public.socios (empresa_id, usuario_id, nome, funcao, ordem)
    values (v_empresa, (select auth.uid()), trim(p_nome), trim(coalesce(p_funcao, '')), v_total + 1);
  return v_empresa;
end $$;

revoke execute on function public.meu_socio(), public.minha_empresa(),
  public.criar_empresa(text, text, text), public.ver_convite(text), public.entrar_na_empresa(text, text, text)
  from public, anon;
grant execute on function public.meu_socio(), public.minha_empresa(),
  public.criar_empresa(text, text, text), public.entrar_na_empresa(text, text, text) to authenticated;
grant execute on function public.ver_convite(text) to anon, authenticated;

-- Contas fixas: gerar no dia, pagar e pular o mês.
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

-- O que um sócio lança aparece na hora no celular do outro.
alter publication supabase_realtime add table public.lancamentos, public.socios, public.empresas, public.contas_fixas, public.contas_fixas_meses, public.clientes;

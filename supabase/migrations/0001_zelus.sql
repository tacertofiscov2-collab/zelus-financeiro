-- Zelus Financeiro — esquema inicial.
-- Valores sempre em centavos (integer). Datas em date (fuso America/Sao_Paulo no app).

create extension if not exists pgcrypto;

-- ===== Tabelas =====

create table public.empresas (
  id uuid primary key default gen_random_uuid(),
  nome text not null default 'Zelus Planejados',
  saldo_inicial_centavos bigint not null default 0,
  created_at timestamptz not null default now()
);

create table public.membros (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  user_id uuid not null unique references auth.users(id) on delete cascade,
  nome text not null,
  participacao_pct numeric(5,2) check (participacao_pct is null or (participacao_pct >= 0 and participacao_pct <= 100)),
  created_at timestamptz not null default now()
);
create index on public.membros (empresa_id);

create table public.convites (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  codigo text not null unique,
  criado_por uuid not null references public.membros(id) on delete cascade,
  usado_por uuid references public.membros(id) on delete set null,
  expira_em timestamptz not null default now() + interval '7 days',
  created_at timestamptz not null default now()
);

create table public.categorias (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  nome text not null,
  tipo text not null check (tipo in ('gasto', 'entrada')),
  ordem int not null default 0,
  ativa boolean not null default true
);
create index on public.categorias (empresa_id);

create table public.obras (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  titulo text not null check (length(trim(titulo)) > 0),
  cliente_nome text,
  cliente_telefone text,
  valor_total_centavos bigint check (valor_total_centavos is null or valor_total_centavos >= 0),
  custo_previsto_centavos bigint check (custo_previsto_centavos is null or custo_previsto_centavos >= 0),
  status text not null default 'andamento' check (status in ('andamento', 'entregue', 'cancelada')),
  entrega_prevista date,
  obs text,
  criado_por uuid references public.membros(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.obras (empresa_id, status);

create table public.parcelas (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  obra_id uuid not null references public.obras(id) on delete cascade,
  numero int not null,
  rotulo text not null,
  valor_centavos bigint not null check (valor_centavos > 0),
  vencimento date,
  recebida_em date,
  forma text check (forma is null or forma in ('pix', 'dinheiro', 'cartao', 'boleto', 'transferencia', 'cheque')),
  criado_por uuid references public.membros(id) on delete set null,
  created_at timestamptz not null default now()
);
create index on public.parcelas (empresa_id, recebida_em);
create index on public.parcelas (obra_id);

create table public.recorrentes (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  descricao text not null,
  valor_centavos bigint not null check (valor_centavos > 0),
  categoria_id uuid references public.categorias(id) on delete set null,
  dia_vencimento int not null check (dia_vencimento between 1 and 28),
  ativo boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.lancamentos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  tipo text not null check (tipo in ('gasto', 'entrada', 'retirada', 'aporte', 'reembolso')),
  valor_centavos bigint not null check (valor_centavos > 0),
  data date not null default (now() at time zone 'America/Sao_Paulo')::date,
  categoria_id uuid references public.categorias(id) on delete set null,
  obra_id uuid references public.obras(id) on delete set null,
  membro_id uuid references public.membros(id) on delete set null,
  pago_por text not null default 'empresa' check (pago_por in ('empresa', 'socio')),
  pago_por_membro_id uuid references public.membros(id) on delete set null,
  status text not null default 'pago' check (status in ('pago', 'a_pagar')),
  vencimento date,
  descricao text,
  comprovante_path text,
  recorrente_id uuid references public.recorrentes(id) on delete set null,
  competencia text, -- 'AAAA-MM' para lançamentos gerados de recorrentes (idempotência)
  criado_por uuid references public.membros(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (pago_por = 'empresa' or pago_por_membro_id is not null)
);
create index on public.lancamentos (empresa_id, data);
create index on public.lancamentos (obra_id);
create unique index lancamentos_recorrente_mes on public.lancamentos (recorrente_id, competencia) where recorrente_id is not null;

create table public.metas (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  tipo text not null check (tipo in ('faturamento', 'lucro', 'caixa')),
  titulo text,
  valor_alvo_centavos bigint not null check (valor_alvo_centavos > 0),
  inicio date not null default date_trunc('month', now() at time zone 'America/Sao_Paulo')::date,
  fim date not null default make_date(extract(year from now() at time zone 'America/Sao_Paulo')::int, 12, 31),
  ativa boolean not null default true,
  criado_por uuid references public.membros(id) on delete set null,
  created_at timestamptz not null default now(),
  check (fim >= inicio)
);

-- updated_at automático
create or replace function public.tocar_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger obras_updated before update on public.obras for each row execute function public.tocar_updated_at();
create trigger lancamentos_updated before update on public.lancamentos for each row execute function public.tocar_updated_at();

-- ===== Funções de acesso =====

create or replace function public.minha_empresa() returns uuid
language sql stable security definer set search_path = public as $$
  select empresa_id from public.membros where user_id = auth.uid()
$$;

create or replace function public.is_membro(p_empresa uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.membros where user_id = auth.uid() and empresa_id = p_empresa)
$$;

-- ===== RPCs =====

create or replace function public.criar_empresa(p_nome text, p_meu_nome text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_empresa uuid;
begin
  if auth.uid() is null then raise exception 'Entre na sua conta primeiro.'; end if;
  if exists (select 1 from membros where user_id = auth.uid()) then raise exception 'Você já faz parte de uma empresa.'; end if;
  insert into empresas (nome) values (coalesce(nullif(trim(p_nome), ''), 'Zelus Planejados')) returning id into v_empresa;
  insert into membros (empresa_id, user_id, nome) values (v_empresa, auth.uid(), coalesce(nullif(trim(p_meu_nome), ''), 'Sócio'));
  insert into categorias (empresa_id, nome, tipo, ordem) values
    (v_empresa, 'Chapas e MDF', 'gasto', 1),
    (v_empresa, 'Ferragens', 'gasto', 2),
    (v_empresa, 'Fita de borda, cola e insumos', 'gasto', 3),
    (v_empresa, 'Terceiros (vidro, pedra, serralheria)', 'gasto', 4),
    (v_empresa, 'Mão de obra e montador', 'gasto', 5),
    (v_empresa, 'Comissão de arquiteto', 'gasto', 6),
    (v_empresa, 'Frete e combustível', 'gasto', 7),
    (v_empresa, 'Aluguel', 'gasto', 8),
    (v_empresa, 'Energia', 'gasto', 9),
    (v_empresa, 'Máquinas e ferramentas', 'gasto', 10),
    (v_empresa, 'Impostos', 'gasto', 11),
    (v_empresa, 'Outros', 'gasto', 99),
    (v_empresa, 'Obra', 'entrada', 1),
    (v_empresa, 'Serviço avulso', 'entrada', 2),
    (v_empresa, 'Outros', 'entrada', 99);
  return v_empresa;
end $$;

create or replace function public.gerar_convite() returns text
language plpgsql security definer set search_path = public as $$
declare v_membro membros; v_codigo text; v_alfabeto text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; i int;
begin
  select * into v_membro from membros where user_id = auth.uid();
  if v_membro.id is null then raise exception 'Você ainda não faz parte de uma empresa.'; end if;
  loop
    v_codigo := '';
    for i in 1..6 loop
      v_codigo := v_codigo || substr(v_alfabeto, 1 + floor(random() * length(v_alfabeto))::int, 1);
    end loop;
    exit when not exists (select 1 from convites where codigo = v_codigo);
  end loop;
  insert into convites (empresa_id, codigo, criado_por) values (v_membro.empresa_id, v_codigo, v_membro.id);
  return v_codigo;
end $$;

create or replace function public.aceitar_convite(p_codigo text, p_meu_nome text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_convite convites; v_membro uuid;
begin
  if auth.uid() is null then raise exception 'Entre na sua conta primeiro.'; end if;
  if exists (select 1 from membros where user_id = auth.uid()) then raise exception 'Você já faz parte de uma empresa.'; end if;
  select * into v_convite from convites where codigo = upper(trim(p_codigo)) for update;
  if v_convite.id is null then raise exception 'Código não encontrado.'; end if;
  if v_convite.usado_por is not null then raise exception 'Este código já foi usado.'; end if;
  if v_convite.expira_em < now() then raise exception 'Este código expirou. Peça um novo.'; end if;
  insert into membros (empresa_id, user_id, nome)
    values (v_convite.empresa_id, auth.uid(), coalesce(nullif(trim(p_meu_nome), ''), 'Sócio'))
    returning id into v_membro;
  update convites set usado_por = v_membro where id = v_convite.id;
  return v_convite.empresa_id;
end $$;

revoke all on function public.criar_empresa(text, text) from public, anon;
revoke all on function public.gerar_convite() from public, anon;
revoke all on function public.aceitar_convite(text, text) from public, anon;
grant execute on function public.criar_empresa(text, text) to authenticated;
grant execute on function public.gerar_convite() to authenticated;
grant execute on function public.aceitar_convite(text, text) to authenticated;
grant execute on function public.minha_empresa() to authenticated;
grant execute on function public.is_membro(uuid) to authenticated;

-- ===== RLS =====

alter table public.empresas enable row level security;
alter table public.membros enable row level security;
alter table public.convites enable row level security;
alter table public.categorias enable row level security;
alter table public.obras enable row level security;
alter table public.parcelas enable row level security;
alter table public.recorrentes enable row level security;
alter table public.lancamentos enable row level security;
alter table public.metas enable row level security;

create policy empresa_ler on public.empresas for select to authenticated using (public.is_membro(id));
create policy empresa_editar on public.empresas for update to authenticated using (public.is_membro(id)) with check (public.is_membro(id));

create policy membros_ler on public.membros for select to authenticated using (public.is_membro(empresa_id));
create policy membros_editar on public.membros for update to authenticated using (public.is_membro(empresa_id)) with check (public.is_membro(empresa_id));

create policy convites_ler on public.convites for select to authenticated using (public.is_membro(empresa_id));

do $$
declare t text;
begin
  foreach t in array array['categorias', 'obras', 'parcelas', 'recorrentes', 'lancamentos', 'metas'] loop
    execute format('create policy %1$s_tudo on public.%1$s for all to authenticated using (public.is_membro(empresa_id)) with check (public.is_membro(empresa_id))', t);
  end loop;
end $$;

grant select, update on public.empresas to authenticated;
grant select, update on public.membros to authenticated;
grant select on public.convites to authenticated;
grant select, insert, update, delete on public.categorias, public.obras, public.parcelas, public.recorrentes, public.lancamentos, public.metas to authenticated;

-- ===== Storage: comprovantes (bucket privado; caminho = <empresa_id>/<arquivo>) =====
insert into storage.buckets (id, name, public) values ('comprovantes', 'comprovantes', false) on conflict (id) do nothing;
create policy comprovantes_ler on storage.objects for select to authenticated
  using (bucket_id = 'comprovantes' and public.is_membro(((storage.foldername(name))[1])::uuid));
create policy comprovantes_enviar on storage.objects for insert to authenticated
  with check (bucket_id = 'comprovantes' and public.is_membro(((storage.foldername(name))[1])::uuid));
create policy comprovantes_apagar on storage.objects for delete to authenticated
  using (bucket_id = 'comprovantes' and public.is_membro(((storage.foldername(name))[1])::uuid));

-- ===== Realtime =====
alter publication supabase_realtime add table public.lancamentos, public.parcelas, public.obras, public.metas;

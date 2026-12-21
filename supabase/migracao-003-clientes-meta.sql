-- Migração 003 (20/12/2026): clientes e meta com prazo. Já está somada ao schema.sql.
-- Rodar uma vez no SQL Editor do projeto zelus-financeiro. Depois, rodar supabase/teste-regras.sql.

-- Clientes: para saber quanto cada serviço deu de lucro. Os dois criam e veem; os dois renomeiam e concluem.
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

-- O lançamento pode ter um cliente (sem cliente = da marcenaria). A chave estrangeira com a empresa garante
-- que o cliente é da mesma empresa do lançamento; apagar o cliente deixa o lançamento sem cliente.
alter table public.lancamentos add column cliente_id uuid;
alter table public.lancamentos add constraint lancamentos_cliente_fkey
  foreign key (cliente_id, empresa_id) references public.clientes (id, empresa_id) on delete set null (cliente_id);
create index lancamentos_cliente on public.lancamentos (cliente_id);

alter table public.clientes enable row level security;
create policy clientes_ver on public.clientes for select to authenticated
  using (empresa_id = (select public.minha_empresa()));
create policy clientes_criar on public.clientes for insert to authenticated
  with check (empresa_id = (select public.minha_empresa()) and socio_id = (select public.meu_socio()));
create policy clientes_editar on public.clientes for update to authenticated
  using (empresa_id = (select public.minha_empresa())) with check (empresa_id = (select public.minha_empresa()));

revoke all on public.clientes from anon, authenticated;
grant select on public.clientes to authenticated;
grant insert (id, empresa_id, socio_id, nome) on public.clientes to authenticated;
grant update (nome, concluido_em) on public.clientes to authenticated;
grant insert (cliente_id) on public.lancamentos to authenticated;
grant update (cliente_id) on public.lancamentos to authenticated;

alter publication supabase_realtime add table public.clientes;

-- Meta com prazo (troca a meta do mês): valor, dia em que foi criada e fim do prazo (último dia de um mês).
alter table public.empresas drop column meta_mensal;
alter table public.empresas
  add column meta_valor bigint,
  add column meta_inicio date,
  add column meta_fim date,
  add constraint empresas_meta_completa check (
    (meta_valor is null and meta_inicio is null and meta_fim is null)
    or (meta_valor is not null and meta_inicio is not null and meta_fim is not null
        and meta_valor > 0 and meta_valor <= 99999999999 and meta_fim >= meta_inicio
        and meta_fim = (date_trunc('month', meta_fim) + interval '1 month - 1 day')::date)
  );
grant update (meta_valor, meta_inicio, meta_fim) on public.empresas to authenticated;

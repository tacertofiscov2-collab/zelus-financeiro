-- Teste das regras entre sócios (67 casos). Tudo é desfeito no fim (o erro final desfaz a transação inteira).
do $$
declare
  a uuid := '00000000-0000-4000-a000-00000000000a';
  b uuid := '00000000-0000-4000-a000-00000000000b';
  c uuid := '00000000-0000-4000-a000-00000000000c';
  emp uuid; cod text; sa uuid; sb uuid; la uuid; n int; r text := '';
  fa uuid; fb uuid; lid uuid; l_fixo record;
  ca uuid; cc uuid; lb uuid; empc uuid; sc uuid; v uuid;
  fim_mes date := (date_trunc('month', (now() at time zone 'America/Sao_Paulo')::date) + interval '1 month - 1 day')::date;
  mes text := to_char((now() at time zone 'America/Sao_Paulo')::date, 'YYYY-MM');
  prox text := to_char((now() at time zone 'America/Sao_Paulo')::date + interval '1 month', 'YYYY-MM');
  procedure_claims text;
begin
  insert into auth.users (id, instance_id, aud, role, email) values
    (a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'teste-a@zelus.test'),
    (b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'teste-b@zelus.test'),
    (c, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'teste-c@zelus.test');

  -- A cria a empresa e lança
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  emp := public.criar_empresa('Teste', 'A', 'producao');
  select codigo_convite into cod from public.empresas where id = emp;
  r := r || '1 A ve a propria empresa: ' || (cod is not null) || E'\n';
  sa := public.meu_socio();
  insert into public.lancamentos (empresa_id, socio_id, tipo, valor, categoria, data) values (emp, sa, 'saida', 1000, 'material', current_date) returning id into la;
  r := r || '2 A lancou: ok' || E'\n';
  begin perform public.criar_empresa('Outra', 'A', ''); r := r || '3 A cria segunda empresa: PASSOU' || E'\n';
  exception when others then r := r || '3 A cria segunda empresa: barrado' || E'\n'; end;

  -- B entra pelo convite
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.lancamentos; r := r || '4 B antes de entrar ve lancamentos: ' || n || E'\n';
  r := r || '5 B ve o convite: ' || coalesce((select v.empresa || ' de ' || v.socio from public.ver_convite(lower(cod)) v), 'nada') || E'\n';
  perform public.entrar_na_empresa(cod, 'B', 'vendas');
  sb := public.meu_socio();
  select count(*) into n from public.lancamentos; r := r || '6 B ve lancamentos da empresa: ' || n || E'\n';
  update public.lancamentos set valor = 1 where id = la; get diagnostics n = row_count; r := r || '7 B altera o do A: ' || n || ' linha(s)' || E'\n';
  delete from public.lancamentos where id = la; get diagnostics n = row_count; r := r || '8 B exclui o do A: ' || n || ' linha(s)' || E'\n';
  begin insert into public.lancamentos (empresa_id, socio_id, tipo, valor, data) values (emp, sa, 'entrada', 500, current_date); r := r || '9 B lanca no nome do A: PASSOU' || E'\n';
  exception when others then r := r || '9 B lanca no nome do A: barrado' || E'\n'; end;
  insert into public.lancamentos (empresa_id, socio_id, tipo, valor, data) values (emp, sb, 'entrada', 500, current_date);
  update public.lancamentos set valor = 700 where socio_id = sb; get diagnostics n = row_count; r := r || '10 B altera o proprio: ' || n || ' linha(s)' || E'\n';
  begin update public.empresas set codigo_convite = 'XXXXXXXX' where id = emp; r := r || '11 B troca o codigo: PASSOU' || E'\n';
  exception when others then r := r || '11 B troca o codigo: barrado' || E'\n'; end;
  update public.socios set nome = 'hack' where usuario_id = a; get diagnostics n = row_count; r := r || '12 B muda o nome do A: ' || n || ' linha(s)' || E'\n';
  update public.empresas set nome = 'Teste 2' where id = emp; get diagnostics n = row_count; r := r || '13 B muda o nome da empresa: ' || n || ' linha(s)' || E'\n';

  -- Contas fixas (B cadastra a internet, que lança sozinha no dia 1)
  insert into public.contas_fixas (empresa_id, socio_id, nome, valor, categoria, dia, inicio) values (emp, sb, 'Internet', 12000, 'galpao', 1, mes) returning id into fb;
  r := r || '21 B cadastra conta fixa: ok' || E'\n';
  begin insert into public.contas_fixas (empresa_id, socio_id, nome, valor, dia, inicio) values (emp, sa, 'X', 100, 1, mes); r := r || '22 B cadastra no nome do A: PASSOU' || E'\n';
  exception when others then r := r || '22 B cadastra no nome do A: barrado' || E'\n'; end;
  r := r || '23 B gera: ' || public.gerar_contas_fixas() || ' lancamento(s)' || E'\n';
  r := r || '24 B gera de novo: ' || public.gerar_contas_fixas() || E'\n';
  select * into l_fixo from public.lancamentos where fixa_id = fb;
  r := r || '25 lancamento fixo: ' || l_fixo.valor || ' ' || l_fixo.origem || ' no nome de B: ' || (l_fixo.socio_id = sb) || ', dia ' || l_fixo.data || E'\n';

  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  r := r || '26 A gera (outro celular): ' || public.gerar_contas_fixas() || E'\n';
  select count(*) into n from public.lancamentos where fixa_id = fb; r := r || '27 lancamentos da internet: ' || n || E'\n';
  update public.contas_fixas set valor = 1 where id = fb; get diagnostics n = row_count; r := r || '28 A altera a conta do B: ' || n || ' linha(s)' || E'\n';
  update public.contas_fixas set fim = mes where id = fb; get diagnostics n = row_count; r := r || '29 A encerra a conta do B: ' || n || ' linha(s)' || E'\n';
  begin perform public.pular_conta_fixa(fb, prox); r := r || '30 A pula mes da conta do B: PASSOU' || E'\n';
  exception when others then r := r || '30 A pula mes da conta do B: barrado' || E'\n'; end;
  insert into public.contas_fixas (empresa_id, socio_id, nome, valor, categoria, dia, inicio, valor_varia, lancar_sozinho) values (emp, sa, 'Luz', 65000, 'galpao', 1, mes, true, false) returning id into fa;
  r := r || '31 A cadastra a luz (valor muda) e gera: ' || public.gerar_contas_fixas() || E'\n';

  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  lid := gen_random_uuid();
  perform public.pagar_conta_fixa(fa, mes, 71000, lid);
  select * into l_fixo from public.lancamentos where id = lid;
  r := r || '32 B paga a luz do A: ' || l_fixo.valor || ' no nome de B: ' || (l_fixo.socio_id = sb) || E'\n';
  begin perform public.pagar_conta_fixa(fa, mes, 71000, gen_random_uuid()); r := r || '33 B paga de novo: PASSOU' || E'\n';
  exception when others then r := r || '33 B paga de novo: barrado (' || sqlerrm || ')' || E'\n'; end;
  select * into l_fixo from public.lancamentos where fixa_id = fb;
  delete from public.lancamentos where id = l_fixo.id;
  r := r || '34 B apaga o fixo e gera: ' || public.gerar_contas_fixas() || ' (nao volta)' || E'\n';
  insert into public.lancamentos (id, empresa_id, socio_id, tipo, valor, categoria, descricao, data, previsto, origem, fixa_id, fixa_mes)
    values (l_fixo.id, emp, sb, 'saida', l_fixo.valor, l_fixo.categoria, l_fixo.descricao, l_fixo.data, false, 'fixa', fb, mes);
  r := r || '35 B desfaz a exclusao: ok' || E'\n';
  begin insert into public.lancamentos (empresa_id, socio_id, tipo, valor, data, fixa_id, fixa_mes) values (emp, sb, 'saida', 100, current_date, fb, prox); r := r || '36 B lanca fixa sem registro: PASSOU' || E'\n';
  exception when others then r := r || '36 B lanca fixa sem registro: barrado' || E'\n'; end;
  update public.empresas set meta_valor = 2000000, meta_inicio = current_date, meta_fim = fim_mes where id = emp; get diagnostics n = row_count; r := r || '37 B define meta com prazo: ' || n || ' linha(s)' || E'\n';
  perform public.pular_conta_fixa(fb, prox);
  begin perform public.pular_conta_fixa(fb, prox); r := r || '38 B pula o mesmo mes duas vezes: PASSOU' || E'\n';
  exception when others then r := r || '38 B pula o proximo mes e de novo: barrado na segunda' || E'\n'; end;
  update public.contas_fixas set fim = mes where id = fb; get diagnostics n = row_count; r := r || '39 B encerra a propria: ' || n || ' linha(s)' || E'\n';

  -- Clientes e meta com prazo (migração 003)
  insert into public.clientes (empresa_id, socio_id, nome) values (emp, sb, 'Ana') returning id into ca;
  r := r || '47 B cria cliente: ok' || E'\n';
  begin insert into public.clientes (empresa_id, socio_id, nome) values (emp, sa, 'X'); r := r || '48 B cria cliente no nome do A: PASSOU' || E'\n';
  exception when others then r := r || '48 B cria cliente no nome do A: barrado' || E'\n'; end;
  insert into public.lancamentos (empresa_id, socio_id, tipo, valor, categoria, data, cliente_id) values (emp, sb, 'entrada', 700000, 'sinal', current_date, ca) returning id into lb;
  r := r || '49 B lanca com cliente: ok' || E'\n';
  begin update public.empresas set meta_valor = 1000, meta_inicio = current_date, meta_fim = date_trunc('month', current_date)::date + 14 where id = emp; r := r || '50 meta com prazo no meio do mes: PASSOU' || E'\n';
  exception when others then r := r || '50 meta com prazo no meio do mes: barrado' || E'\n'; end;
  begin update public.empresas set meta_valor = 1000, meta_inicio = null, meta_fim = null where id = emp; r := r || '51 meta sem prazo: PASSOU' || E'\n';
  exception when others then r := r || '51 meta sem prazo: barrado' || E'\n'; end;
  begin update public.empresas set meta_inicio = current_date, meta_fim = (date_trunc('month', current_date) - interval '1 day')::date where id = emp; r := r || '52 meta que acaba antes de comecar: PASSOU' || E'\n';
  exception when others then r := r || '52 meta que acaba antes de comecar: barrado' || E'\n'; end;
  begin update public.empresas set meta_valor = 0 where id = emp; r := r || '53 meta de zero: PASSOU' || E'\n';
  exception when others then r := r || '53 meta de zero: barrado' || E'\n'; end;

  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.clientes; r := r || '54 A ve o cliente do B: ' || n || E'\n';
  update public.clientes set nome = 'Ana Souza' where id = ca; get diagnostics n = row_count; r := r || '55 A renomeia o cliente do B: ' || n || ' linha(s)' || E'\n';
  update public.clientes set concluido_em = now() where id = ca; get diagnostics n = row_count; r := r || '56 A conclui o cliente do B: ' || n || ' linha(s)' || E'\n';
  update public.lancamentos set cliente_id = null where id = lb; get diagnostics n = row_count; r := r || '57 A tira o cliente do lancamento do B: ' || n || ' linha(s)' || E'\n';
  update public.empresas set meta_valor = null, meta_inicio = null, meta_fim = null where id = emp; get diagnostics n = row_count; r := r || '58 A tira a meta: ' || n || ' linha(s)' || E'\n';

  -- C, de fora
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', c, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin
    perform public.ver_convite(cod);
    raise exception 'O convite encerrado deveria retornar empresa_completa';
  exception when raise_exception then
    if sqlerrm <> 'empresa_completa' then raise; end if;
    r := r || '14 C tentou abrir convite encerrado: barrado (' || sqlerrm || ')' || E'\n';
  end;
  begin
    perform public.entrar_na_empresa(cod, 'C', '');
    raise exception 'A terceira pessoa entrou na empresa cheia';
  exception when raise_exception then
    if sqlerrm <> 'empresa_completa' then raise; end if;
    r := r || '15 C tentou entrar na empresa cheia: barrado (' || sqlerrm || ')' || E'\n';
  end;
  select count(*) into n from public.lancamentos; r := r || '16 C ve lancamentos: ' || n || E'\n';
  select count(*) into n from public.empresas; r := r || '17 C ve empresas: ' || n || E'\n';
  select count(*) into n from public.socios; r := r || '18 C ve socios: ' || n || E'\n';
  select count(*) into n from public.contas_fixas; r := r || '40 C ve contas fixas: ' || n || E'\n';
  select count(*) into n from public.contas_fixas_meses; r := r || '41 C ve registros: ' || n || E'\n';
  r := r || '42 C gera: ' || public.gerar_contas_fixas() || E'\n';
  begin perform public.pagar_conta_fixa(fa, prox, 100, gen_random_uuid()); r := r || '43 C paga conta da empresa dos outros: PASSOU' || E'\n';
  exception when others then r := r || '43 C paga conta da empresa dos outros: barrado' || E'\n'; end;
  begin update public.empresas set meta_valor = 1, meta_inicio = current_date, meta_fim = fim_mes where id = emp; get diagnostics n = row_count; r := r || '44 C muda a meta dos outros: ' || n || ' linha(s)' || E'\n';
  exception when others then r := r || '44 C muda a meta dos outros: barrado' || E'\n'; end;
  select count(*) into n from public.clientes; r := r || '59 C ve clientes dos outros: ' || n || E'\n';
  update public.clientes set nome = 'hack' where id = ca; get diagnostics n = row_count; r := r || '60 C renomeia cliente dos outros: ' || n || ' linha(s)' || E'\n';
  empc := public.criar_empresa('Outra', 'C', '');
  sc := public.meu_socio();
  insert into public.clientes (empresa_id, socio_id, nome) values (empc, sc, 'Cliente do C') returning id into cc;
  begin insert into public.lancamentos (empresa_id, socio_id, tipo, valor, data, cliente_id) values (empc, sc, 'entrada', 100, current_date, ca); r := r || '61 C lanca com cliente de outra empresa: PASSOU' || E'\n';
  exception when others then r := r || '61 C lanca com cliente de outra empresa: barrado' || E'\n'; end;
  insert into public.lancamentos (empresa_id, socio_id, tipo, valor, data, cliente_id) values (empc, sc, 'entrada', 100, current_date, cc);
  r := r || '62 C lanca com o proprio cliente: ok' || E'\n';

  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin insert into public.lancamentos (empresa_id, socio_id, tipo, valor, data, cliente_id) values (emp, sa, 'saida', 100, current_date, cc); r := r || '63 A lanca com cliente da empresa do C: PASSOU' || E'\n';
  exception when others then r := r || '63 A lanca com cliente da empresa do C: barrado' || E'\n'; end;
  begin insert into public.clientes (empresa_id, socio_id, nome) values (empc, sa, 'X'); r := r || '64 A cria cliente na empresa do C: PASSOU' || E'\n';
  exception when others then r := r || '64 A cria cliente na empresa do C: barrado' || E'\n'; end;
  begin update public.lancamentos set cliente_id = cc where id = la or socio_id = sa; get diagnostics n = row_count; r := r || '65 A poe cliente de outra empresa no proprio lancamento: ' || n || ' linha(s)' || E'\n';
  exception when others then r := r || '65 A poe cliente de outra empresa no proprio lancamento: barrado' || E'\n'; end;

  -- Apagar o cliente (o app não apaga) deixa o lançamento sem cliente.
  execute 'reset role';
  update public.lancamentos set cliente_id = ca where id = lb;
  delete from public.clientes where id = ca;
  select cliente_id into v from public.lancamentos where id = lb;
  r := r || '66 apagar o cliente deixa o lancamento sem cliente: ' || (found and v is null) || E'\n';

  -- sem login
  execute 'reset role';
  perform set_config('request.jwt.claims', '', true);
  execute 'set local role anon';
  begin select count(*) into n from public.lancamentos; r := r || '19 sem login ve lancamentos: ' || n || E'\n';
  exception when others then r := r || '19 sem login ve lancamentos: barrado' || E'\n'; end;
  begin perform public.criar_empresa('X', 'X', ''); r := r || '20 sem login cria empresa: PASSOU' || E'\n';
  exception when others then r := r || '20 sem login cria empresa: barrado' || E'\n'; end;
  begin select count(*) into n from public.contas_fixas; r := r || '45 sem login ve contas fixas: ' || n || E'\n';
  exception when others then r := r || '45 sem login ve contas fixas: barrado' || E'\n'; end;
  begin perform public.gerar_contas_fixas(); r := r || '46 sem login gera: PASSOU' || E'\n';
  exception when others then r := r || '46 sem login gera: barrado' || E'\n'; end;
  begin select count(*) into n from public.clientes; r := r || '67 sem login ve clientes: ' || n || E'\n';
  exception when others then r := r || '67 sem login ve clientes: barrado' || E'\n'; end;
  execute 'reset role';
  raise exception E'RESULTADO\n%', r;
end $$;

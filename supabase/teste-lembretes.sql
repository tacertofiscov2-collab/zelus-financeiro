-- Execute depois do schema e da migração 004 em um banco de teste vazio.
begin;

insert into auth.users (id) values
  ('00000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8000-000000000002');

insert into public.empresas (id, nome, codigo_convite)
values ('00000000-0000-4000-8000-000000000010', 'Oficina', 'PUSH0010');

insert into public.socios (id, empresa_id, usuario_id, nome)
select id, '00000000-0000-4000-8000-000000000010', id, 'Pessoa de teste'
from auth.users where id in ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002');

insert into public.push_inscricoes (usuario, empresa, endpoint, chaves, horario)
select usuario_id, empresa_id, 'https://fcm.googleapis.com/fcm/send/' || id,
  jsonb_build_object('p256dh', repeat('A', 87), 'auth', repeat('A', 22)),
  (now() at time zone 'America/Sao_Paulo')::time
from public.socios where empresa_id = '00000000-0000-4000-8000-000000000010';

insert into public.lancamentos (empresa_id, socio_id, tipo, valor, data, previsto)
select '00000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000001',
  tipo, valor, (now() at time zone 'America/Sao_Paulo')::date + dias, previsto
from (values ('entrada', 75000, 0, true), ('saida', 50000, 1, false),
  ('saida', 100, -1, true), ('entrada', 200, 2, true), ('entrada', 300, 0, false))
  v(tipo, valor, dias, previsto);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);
do $$
begin
  if (select count(*) from public.push_inscricoes) <> 1 then
    raise exception 'A pessoa viu a inscrição da outra';
  end if;
  delete from public.push_inscricoes where usuario = '00000000-0000-4000-8000-000000000002';
  if found then raise exception 'A pessoa apagou a inscrição da outra'; end if;
  if has_function_privilege(current_user, 'public.reservar_lembretes()', 'execute') then
    raise exception 'A pessoa pode chamar a função do servidor';
  end if;
end $$;
reset role;

set local role service_role;
do $$
declare quantidade_envios integer;
begin
  select count(*) into quantidade_envios
  from public.reservar_lembretes() where quantidade = 2 and total = 125000;
  if quantidade_envios <> 2 then raise exception 'Vencimentos em centavos incorretos'; end if;
  if exists (select from public.reservar_lembretes()) then
    raise exception 'A segunda rodada enviou lembretes duplicados';
  end if;
end $$;
reset role;
rollback;

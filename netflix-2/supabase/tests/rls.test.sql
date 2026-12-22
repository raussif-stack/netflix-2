begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(8);

insert into auth.users(id, email) values
 ('00000000-0000-4000-8000-000000000001','rls-user-a@example.invalid'),
 ('00000000-0000-4000-8000-000000000002','rls-user-b@example.invalid'),
 ('00000000-0000-4000-8000-000000000003','rls-admin@example.invalid');
insert into public.series(id,title,category,banner,poster) values
 ('rls-test-series','Teste','Teste','/test','/test');
insert into public.user_roles(user_id,role) values ('00000000-0000-4000-8000-000000000003','admin');

set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
select lives_ok($$insert into public.favorites(user_id,series_id) values ('00000000-0000-4000-8000-000000000001','rls-test-series')$$, 'usuário salva favorito próprio');
select throws_ok($$insert into public.favorites(user_id,series_id) values ('00000000-0000-4000-8000-000000000002','rls-test-series')$$, '42501', null, 'usuário não grava favorito alheio');
select is(public.is_admin(), false, 'usuário comum não é admin');
select throws_ok($$insert into public.user_roles(user_id,role) values ('00000000-0000-4000-8000-000000000001','admin')$$, '42501', null, 'usuário não concede permissão');
update public.series set title='Alterado' where id='rls-test-series';
select is((select title from public.series where id='rls-test-series'), 'Teste', 'usuário comum não edita catálogo');

select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
select is((select count(*)::int from public.favorites where series_id='rls-test-series'), 0, 'favorito alheio é invisível');

select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000003","role":"authenticated"}',true);
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
select is(public.is_admin(), true, 'admin autorizado pelo banco');
update public.series set title='Alterado' where id='rls-test-series';
select is((select title from public.series where id='rls-test-series'), 'Alterado', 'admin edita catálogo');
reset role;
select * from finish();
rollback;